import * as active from '../../campaign/active';
import { addEvent, addNpc, addPc, currentTable, deleteEvent, editEvent, joinScene, leaveScene, logRoll, presentNpcs, spotlit, startNextScene, toggleSpotlight, undo, updateParty } from '../../campaign/campaign';
import { createNpc } from '../../campaign/npcs';
import { cardContext, handleCardChange, handleCardSubmit, handleCardTap } from '../cast/actions';
import { createPc, editPc, mark, toggleCondition, type TrackName } from '../../campaign/party';
import { CONSEQUENCE_LEVELS, SEVERITIES, startingSeverity, type ConsequenceLevel, type Severity } from '../../core/damage';
import { budgetStatus, canSpendFear, fearBudgetFor } from '../../core/fear';
import { buildGuide, type ConsequenceGuide } from '../../core/guide';
import { SCENE_TYPES, TIERS, type SceneType, type Tier } from '../../core/locked';
import { OUTCOMES, outcomeInfo, type Outcome } from '../../core/outcomes';
import { CONTEXTS, eventText, rollCounts, sceneChanges, type Context, type Scene, type TableEvent, type TableState } from '../../core/scene';
import type { Place } from '../../campaign/places';
import { placeSvg } from '../../ui/place-picture';
import { guidance } from '../../guidance';
import { hideSetup, setupChecklist, type SetupStep } from '../../campaign/setup';
import { lockStatus, lockedData, tableRules } from '../../locked/state';
import { hrefFor } from '../../shell/router';
import { esc } from '../../ui/html';
import type { Module } from '../module';
import { countdownsFromForm, type CountdownForm } from './countdowns-model';
import { countdownsHtml, readCountdownForm } from './countdowns-panel';
import { partyHtml, readPcForm, type PartyUi } from './party-panel';
import { readQuickNpc, sceneCastHtml, type SceneCastUi } from './scene-cast';
import { CONSEQUENCE_LABELS, CONTEXT_LABELS, SCENE_TYPE_LABELS, lastRoll, logLines, pickIdeas, sceneSummary, type LogLine } from './model';

/** Screen-only state, not saved: the severity picked for the current roll and a half-typed note. */
let severity: Severity | undefined;
let note = '';
let countdownDraft: Partial<CountdownForm> = {};
let countdownError: string | undefined;
/** The log line being edited, by its place in the scene's events. */
let editingLine: number | undefined;
/** How many suggestions the guide shows at once, and how far "Other ideas" has moved on since the last roll. */
const IDEAS_SHOWN = 2;
let ideaShift = 0;
/** A suggestion the GM is rewording before it's logged. */
let draft: string | undefined;
/** Whether the Fear count is a field to type in. */
let editingFear = false;
/** The scene form that's open, if any. */
let sceneForm: 'edit' | 'next' | undefined;
const partyUi: PartyUi = {};
const sceneCastUi: SceneCastUi = {};
/** The button to focus again after the next redraw (every change redraws the view, open dialog included). */
let refocus: string | undefined;
/** Put the cursor back in the note field after the next redraw (after logging a note, say). */
let focusNote = false;
let dialogWasOpen = false;

/** Closes whichever dialog is open: a PC's card or form, or an NPC's card or the picker. */
function closeParty(): void {
  partyUi.openId = undefined;
  partyUi.form = undefined;
  partyUi.error = undefined;
  sceneCastUi.openId = undefined;
  sceneCastUi.picking = undefined;
  sceneCastUi.error = undefined;
}

let watchingRoute = false;
/** The Table view on the page now, for the keyboard keys (each redraw makes a new one). */
let currentRoot: HTMLElement | undefined;

/** Laptop keys: 1–5 log a roll, U undoes, F gains a Fear (Shift+F spends one), N goes to the note. */
const KEYS: Readonly<Record<string, string>> = {
  '1': '[data-roll="critical"]',
  '2': '[data-roll="successHope"]',
  '3': '[data-roll="successFear"]',
  '4': '[data-roll="failureHope"]',
  '5': '[data-roll="failureFear"]',
  u: '[data-act="undo"]',
  f: '[data-act="fear-gain"]',
  F: '[data-act="fear-spend"]',
};

/** A key press works like a tap on its button, unless the GM is typing or a dialog is open. */
function onKey(event: KeyboardEvent): void {
  const root = currentRoot;
  if (!root?.isConnected || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
  const target = event.target as HTMLElement;
  if (target.closest('input, textarea, select, [contenteditable]')) {
    if (event.key === 'Escape' && target.matches('[data-note]')) target.blur();
    return;
  }
  if (document.querySelector('dialog[open]')) return;
  if (event.key === 'n' || event.key === 'N') {
    event.preventDefault();
    root.querySelector<HTMLInputElement>('[data-note]')?.focus();
    return;
  }
  const button = KEYS[event.key] ? root.querySelector<HTMLButtonElement>(KEYS[event.key]!) : null;
  if (!button || button.disabled) return;
  event.preventDefault();
  button.click();
}

/** A selector for the same button after a redraw, from its data attributes. */
function selectorFor(button: HTMLElement): string {
  return Object.entries(button.dataset)
    .map(([key, value]) => `[data-${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}="${CSS.escape(value ?? '')}"]`)
    .join('');
}

/** Shows the PC card or form as a modal: it floats over the page, so nothing else moves. */
function showPartyDialog(root: HTMLElement): void {
  const dialog = root.querySelector<HTMLDialogElement>('dialog.pc-dialog');
  if (!dialog) {
    dialogWasOpen = false;
    return;
  }
  // Only animate when it first opens, not on every redraw while it's open.
  if (dialogWasOpen) dialog.classList.add('steady');
  dialog.showModal();
  dialogWasOpen = true;
  const again = refocus ? dialog.querySelector<HTMLElement>(refocus) : null;
  refocus = undefined;
  if (again && !(again as HTMLButtonElement).disabled) again.focus();
}

const FRAMING_TEXT = { none: 'no move needed', soft: 'make a soft move', hard: 'make a hard move' } as const;
const OUTCOME_BUTTON: Readonly<Record<Outcome, { title: string; sub?: string; tone: string }>> = {
  critical: { title: 'Critical', tone: 'crit' },
  successHope: { title: 'Success', sub: 'with Hope', tone: 'hope' },
  successFear: { title: 'Success', sub: 'with Fear', tone: 'fear' },
  failureHope: { title: 'Failure', sub: 'with Hope', tone: 'hope' },
  failureFear: { title: 'Failure', sub: 'with Fear', tone: 'fear' },
};

function options<T extends string | number>(values: readonly T[], label: (v: T) => string, selected: T): string {
  return values.map((v) => `<option value="${v}"${v === selected ? ' selected' : ''}>${esc(label(v))}</option>`).join('');
}

function sceneHtml(table: TableState, rolls: number): string {
  const { scene, fear, fearSpent } = table;
  const place = scene.place ? active.campaign().places.find((p) => p.id === scene.place!.id) : undefined;
  const picture = place ? `<a class="scene-place" href="${hrefFor('places', place.id)}" title="${esc(place.name)}: open the place's card">${placeSvg(place.name, place.terrain)}</a>` : '';
  return `
<section class="scene">
  ${picture}
  <div>
    <h1>${esc(scene.name)}</h1>
    <div class="meta">${esc(sceneSummary(scene, rolls))}</div>
    <p class="row tight scene-actions">
      <button class="ghost" data-act="scene-edit" aria-expanded="${sceneForm === 'edit'}">Edit scene</button>
      <button class="ghost" data-act="scene-next" aria-expanded="${sceneForm === 'next'}">Next scene →</button>
    </p>
  </div>
  <div class="fear-pool glass" aria-label="Fear">
    <span class="label">FEAR</span>
    <button data-act="fear-spend" aria-label="Spend a Fear"${canSpendFear(fear) ? '' : ' disabled'}>−</button>
    ${
      editingFear
        ? `<form data-form="fear" class="count"><input name="value" type="number" inputmode="numeric" min="0"${fear.max === undefined ? '' : ` max="${fear.max}"`} value="${fear.value}" aria-label="Fear now" autofocus></form>`
        : `<button class="count" data-act="fear-edit" aria-live="polite" title="Type a value" aria-label="Fear: ${fear.value}. Type a value">${fear.value}${fear.max === undefined ? '' : `<small>/${fear.max}</small>`}</button>`
    }
    <button data-act="fear-gain" aria-label="Gain a Fear">+</button>
    <span class="of">${fearSpent} spent<br>this scene${budgetHtml(table)}</span>
  </div>
</section>
${sceneForm ? sceneFormHtml(scene, sceneForm, active.campaign().places) : ''}`;
}

const SETUP_TEXT: Readonly<Record<SetupStep, string>> = {
  name: `<a class="click ghost" href="${hrefFor('campaigns')}">Name the campaign</a>`,
  party: '<button class="ghost" data-act="add-pc">Add the party</button> from their character sheets',
  scene: '<button class="ghost" data-act="scene-edit">Name the first scene</button> and set the tier',
  unlock: `<a class="click ghost" href="${hrefFor('campaigns')}">Unlock the rules numbers</a> on this device`,
};

/** A short checklist for a new campaign; it goes away once done, closed or play has started. */
function setupHtml(): string {
  const items = setupChecklist(active.campaign(), lockStatus());
  if (!items.length) return '';
  const lines = items.map(({ step, done }) => `<li class="${done ? 'done' : ''}"><span aria-hidden="true">${done ? '✓' : '○'}</span><span>${SETUP_TEXT[step]}${done ? '<span class="sr-only"> (done)</span>' : ''}</span></li>`).join('');
  return `<section class="glass panel setup" aria-label="Getting started">
  <div class="panel-head"><h2>Getting started</h2><button class="ghost" data-act="setup-hide">Hide</button></div>
  <ol>${lines}</ol>
</section>`;
}

/** Edit this scene, or set up the next one: a fresh name, the rest as now. */
/** The place select of the scene form; none until the campaign has places. Picking one suggests its usual kind of scene. */
function placeField(scene: Scene, places: readonly Place[]): string {
  if (!places.length) return '';
  const chosen = scene.place?.id;
  const opts = places.map((p) => `<option value="${esc(p.id)}"${p.id === chosen ? ' selected' : ''}${p.context ? ` data-context="${p.context}"` : ''}>${esc(p.name)}</option>`).join('');
  return `<label class="field">Place <select name="placeId" data-scene-place><option value="">Nowhere in particular</option>${opts}</select></label>`;
}

function sceneFormHtml(scene: Scene, mode: 'edit' | 'next', places: readonly Place[] = []): string {
  const next = mode === 'next';
  return `<section class="glass panel">
  <form data-form="scene" data-mode="${mode}" class="scene-form">
    <h2>${next ? 'Start the next scene' : 'Edit this scene'}</h2>
    <label class="field">Name <input name="name" value="${next ? '' : esc(scene.name)}" maxlength="120" placeholder="${next ? 'Where are they now?' : ''}" autofocus></label>
    ${placeField(scene, places)}
    <label class="field">Kind <select name="context">${options(CONTEXTS, (v) => CONTEXT_LABELS[v], scene.context)}</select></label>
    <label class="field">Size <select name="sceneType">${options(SCENE_TYPES, (v) => SCENE_TYPE_LABELS[v], scene.sceneType)}</select></label>
    <label class="field">Tier <select name="tier">${options(TIERS, (v) => `Tier ${v}`, scene.tier)}</select></label>
    <label class="field">Stakes <select name="consequenceLevel">${options(CONSEQUENCE_LEVELS, (v) => CONSEQUENCE_LABELS[v], scene.consequenceLevel)}</select></label>
    <p class="row"><button>${next ? 'Start it' : 'Save changes'}</button><button type="button" class="ghost" data-act="scene-cancel">Cancel</button></p>
    ${next ? '<p class="muted small">This scene is filed in Recap. Fear and long-term countdowns carry on; the log starts fresh.</p>' : ''}
  </form>
</section>`;
}

function rollHtml(table: TableState): string {
  const counts = rollCounts(table.log);
  const buttons = OUTCOMES.map((o) => {
    const b = OUTCOME_BUTTON[o];
    return `<button class="oc ${b.tone}" data-roll="${o}"><kbd class="key" aria-hidden="true">${OUTCOMES.indexOf(o) + 1}</kbd><b>${b.title}${b.sub ? `<small>${b.sub}</small>` : ''}</b><span>${counts[o]}</span></button>`;
  }).join('');
  const events = active.campaign().events;
  const lines = logLines(table.log, active.campaign().sceneStart.countdowns)
    .map((l, i) => lineHtml(l, events.length - 1 - i, events))
    .join('');
  return `
<section class="glass panel roll" aria-label="Roll">
  <div class="panel-head"><h2>Log a roll</h2>${undoButton(table)}</div>
  <label class="note"><span class="sr-only">Note for the next roll, or press Enter to log it on its own</span><input data-note title="A note for the next roll. Press Enter to log it on its own." placeholder="${esc(notePlaceholder())}" value="${esc(note)}" maxlength="160"></label>
  <div class="outcomes">${buttons}</div>
  <p class="muted small keys-hint">Keys: 1–5 log a roll · U undo · F / Shift+F gain or spend a Fear · N note · Esc leaves the note</p>
</section>
<section class="glass panel log" aria-label="This scene's log">
  <h2>This scene</h2>
  ${lines ? `<ul class="entries">${lines}</ul>` : '<p class="muted small empty">Nothing logged in this scene yet.</p>'}
</section>`;
}

/** Undo names the line it would take back, so a tap never surprises. */
function undoButton(table: TableState): string {
  const last = logLines(table.log, active.campaign().sceneStart.countdowns)[0];
  if (!last) return '<button class="ghost undo" data-act="undo" disabled>↶ Undo</button>';
  return `<button class="ghost undo" data-act="undo" title="Undo: ${esc(last.title)}">↶ Undo<span class="what">: ${esc(last.title)}</span></button>`;
}

/** The note field names the PC in the spotlight: their roll is the one logged. */
function notePlaceholder(): string {
  const pc = spotlit(active.campaign());
  return pc ? `${pc.name}: what for? (optional)` : 'Who, and what for? (optional)';
}

/** A log line, or the small form to change its words or take it out. */
function lineHtml(l: LogLine, index: number, events: readonly TableEvent[]): string {
  const event = events[index];
  if (index === editingLine && event) {
    const text = eventText(event);
    const field =
      text === undefined
        ? `<span class="muted small">Nothing to edit on this line; you can take it out.</span>`
        : `<input name="text" value="${esc(text)}" maxlength="200" aria-label="Words on this line" autofocus>`;
    return `<li class="editing"><span class="dot tone-${l.tone}"></span><form data-form="line" data-index="${index}" class="stack-form">
  <b>${esc(l.title)}</b>${field}
  <span class="row tight">${text === undefined ? '' : '<button>Save</button>'}<button type="button" class="ghost" data-line-delete="${index}">Take out</button><button type="button" class="ghost" data-act="line-cancel">Cancel</button></span>
</form></li>`;
  }
  return `<li><span class="dot tone-${l.tone}"></span><span>${esc(l.title)}${l.detail ? `<small>${esc(l.detail)}</small>` : ''}</span><button class="ghost line-edit" data-line="${index}" aria-label="Edit or take out: ${esc(l.title)}" title="Edit or take out">✎</button></li>`;
}

/** The scene's Fear budget, once the numbers are unlocked; gold under it, violet over it. */
function budgetHtml(table: TableState): string {
  const budget = fearBudgetFor(table.scene.sceneType, lockedData());
  if (!budget) return '';
  const [low, high] = budget;
  return `<br><span class="budget ${budgetStatus(table.fearSpent, budget)}">budget ${low}–${high}</span>`;
}

function lockedNote(): string {
  return lockStatus() === 'locked'
    ? '<a class="click ghost small" href="#/campaigns">Locked: unlock</a>'
    : '<div class="muted small">Not in this copy</div>';
}

function damageHtml(guide: ConsequenceGuide): string {
  const damage = guide.damage;
  if (damage.status === 'none') return '';
  if (damage.status === 'locked') return `<div class="dial"><h2>Damage</h2>${lockedNote()}</div>`;
  const perPc = damage.perPc.map((p) => `≈ ${Math.round(p.expectedHp)} HP for ${esc(p.name)}`).join(' · ');
  const source = damage.source === 'adversary' ? 'an adversary' : 'the surroundings';
  return `<div class="dial"><h2>Damage</h2><div class="dice">${esc(damage.dice)}<small>about ${Math.round(damage.average)}, from ${source}</small></div>${perPc ? `<div class="muted small">${perPc}</div>` : ''}</div>`;
}

function guideHtml(table: TableState, rolls: number): string {
  const outcome = lastRoll(table.log);
  if (!outcome) {
    return `<section class="glass guide" aria-label="Consequence guide">
  <div class="kicker">Consequence guide</div>
  <h3>Log a roll to begin</h3>
  <p class="framing">Tap the result of an action roll. The guide then suggests how hard it should hit, in a few words you can use straight away.</p>
</section>`;
  }
  const current = severity ?? startingSeverity(table.scene.consequenceLevel);
  const party = active.campaign().party.map(({ name, thresholds }) => ({ name, thresholds }));
  const guide = buildGuide({ outcome, context: table.scene.context, tier: table.scene.tier, severity: current, party }, guidance, lockedData());
  const suggestions = pickIdeas(guide.suggestions, rolls * IDEAS_SHOWN + ideaShift, IDEAS_SHOWN)
    .map((s) => {
      const costs = s.costs.map((c) => guidance.costs[c].label).join(' · ');
      return `<div class="idea"><button data-log="${esc(s.text)}"><span>${esc(s.text)}${costs ? `<small>${esc(costs)}</small>` : ''}</span><span class="add">+ Log</span></button><button class="ghost reword" data-draft="${esc(s.text)}" aria-label="Change the words, then log" title="Change the words, then log">✎</button></div>`;
    })
    .join('');
  const severityDial =
    guide.weight === 'none'
      ? ''
      : `<div class="dial"><h2>How hard</h2><div class="seg" role="group" aria-label="How hard">${SEVERITIES.map(
          (s) => `<button data-sev="${s}"${s === current ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"'}>${s[0]!.toUpperCase() + s.slice(1)}</button>`,
        ).join('')}</div></div>`;
  const dials = severityDial || guide.damage.status !== 'none' ? `<div class="dials">${severityDial}${damageHtml(guide)}</div>` : '';
  const costs = guide.costs.length
    ? `<details class="more"><summary>More kinds of cost</summary><div class="costs">${guide.costs
        .map((c) => `<button data-log="${esc(c.label)}" title="${esc(c.explain)}">${esc(c.label)}</button>`)
        .join('')}</div></details>`
    : '';
  const idea = guide.fearSpend.length ? guide.fearSpend[rolls % guide.fearSpend.length]! : undefined;
  const fearIdea =
    idea && canSpendFear(table.fear)
      ? `<div class="fear-idea"><span><b>Spend a Fear?</b> ${esc(idea)}</span><button data-act="fear-idea" data-idea="${esc(idea)}">Spend 1</button></div>`
      : '';
  const kicker = `${outcomeInfo(outcome).label} · ${FRAMING_TEXT[guide.framing]}${guide.fearGained ? ' · +1 Fear' : ''}`;
  return `<section class="glass guide ${outcomeInfo(outcome).withFear ? 'fearful' : 'hopeful'}" aria-label="Consequence guide">
  <div class="kicker">${esc(kicker)}</div>
  <h3>${esc(guide.headline)}</h3>
  <p class="framing">${esc(guide.framingText)}</p>
  <div class="suggest">${suggestions}</div>
  ${
    draft === undefined
      ? ''
      : `<form data-form="consequence" class="row draft"><label class="field">Your words <input name="text" value="${esc(draft)}" maxlength="200" autofocus></label><button>Log</button><button type="button" class="ghost" data-act="draft-cancel">Cancel</button></form>`
  }
  ${guide.suggestions.length > IDEAS_SHOWN ? '<p class="row other-ideas"><button class="ghost" data-act="other-ideas">↻ Other ideas</button></p>' : ''}
  ${dials}
  ${costs}
  ${fearIdea}
</section>`;
}

function draw(root: HTMLElement): void {
  const table = currentTable(active.campaign(), tableRules());
  const rolls = Object.values(rollCounts(table.log)).reduce((a, b) => a + b, 0);
  const open = new Set([...root.querySelectorAll<HTMLDetailsElement>('details[data-keep]')].filter((d) => d.open).map((d) => d.dataset.keep));
  root.innerHTML = `${setupHtml()}${sceneHtml(table, rolls)}
${partyHtml(active.campaign(), partyUi)}
${sceneCastHtml(active.campaign().npcs, presentNpcs(active.campaign()), sceneCastUi, cardContext(), table.scene.place ?? undefined)}
<div class="work">
  <div class="col">${rollHtml(table)}</div>
  <div class="col">${guideHtml(table, rolls)}${countdownsHtml(table, countdownDraft, countdownError, tableRules().chart)}</div>
</div>`;
  for (const d of root.querySelectorAll<HTMLDetailsElement>('details[data-keep]')) if (open.has(d.dataset.keep)) d.open = true;
  showPartyDialog(root);
  if (focusNote) root.querySelector<HTMLInputElement>('[data-note]')?.focus();
  focusNote = false;
}

function log(event: TableEvent): void {
  editingLine = undefined;
  draft = undefined;
  editingFear = false;
  active.change((c, now) => addEvent(c, event, now));
}

function sceneFrom(form: HTMLFormElement, places: readonly Place[]): Scene {
  const data = new FormData(form);
  const place = places.find((p) => p.id === data.get('placeId'));
  return {
    name: String(data.get('name') ?? '').trim() || place?.name || 'Untitled scene',
    place: place ? { id: place.id, name: place.name } : null,
    context: data.get('context') as Context,
    sceneType: data.get('sceneType') as SceneType,
    tier: Number(data.get('tier')) as Tier,
    consequenceLevel: data.get('consequenceLevel') as ConsequenceLevel,
  };
}

/** Clicks on the party strip and the open PC card. Returns whether it handled the click. */
function handlePartyClick(root: HTMLElement, button: HTMLButtonElement): boolean {
  const { pc, mark: track, delta, id, cond, spot, removePc, act } = button.dataset;
  if (button.closest('dialog')) refocus = selectorFor(button);
  if (pc) {
    partyUi.openId = pc;
    partyUi.form = undefined;
    draw(root);
  } else if (act === 'close-pc') {
    closeParty();
    draw(root);
  } else if (track && id) {
    active.change((c, now) => updateParty(c, id, (p) => mark(p, track as TrackName, Number(delta)), now));
  } else if (cond && id) {
    active.change((c, now) => updateParty(c, id, (p) => toggleCondition(p, cond), now));
  } else if (spot) {
    active.change((c, now) => toggleSpotlight(c, spot, now));
  } else if (removePc) {
    const name = active.campaign().party.find((p) => p.id === removePc)?.name ?? 'The character';
    closeParty();
    active.changeUndoable(`${name} left the party.`, (c, now) => updateParty(c, removePc, () => undefined, now));
  } else if (act === 'add-pc' || act === 'edit-pc' || act === 'cancel-pc') {
    partyUi.form = act === 'add-pc' ? 'add' : act === 'edit-pc' ? 'edit' : undefined;
    partyUi.error = undefined;
    draw(root);
  } else {
    return false;
  }
  return true;
}

/** Picking a place in the scene form sets the kind of scene to the place's usual one (the GM can still change it). */
function suggestKind(target: HTMLElement): void {
  if (!target.matches('select[data-scene-place]')) return;
  const select = target as HTMLSelectElement;
  const context = select.selectedOptions[0]?.dataset.context;
  const kind = select.form?.querySelector<HTMLSelectElement>('select[name="context"]');
  if (context && kind) kind.value = context;
}

/** Clicks on the "In this scene" strip and its dialog. Returns whether it handled the click. */
function handleSceneCastClick(root: HTMLElement, button: HTMLButtonElement): boolean {
  const { sceneNpc, join, leave, act } = button.dataset;
  if (button.closest('dialog.npc-dialog')) refocus = selectorFor(button);
  if (handleCardTap(button)) return true;
  if (sceneNpc || act === 'scene-add-npc') {
    closeParty();
    if (sceneNpc) sceneCastUi.openId = sceneNpc;
    else sceneCastUi.picking = true;
    draw(root);
  } else if (act === 'close-scene-npc') {
    closeParty();
    draw(root);
  } else if (join) {
    const npc = active.campaign().npcs.find((n) => n.id === join);
    closeParty();
    if (npc) active.change((c, now) => joinScene(c, npc, now));
  } else if (leave) {
    closeParty();
    active.change((c, now) => leaveScene(c, leave, now));
  } else if (act === 'join-usual') {
    const placeId = currentTable(active.campaign(), tableRules()).scene.place?.id;
    const usual = active.campaign().npcs.filter((n) => placeId && n.placeId === placeId);
    closeParty();
    active.change((c, now) => usual.reduce((next, npc) => joinScene(next, npc, now), c));
  } else {
    return false;
  }
  return true;
}

/** Someone new from the picker: they join the Cast and the scene in one go. */
function submitQuickNpc(root: HTMLElement, form: HTMLFormElement): void {
  const made = createNpc(crypto.randomUUID(), readQuickNpc(form));
  if ('error' in made) {
    sceneCastUi.error = made.error;
    return draw(root);
  }
  closeParty();
  active.change((c, now) => joinScene(addNpc(c, made, now), made, now));
}

function submitPc(root: HTMLElement, form: HTMLFormElement): void {
  const input = readPcForm(form);
  const editing = form.dataset.mode === 'edit' ? active.campaign().party.find((p) => p.id === partyUi.openId) : undefined;
  const result = editing ? editPc(editing, input) : createPc(crypto.randomUUID(), input);
  if ('error' in result) {
    partyUi.error = result.error;
    return draw(root);
  }
  partyUi.form = undefined;
  partyUi.error = undefined;
  partyUi.openId = result.id;
  active.change((c, now) => (editing ? updateParty(c, result.id, () => result, now) : addPc(c, result, now)));
}

export const table: Module = {
  id: 'table',
  label: 'Table',
  render(root) {
    if (!watchingRoute) {
      // Leaving the Table view closes the PC dialog and a half-edited log line, so they don't pop up again on the way back.
      document.addEventListener('keydown', onKey);
      window.addEventListener('hashchange', () => {
        closeParty();
        editingLine = undefined;
        sceneForm = undefined;
      });
      watchingRoute = true;
    }
    currentRoot = root;
    draw(root);

    // Enter in the note field logs the note on its own, without a roll.
    root.addEventListener('keydown', (event) => {
      const input = event.target as HTMLInputElement;
      if (event.key === 'Escape' && input.closest('form[data-form="fear"]')) {
        editingFear = false;
        return draw(root);
      }
      if (event.key === 'Escape' && input.closest('form[data-form="consequence"]')) {
        draft = undefined;
        return draw(root);
      }
      if (event.key !== 'Enter' || !input.hasAttribute('data-note')) return;
      event.preventDefault();
      const text = note.trim();
      if (!text) return;
      note = '';
      focusNote = true;
      log({ type: 'note', text });
    });

    root.addEventListener('input', (event) => {
      const input = event.target as HTMLInputElement;
      if (input.hasAttribute('data-note')) note = input.value;
    });

    // Esc closes the dialog; so does a click on the dimmed page around it (the click lands on the dialog itself).
    root.addEventListener('close', (event) => {
      const dialog = event.target as HTMLElement;
      // A redraw removes the open dialog too; only a dialog still on the page was really closed.
      if (!dialog.matches('dialog.pc-dialog') || !dialog.isConnected) return;
      closeParty();
      draw(root);
    }, true);

    root.addEventListener('click', (event) => {
      const target = event.target as HTMLElement;
      if (target.matches('dialog.pc-dialog')) return (target as HTMLDialogElement).close();
      const button = (event.target as HTMLElement).closest('button');
      if (!button || (button.closest('form') && button.type === 'submit')) return;
      const { roll, sev, act, idea } = button.dataset;
      if (handleSceneCastClick(root, button) || handlePartyClick(root, button)) return;
      if (button.dataset.line) {
        editingLine = Number(button.dataset.line);
        draw(root);
      } else if (act === 'scene-edit' || act === 'scene-next') {
        const mode = act === 'scene-edit' ? 'edit' : 'next';
        sceneForm = sceneForm === mode ? undefined : mode;
        draw(root);
      } else if (button.dataset.draft) {
        draft = button.dataset.draft;
        draw(root);
        root.querySelector<HTMLInputElement>('form[data-form="consequence"] input')?.focus();
      } else if (act === 'draft-cancel') {
        draft = undefined;
        draw(root);
      } else if (act === 'setup-hide') {
        active.change(hideSetup);
      } else if (act === 'other-ideas') {
        ideaShift += IDEAS_SHOWN;
        draw(root);
      } else if (act === 'fear-edit') {
        editingFear = true;
        draw(root);
        root.querySelector<HTMLInputElement>('form[data-form="fear"] input')?.select();
      } else if (act === 'scene-cancel') {
        sceneForm = undefined;
        draw(root);
      } else if (act === 'line-cancel') {
        editingLine = undefined;
        draw(root);
      } else if (button.dataset.lineDelete) {
        const index = Number(button.dataset.lineDelete);
        editingLine = undefined;
        active.changeUndoable('Took the line out of the log.', (c, now) => deleteEvent(c, index, now));
      } else if (roll) {
        const text = note;
        note = '';
        severity = undefined;
        editingLine = undefined;
        ideaShift = 0;
        draft = undefined;
        active.change((c, now) => logRoll(c, roll as Outcome, text, now));
      } else if (sev) {
        severity = sev as Severity;
        draw(root);
      } else if (button.dataset.log) {
        log({ type: 'consequence', text: button.dataset.log });
      } else if (act === 'undo') {
        severity = undefined;
        editingLine = undefined;
        active.change(undo);
      } else if (act === 'fear-spend') {
        log({ type: 'fearSpent', amount: 1 });
      } else if (button.dataset.tick) {
        log({ type: 'countdownTicked', id: button.dataset.tick, steps: 1 });
      } else if (button.dataset.back) {
        log({ type: 'countdownTicked', id: button.dataset.back, steps: -1 });
      } else if (button.dataset.remove) {
        log({ type: 'countdownRemoved', id: button.dataset.remove });
      } else if (act === 'rest') {
        log({ type: 'rest' });
      } else if (act === 'fear-gain') {
        log({ type: 'fearGained', amount: 1 });
      } else if (act === 'fear-idea' && idea) {
        log({ type: 'fearSpent', amount: 1, note: idea });
      }
    });

    root.addEventListener('change', (event) => {
      handleCardChange(event.target);
      suggestKind(event.target as HTMLElement);
    });

    root.addEventListener('submit', (event) => {
      event.preventDefault();
      const form = event.target as HTMLFormElement;
      if (form.dataset.form === 'pc') return submitPc(root, form);
      if (form.dataset.form === 'quick-npc') return submitQuickNpc(root, form);
      if (handleCardSubmit(form)) return;
      if (form.dataset.form === 'consequence') {
        const text = String(new FormData(form).get('text') ?? '').trim();
        if (!text) return;
        return log({ type: 'consequence', text });
      }
      if (form.dataset.form === 'fear') {
        const value = Number(new FormData(form).get('value'));
        editingFear = false;
        const now = currentTable(active.campaign(), tableRules()).fear.value;
        if (!Number.isInteger(value) || value < 0 || value === now) return draw(root);
        return log({ type: 'fearSet', value });
      }
      if (form.dataset.form === 'line') {
        const text = String(new FormData(form).get('text') ?? '');
        const index = Number(form.dataset.index);
        editingLine = undefined;
        draw(root);
        return active.change((c, now) => editEvent(c, index, text, now));
      }
      if (form.dataset.form === 'condition') {
        const condition = String(new FormData(form).get('condition') ?? '');
        const id = form.dataset.id ?? '';
        refocus = 'input[name="condition"]';
        return active.change((c, now) => updateParty(c, id, (pc) => toggleCondition(pc, condition), now));
      }
      if (form.dataset.form === 'countdown') {
        countdownDraft = readCountdownForm(form);
        const result = countdownsFromForm(countdownDraft as CountdownForm, () => crypto.randomUUID());
        if ('error' in result) {
          countdownError = result.error;
          draw(root);
          return;
        }
        countdownDraft = { kind: countdownDraft.kind, loop: countdownDraft.loop };
        countdownError = undefined;
        log({ type: 'countdownAdded', countdowns: result.countdowns });
        return;
      }
      const scene = sceneFrom(form, active.campaign().places);
      severity = undefined;
      sceneForm = undefined;
      if (form.dataset.mode === 'next') {
        active.changeUndoable(`"${scene.name}" started; the last scene is filed in Recap.`, (c, now) => startNextScene(c, scene, now, tableRules()));
      } else {
        const now = currentTable(active.campaign(), tableRules()).scene;
        const changes = sceneChanges(now, scene);
        if (Object.keys(changes).length) log({ type: 'sceneUpdated', changes });
        else draw(root);
      }
    });
  },
};

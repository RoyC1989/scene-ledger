import { ATTITUDES, capitalised, NPC_TEXT_FIELDS, THREAT_HINTS, THREAT_TYPES, type Attitude, type NewNpc, type Npc, type NpcLook, type NpcTextField } from '../../campaign/npcs';
import { ANCESTRIES } from '../../campaign/party';
import { TYPE_QUESTIONS } from '../../campaign/type-helper';
import { typeCard } from '../../guidance';
import { esc } from '../../ui/html';
import { npcTokenHtml } from '../../ui/npc-token';
import { typeCardHtml } from '../../ui/type-card';
import { boxesHtml } from '../table/party-panel';

/** Screen-only state of the Cast view. */
export interface CastUi {
  openId?: string;
  form?: 'add' | 'edit';
  error?: string;
}

/** How each written field is labelled on the card and in the form, with a hint for the form. */
const FIELDS: Readonly<Record<NpcTextField, { label: string; hint: string; lines: number }>> = {
  role: { label: 'Role', hint: 'Job or place in the story: toll keeper, rival, cult leader', lines: 1 },
  appearance: { label: 'Look', hint: 'Two or three things the party notices first', lines: 2 },
  quirks: { label: 'Quirks', hint: 'Two or three habits that make them easy to play', lines: 2 },
  wants: { label: 'Wants', hint: 'What they want, and why', lines: 2 },
  manner: { label: 'How they act', hint: 'How they go after it: bribes, threats, charm…', lines: 2 },
  voice: { label: 'Voice', hint: 'A speech tag: "answers questions with questions"', lines: 1 },
  notes: { label: 'Notes', hint: 'Anything else: history, who they know', lines: 3 },
  secret: { label: 'Secret (GM only)', hint: 'What the players must not see yet', lines: 2 },
};

/** The NPC's token everywhere: their type's frame, their state, and the count for a group of minions. */
export function npcToken(npc: Npc, size: 'small' | 'big' = 'small'): string {
  const f = npc.fight;
  const group = f?.count !== undefined;
  return npcTokenHtml(
    {
      name: npc.name,
      look: npc.look,
      attitude: npc.attitude,
      variant: npc.variant,
      type: f?.type,
      count: f?.count,
      left: group ? f.count! - (f.down ?? 0) : undefined,
      state: f && !group ? { hp: f.hp, stress: f.stress } : undefined,
    },
    size,
  );
}

/** "Bruiser · Difficulty 14", for under the name. */
export function fightLabel(npc: Npc): string {
  const f = npc.fight;
  return f ? [capitalised(f.type), f.difficulty ? `Difficulty ${f.difficulty}` : ''].filter(Boolean).join(' · ') : '';
}

function stepper(npc: Npc, track: 'hp' | 'stress'): string {
  const t = npc.fight![track];
  const id = esc(npc.id);
  const label = track === 'hp' ? 'HP' : 'Stress';
  return `<div class="stepper"><h2>${label}</h2>
  <span class="row tight"><button data-npc-mark="${track}" data-delta="-1" data-id="${id}" aria-label="${label} marked: one less"${t.marked > 0 ? '' : ' disabled'}>−</button>
  <b class="count">${t.marked}<small>/${t.max}</small></b>
  <button data-npc-mark="${track}" data-delta="1" data-id="${id}" aria-label="${label} marked: one more"${t.marked < t.max ? '' : ' disabled'}>+</button></span>
  ${boxesHtml(track, t)}</div>`;
}

/**
 * "Not sure? Which type is this?": one question at a time, then the suggested type's card.
 * Every question and card is in the page already; a tap only shows the next (see actions.ts).
 */
function typeHelper(): string {
  const steps = TYPE_QUESTIONS.map(
    (q, i) => `<div data-helper-step="${i}"${i ? ' hidden' : ''}><p>${esc(q.ask)}</p>
    <p class="row tight"><button type="button" data-helper-answer="yes" data-answer-step="${i}">Yes</button><button type="button" class="ghost" data-helper-answer="no" data-answer-step="${i}">No</button></p></div>`,
  ).join('');
  const results = THREAT_TYPES.map((t) => {
    const card = typeCard(t);
    return `<div data-helper-result="${t}" hidden><h3>${esc(card.name)}</h3><p class="type-card">${typeCardHtml(card)}</p>
    <p class="row tight"><button type="button" data-use-type="${t}">Use ${esc(card.name)}</button><button type="button" class="ghost" data-helper-restart>Start over</button></p></div>`;
  }).join('');
  return `<details class="type-helper wide"><summary>Not sure? Which type is this?</summary><div class="helper-body" aria-live="polite">${steps}${results}</div></details>`;
}

/** The fight form: type (with a plain hint each), group size or HP and Stress, and an optional Difficulty. */
function fightForm(npc: Npc): string {
  const f = npc.fight;
  const types = THREAT_TYPES.map((t) => `<option value="${t}"${t === (f?.type ?? 'standard') ? ' selected' : ''}>${capitalised(t)}: ${THREAT_HINTS[t]}</option>`).join('');
  const num = (name: string, label: string, value: number | undefined, min: number) =>
    `<label class="field">${label} <input name="${name}" type="number" min="${min}" max="999" inputmode="numeric" value="${value ?? ''}"></label>`;
  return `<form data-form="fight" data-id="${esc(npc.id)}" class="fight-form">
  <label class="field wide">Type <select name="type">${types}</select></label>
  ${typeHelper()}
  ${num('hpMax', 'Max HP', f && !f.count ? f.hp.max : undefined, 1)}${num('stressMax', 'Max Stress', f && !f.count ? f.stress.max : undefined, 0)}
  ${num('count', 'How many (minions)', f?.count, 1)}${num('difficulty', 'Difficulty', f?.difficulty, 1)}
  <p class="row"><button>${f ? 'Save the fight' : 'Make it a fight'}</button><span class="muted small" data-fight-error role="status">Numbers from your stat block. Minions only need how many; Difficulty is optional.</span></p>
</form>`;
}

/** On the card: make them a fight, or track the fight they're in. */
function fightHtml(npc: Npc): string {
  const f = npc.fight;
  if (!f) return `<details class="fight-make"><summary>Make it a fight</summary>${fightForm(npc)}</details>`;
  const id = esc(npc.id);
  const tracks = f.count !== undefined
    ? `<div class="stepper"><h2>Standing</h2><span class="row tight">
  <button data-npc-down="${id}" data-delta="1" aria-label="One more down"${f.count - (f.down ?? 0) > 0 ? '' : ' disabled'}>−</button>
  <b class="count">${f.count - (f.down ?? 0)}<small>/${f.count}</small></b>
  <button data-npc-down="${id}" data-delta="-1" aria-label="One back up"${(f.down ?? 0) > 0 ? '' : ' disabled'}>+</button></span></div>`
    : `${stepper(npc, 'hp')}${f.stress.max > 0 ? stepper(npc, 'stress') : ''}`;
  return `<div class="fight"><h2 class="small-head">In a fight · ${esc(capitalised(f.type))}: ${esc(THREAT_HINTS[f.type])}${f.difficulty ? ` · Difficulty ${f.difficulty}` : ''}</h2>
  <div class="steppers">${tracks}</div>
  <details class="fight-make"><summary>Change the fight</summary>${fightForm(npc)}</details>
  <p><button class="ghost" data-end-fight="${id}">Not a fight any more</button></p></div>`;
}

export const lookLabel = (look: NpcLook): string => (look === 'stranger' ? 'Hooded stranger' : capitalised(look));

/** "Dwarf · toll keeper" */
const subtitle = (npc: Npc): string => [lookLabel(npc.look), npc.role].filter(Boolean).map((s) => esc(s!)).join(' · ');

function tile(npc: Npc): string {
  return `<button class="npc-tile att-${npc.attitude}" data-npc="${esc(npc.id)}" aria-haspopup="dialog">
  ${npcToken(npc)}
  <span class="who"><span class="name">${esc(npc.name)}</span><span class="muted small">${[subtitle(npc), esc(fightLabel(npc))].filter(Boolean).join(' · ')}</span>
  <span class="small attitude"><i></i>${capitalised(npc.attitude)}</span></span>
</button>`;
}

function attitudeChips(npc: Npc): string {
  const chips = ATTITUDES.map(
    (a) => `<button class="chip att-${a}${a === npc.attitude ? ' on' : ''}" data-attitude="${a}" data-id="${esc(npc.id)}" aria-pressed="${a === npc.attitude}"><i></i>${capitalised(a)}</button>`,
  ).join('');
  return `<div class="chips" role="group" aria-label="Attitude to the party">${chips}</div>`;
}

/** The Cast view's buttons on a card: change the look, edit, remove, close. */
function castActions(npc: Npc): string {
  const id = esc(npc.id);
  return `<button class="ghost" data-act="another-look" data-id="${id}" title="Another hairstyle or headgear">Another look</button>
      <button class="ghost" data-act="edit-npc">Edit</button>
      <button class="ghost" data-remove-npc="${id}">Remove</button>
      <button class="ghost" data-act="close-npc" aria-label="Close" autofocus>×</button>`;
}

/** An NPC's card, with the given buttons in its head (the Cast view's by default). */
export function npcCardHtml(npc: Npc, actions = castActions(npc), editLink = '<button class="link" data-act="edit-npc">Add a look, what they want and a voice</button>'): string {
  const rows = NPC_TEXT_FIELDS.filter((f) => f !== 'role' && npc[f])
    .map((f) => `<div class="${f === 'secret' ? 'secret' : ''}"><dt>${FIELDS[f].label}</dt><dd>${esc(npc[f]!)}</dd></div>`)
    .join('');
  const empty = `<p class="muted small">Nothing written yet. ${editLink}, so they are easy to play.</p>`;
  return `<section class="panel npc-card" aria-label="${esc(npc.name)}">
  <div class="pc-head">
    ${npcToken(npc, 'big')}
    <div><h3>${esc(npc.name)}</h3><span class="muted small">${subtitle(npc)}</span></div>
    <span class="row pc-actions">${actions}</span>
  </div>
  <h2 class="small-head">Attitude to the party</h2>
  ${attitudeChips(npc)}
  ${fightHtml(npc)}
  ${rows ? `<dl class="npc-fields">${rows}</dl>` : empty}
</section>`;
}

function npcForm(mode: 'add' | 'edit', npc: Npc | undefined, error: string | undefined): string {
  const looks: NpcLook[] = [...ANCESTRIES, 'stranger'];
  const lookOptions = looks.map((l) => `<option value="${l}"${l === (npc?.look ?? 'human') ? ' selected' : ''}>${lookLabel(l)}</option>`).join('');
  const attitude = npc?.attitude ?? 'neutral';
  const attitudeOptions = ATTITUDES.map((a) => `<option value="${a}"${a === attitude ? ' selected' : ''}>${capitalised(a)}</option>`).join('');
  const text = (f: NpcTextField) => {
    const { label, hint, lines } = FIELDS[f];
    const value = esc(npc?.[f] ?? '');
    const input = lines === 1 ? `<input name="${f}" maxlength="120" value="${value}" placeholder="${esc(hint)}">` : `<textarea name="${f}" rows="${lines}" maxlength="600" placeholder="${esc(hint)}">${value}</textarea>`;
    return `<label class="field${f === 'secret' ? ' secret' : ''}${lines > 1 ? ' wide' : ''}">${label} ${input}</label>`;
  };
  return `<section class="panel">
  <form data-form="npc" data-mode="${mode}" class="npc-form">
    <h2>${mode === 'add' ? 'Add an NPC' : 'Edit ' + esc(npc?.name ?? '')}</h2>
    <label class="field">Name <input name="name" maxlength="60" value="${esc(npc?.name ?? '')}" required autofocus></label>
    <label class="field">Portrait <select name="look">${lookOptions}</select></label>
    <label class="field">Attitude <select name="attitude">${attitudeOptions}</select></label>
    ${NPC_TEXT_FIELDS.map(text).join('')}
    ${error ? `<p class="warn">${esc(error)}</p>` : ''}
    <p class="row"><button>${mode === 'add' ? 'Add to the cast' : 'Save'}</button><button type="button" class="ghost" data-act="cancel-npc">Cancel</button>
    <span class="muted small">Only the name is needed; fill in the rest when it matters.</span></p>
  </form>
</section>`;
}

/** The Cast view: everyone the party has met, and the open card or form in a dialog. */
export function castHtml(npcs: readonly Npc[], ui: CastUi): string {
  const open = npcs.find((n) => n.id === ui.openId);
  const newestFirst = [...npcs].reverse();
  const list = npcs.length
    ? `<div class="npc-grid">${newestFirst.map(tile).join('')}</div>`
    : '<p class="muted">No one yet. Add the people the party meets: townsfolk, rivals, villains. Their backdrop colour shows how they feel about the party.</p>';
  const inside = ui.form ? npcForm(ui.form, ui.form === 'edit' ? open : undefined, ui.error) : open ? npcCardHtml(open) : '';
  const dialog = inside ? `<dialog class="pc-dialog npc-dialog glass" aria-label="${esc(open?.name ?? 'Add an NPC')}">${inside}</dialog>` : '';
  return `<section class="glass panel cast">
  <div class="row cast-head"><h1>Cast</h1><span class="muted small">${npcs.length ? `${npcs.length} ${npcs.length === 1 ? 'person' : 'people'}` : ''}</span>
  <button data-act="add-npc" aria-haspopup="dialog">Add an NPC</button></div>
  ${list}
</section>${dialog}`;
}

export function readNpcForm(form: HTMLFormElement): NewNpc {
  const data = new FormData(form);
  const text = (key: string) => String(data.get(key) ?? '');
  const texts = Object.fromEntries(NPC_TEXT_FIELDS.map((f) => [f, text(f)]));
  return { ...texts, name: text('name'), look: (text('look') || 'human') as NpcLook, attitude: (text('attitude') || 'neutral') as Attitude };
}

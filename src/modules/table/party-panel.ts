import type { Campaign } from '../../campaign/campaign';
import { ANCESTRIES, COMMON_CONDITIONS, type Ancestry, type NewPc, type Pc, type Track, type TrackName, trackState } from '../../campaign/party';
import { esc } from '../../ui/html';
import { portraitSvg } from '../../ui/portraits';

/** Screen-only state of the party strip. */
export interface PartyUi {
  openId?: string;
  form?: 'add' | 'edit';
  error?: string;
}

const TRACK_LABEL: Readonly<Record<TrackName, string>> = { hp: 'HP', stress: 'Stress', hope: 'Hope' };
const TRACK_COLOUR: Readonly<Record<TrackName, string>> = { hp: 'var(--hp)', stress: 'var(--stress)', hope: 'var(--hope)' };

/**
 * The track as boxes, like the slots on the character sheet: filled = marked.
 * HP and Stress fill up as things get worse; Hope is a resource, so its boxes are gold diamonds.
 */
export function boxesHtml(name: TrackName, t: Track): string {
  const boxes = Array.from({ length: t.max }, (_, i) => `<i${i < t.marked ? ' class="on"' : ''}></i>`).join('');
  return `<span class="boxes ${name} ${trackState(t)}" style="--c:${TRACK_COLOUR[name]}">${boxes}</span>`;
}

function meter(name: TrackName, t: Track): string {
  const label = `${TRACK_LABEL[name]}: ${t.marked} of ${t.max} marked`;
  return `<span class="meter" title="${label}"><span class="label">${TRACK_LABEL[name]}</span>${boxesHtml(name, t)}<span class="sr-only">${label}</span></span>`;
}

/**
 * A tap on the portrait moves the spotlight; a tap on the rest opens the card.
 * Every token has the same height whatever its state, so the page never jumps:
 * the spotlight shows as light only, and the conditions line is always there.
 */
function token(pc: Pc, lit: boolean, open: boolean): string {
  const conditions = esc(pc.conditions.join(' · '));
  const id = esc(pc.id);
  const spotLabel = lit ? `Take ${esc(pc.name)} out of the spotlight` : `Put ${esc(pc.name)} in the spotlight`;
  return `<div class="token${lit ? ' spot' : ''}${open ? ' open' : ''}">
  <button class="spot-toggle" data-spot="${id}" aria-pressed="${lit}" aria-label="${spotLabel}" title="${spotLabel}"><span class="portrait">${portraitSvg(pc.name, pc.ancestry, lit, pc)}</span></button>
  <button class="who" data-pc="${id}" aria-haspopup="dialog"><span class="name">${esc(pc.name)}${lit ? '<span class="sr-only">, in the spotlight</span>' : ''}</span>
  ${meter('hp', pc.hp)}${meter('stress', pc.stress)}${meter('hope', pc.hope)}<span class="badge"${conditions ? ` title="${conditions}"` : ''}>${conditions}</span></button>
</div>`;
}

function stepper(pc: Pc, name: TrackName): string {
  const t = pc[name];
  const id = esc(pc.id);
  const what = name === 'hope' ? 'Hope' : `${TRACK_LABEL[name]} marked`;
  return `<div class="stepper"><h2>${TRACK_LABEL[name]}</h2>
  <span class="row tight"><button data-mark="${name}" data-delta="-1" data-id="${id}" aria-label="${what}: one less"${t.marked > 0 ? '' : ' disabled'}>−</button>
  <b class="count" style="color:${TRACK_COLOUR[name]}">${t.marked}<small>/${t.max}</small></b>
  <button data-mark="${name}" data-delta="1" data-id="${id}" aria-label="${what}: one more"${t.marked < t.max ? '' : ' disabled'}>+</button></span>
  ${boxesHtml(name, t)}</div>`;
}

function card(pc: Pc, lit: boolean): string {
  const id = esc(pc.id);
  const has = (c: string) => pc.conditions.some((x) => x.toLowerCase() === c.toLowerCase());
  const quick = COMMON_CONDITIONS.map((c) => `<button data-cond="${c}" data-id="${id}" aria-pressed="${has(c)}"${has(c) ? ' class="on"' : ''}>${c}</button>`).join('');
  const custom = pc.conditions
    .filter((c) => !COMMON_CONDITIONS.some((x) => x.toLowerCase() === c.toLowerCase()))
    .map((c) => `<button class="on" data-cond="${esc(c)}" data-id="${id}" aria-pressed="true" title="Remove">${esc(c)} ×</button>`)
    .join('');
  return `<section class="panel pc-card" aria-label="${esc(pc.name)}">
  <div class="pc-head">
    <span class="portrait big">${portraitSvg(pc.name, pc.ancestry, lit, pc)}</span>
    <div><h3>${esc(pc.name)}</h3><span class="muted small">${pc.ancestry[0]!.toUpperCase() + pc.ancestry.slice(1)} · thresholds Major ${pc.thresholds.major} · Severe ${pc.thresholds.severe}</span></div>
    <span class="row pc-actions">
      <button data-spot="${id}"${lit ? ' class="lit"' : ''}>${lit ? 'Spotlight off' : 'Spotlight'}</button>
      <button class="ghost" data-act="edit-pc">Edit</button>
      <button class="ghost" data-remove-pc="${id}">Remove</button>
      <button class="ghost" data-act="close-pc" aria-label="Close" autofocus>×</button>
    </span>
  </div>
  <div class="steppers">${stepper(pc, 'hp')}${stepper(pc, 'stress')}${stepper(pc, 'hope')}</div>
  <div class="conditions"><h2>Conditions</h2><div class="row">${quick}${custom}
    <form data-form="condition" data-id="${id}" class="row tight"><input name="condition" placeholder="Other…" maxlength="40" size="10" aria-label="Another condition"><button>Add</button></form>
  </div></div>
</section>`;
}

function pcForm(mode: 'add' | 'edit', pc: Pc | undefined, error: string | undefined): string {
  const v = (n: number | undefined) => (n === undefined ? '' : String(n));
  const num = (name: string, label: string, value: number | undefined) =>
    `<label class="field">${label} <input name="${name}" type="number" min="1" max="99" inputmode="numeric" value="${v(value)}" required></label>`;
  const ancestry = ANCESTRIES.map((a) => `<option value="${a}"${a === pc?.ancestry ? ' selected' : ''}>${a[0]!.toUpperCase() + a.slice(1)}</option>`).join('');
  return `<section class="panel">
  <form data-form="pc" data-mode="${mode}" class="pc-form">
    <h2>${mode === 'add' ? 'Add a player character' : 'Edit ' + esc(pc?.name ?? '')}</h2>
    <label class="field">Name <input name="name" maxlength="60" value="${esc(pc?.name ?? '')}" required autofocus></label>
    <label class="field">Portrait <select name="ancestry">${ancestry}</select></label>
    ${num('hpMax', 'Max HP', pc?.hp.max)}${num('stressMax', 'Max Stress', pc?.stress.max)}${num('hopeMax', 'Max Hope', pc?.hope.max)}
    ${num('major', 'Major threshold', pc?.thresholds.major)}${num('severe', 'Severe threshold', pc?.thresholds.severe)}
    ${error ? `<p class="warn">${esc(error)}</p>` : ''}
    <p class="row"><button>${mode === 'add' ? 'Add to the party' : 'Save'}</button><button type="button" class="ghost" data-act="cancel-pc">Cancel</button>
    <span class="muted small">Copy the numbers from the character sheet.</span></p>
  </form>
</section>`;
}

/** The party strip, plus the open card or form in a dialog that floats over the page (see `showPartyDialog`). */
export function partyHtml(campaign: Campaign, ui: PartyUi): string {
  const open = campaign.party.find((pc) => pc.id === ui.openId);
  const tokens = campaign.party.map((pc) => token(pc, pc.id === campaign.spotlightId, pc.id === open?.id)).join('');
  const add = `<button class="token add" data-act="add-pc" aria-haspopup="dialog" aria-label="Add a PC" title="Add a PC"><span class="portrait plus">+</span><span class="who"><span class="name">Add a PC</span><span class="muted small">HP, Stress, Hope</span></span></button>`;
  const inside = ui.form ? pcForm(ui.form, ui.form === 'edit' ? open : undefined, ui.error) : open ? card(open, open.id === campaign.spotlightId) : '';
  const dialog = inside ? `<dialog class="pc-dialog glass" aria-label="${esc(open?.name ?? 'Add a player character')}">${inside}</dialog>` : '';
  return `<section class="party" aria-label="Party">${tokens}${add}</section>${dialog}`;
}

export function readPcForm(form: HTMLFormElement): NewPc {
  const data = new FormData(form);
  const n = (key: string) => (String(data.get(key) ?? '').trim() === '' ? Number.NaN : Number(data.get(key)));
  return {
    name: String(data.get('name') ?? ''),
    ancestry: String(data.get('ancestry') ?? 'human') as Ancestry,
    hpMax: n('hpMax'),
    stressMax: n('stressMax'),
    hopeMax: n('hopeMax'),
    major: n('major'),
    severe: n('severe'),
  };
}

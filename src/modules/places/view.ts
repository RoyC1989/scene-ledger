import { PLACE_CONTEXTS, PLACE_TEXT_FIELDS, TERRAINS, type NewPlace, type Place, type PlaceContext, type PlaceTextField, type Terrain } from '../../campaign/places';
import type { Npc } from '../../campaign/npcs';
import { hrefFor } from '../../shell/router';
import { esc } from '../../ui/html';
import { npcToken } from '../cast/cards';
import { placeSvg, terrainLabel } from '../../ui/place-picture';
import { CONTEXT_LABELS } from '../table/model';

/** Screen-only state of the Places view. */
export interface PlacesUi {
  openId?: string;
  form?: 'add' | 'edit';
  error?: string;
}

/** How each written field is labelled on the card and in the form, with a hint for the form. */
const FIELDS: Readonly<Record<PlaceTextField, { label: string; hint: string; lines: number }>> = {
  description: { label: 'What it\'s like', hint: 'Two or three things the party sees, hears or smells first', lines: 2 },
  mood: { label: 'Mood', hint: 'The feeling of it: hushed, festive, watchful', lines: 1 },
  dangers: { label: 'Dangers', hint: 'What can hurt or slow the party here', lines: 2 },
  notes: { label: 'Notes', hint: 'Anything else: history, what can be found, who runs it', lines: 3 },
  secret: { label: 'Secret (GM only)', hint: 'What the players must not see yet', lines: 2 },
};

/** "Hills · usually exploration", for under the name. */
function subtitle(place: Place): string {
  return [terrainLabel(place.terrain), place.context ? `usually ${CONTEXT_LABELS[place.context].toLowerCase()}` : ''].filter(Boolean).join(' · ');
}

/** The Cast members who are usually at this place, oldest first. */
export const peopleAt = (place: Place, npcs: readonly Npc[]): readonly Npc[] => npcs.filter((n) => n.placeId === place.id);

function tile(place: Place, npcs: readonly Npc[]): string {
  const people = peopleAt(place, npcs).length;
  const line = [subtitle(place), people ? `${people} ${people === 1 ? 'person' : 'people'}` : '', place.mood ?? ''].filter(Boolean).join(' · ');
  return `<button class="place-tile" data-place="${esc(place.id)}" aria-haspopup="dialog">
  <span class="place-picture">${placeSvg(place.name, place.terrain)}</span>
  <span class="who"><span class="name">${esc(place.name)}</span><span class="muted small">${esc(line)}</span></span>
</button>`;
}

/**
 * Who's usually there: their tokens (a tap opens their card in the Cast), a way to take someone
 * off, and a pick from the rest of the Cast. Someone usually elsewhere moves here.
 */
function whoIsThere(place: Place, npcs: readonly Npc[], places: readonly Place[]): string {
  const here = peopleAt(place, npcs);
  const tokens = here
    .map((n) => `<span class="there"><a class="scene-npc att-${n.attitude}" href="${hrefFor('cast', n.id)}">${npcToken(n)}<span class="name">${esc(n.name)}</span></a><button class="ghost" data-unplace="${esc(n.id)}" aria-label="${esc(n.name)} is not usually here">×</button></span>`)
    .join('');
  const elsewhere = (n: Npc) => places.find((p) => p.id === n.placeId)?.name;
  const others = [...npcs].reverse().filter((n) => n.placeId !== place.id);
  const pick = others.length
    ? `<form data-form="place-npc" class="row tight"><select name="npc" aria-label="Someone from the Cast">${others
        .map((n) => `<option value="${esc(n.id)}">${esc(n.name)}${elsewhere(n) ? ` (now at ${esc(elsewhere(n)!)})` : ''}</option>`)
        .join('')}</select><button>Usually here</button></form>`
    : npcs.length ? '' : '<p class="muted small">Add people in the Cast, then place them here.</p>';
  return `<h2 class="small-head">Who's there</h2>
  <div class="scene-cast">${tokens || '<span class="muted small">No one yet.</span>'}</div>
  ${pick}`;
}

/** A place's card: the picture, what it's like, and the GM's buttons. */
export function placeCardHtml(place: Place, npcs: readonly Npc[] = [], places: readonly Place[] = [place]): string {
  const id = esc(place.id);
  const rows = PLACE_TEXT_FIELDS.filter((f) => place[f])
    .map((f) => `<div class="${f === 'secret' ? 'secret' : ''}"><dt>${FIELDS[f].label}</dt><dd>${esc(place[f]!)}</dd></div>`)
    .join('');
  const empty = '<p class="muted small">Nothing written yet. <button class="link" data-act="edit-place">Add what it\'s like, its mood and dangers</button>, so it\'s easy to describe.</p>';
  return `<section class="panel npc-card place-card" aria-label="${esc(place.name)}">
  <div class="place-banner">${placeSvg(place.name, place.terrain)}</div>
  <div class="pc-head">
    <div><h3>${esc(place.name)}</h3><span class="muted small">${esc(subtitle(place))}</span></div>
    <span class="row pc-actions">
      <button class="ghost" data-act="edit-place">Edit</button>
      <button class="ghost" data-remove-place="${id}">Remove</button>
      <button class="ghost" data-act="close-place" aria-label="Close" autofocus>×</button>
    </span>
  </div>
  ${rows ? `<dl class="npc-fields">${rows}</dl>` : empty}
  ${whoIsThere(place, npcs, places)}
</section>`;
}

const options = <T extends string>(values: readonly T[], label: (v: T) => string, chosen: T | undefined) =>
  values.map((v) => `<option value="${v}"${v === chosen ? ' selected' : ''}>${esc(label(v))}</option>`).join('');

function placeForm(mode: 'add' | 'edit', place: Place | undefined, error: string | undefined): string {
  const text = (f: PlaceTextField) => {
    const { label, hint, lines } = FIELDS[f];
    const value = esc(place?.[f] ?? '');
    const input = lines === 1 ? `<input name="${f}" maxlength="120" value="${value}" placeholder="${esc(hint)}">` : `<textarea name="${f}" rows="${lines}" maxlength="600" placeholder="${esc(hint)}">${value}</textarea>`;
    return `<label class="field${f === 'secret' ? ' secret' : ''}${lines > 1 ? ' wide' : ''}">${label} ${input}</label>`;
  };
  return `<section class="panel">
  <form data-form="place" data-mode="${mode}" class="npc-form">
    <h2>${mode === 'add' ? 'Add a place' : 'Edit ' + esc(place?.name ?? '')}</h2>
    <label class="field">Name <input name="name" maxlength="80" value="${esc(place?.name ?? '')}" required autofocus></label>
    <label class="field">Picture <select name="terrain">${options(TERRAINS, terrainLabel, place?.terrain ?? 'town')}</select></label>
    <label class="field">Usual scene <select name="context"><option value="">The GM decides each time</option>${options(PLACE_CONTEXTS, (c) => CONTEXT_LABELS[c], place?.context)}</select></label>
    ${PLACE_TEXT_FIELDS.map(text).join('')}
    ${error ? `<p class="warn">${esc(error)}</p>` : ''}
    <p class="row"><button>${mode === 'add' ? 'Add the place' : 'Save'}</button><button type="button" class="ghost" data-act="cancel-place">Cancel</button>
    <span class="muted small">Only the name is needed; fill in the rest when it matters.</span></p>
  </form>
</section>`;
}

/** The Places view: everywhere the party goes, and the open card or form in a dialog. */
export function placesHtml(places: readonly Place[], ui: PlacesUi, npcs: readonly Npc[] = []): string {
  const open = places.find((p) => p.id === ui.openId);
  const list = places.length
    ? `<div class="place-grid">${[...places].reverse().map((p) => tile(p, npcs)).join('')}</div>`
    : '<p class="muted">No places yet. Add where the party goes: towns, ruins, the road between. A few words on the mood and the dangers are enough to describe it at the table.</p>';
  const inside = ui.form ? placeForm(ui.form, ui.form === 'edit' ? open : undefined, ui.error) : open ? placeCardHtml(open, npcs, places) : '';
  const dialog = inside ? `<dialog class="pc-dialog npc-dialog place-dialog glass" aria-label="${esc(open?.name ?? 'Add a place')}">${inside}</dialog>` : '';
  return `<section class="glass panel cast">
  <div class="row cast-head"><h1>Places</h1><span class="muted small">${places.length ? `${places.length} ${places.length === 1 ? 'place' : 'places'}` : ''}</span>
  <button data-act="add-place" aria-haspopup="dialog">Add a place</button></div>
  ${list}
</section>${dialog}`;
}

export function readPlaceForm(form: HTMLFormElement): NewPlace {
  const data = new FormData(form);
  const text = (key: string) => String(data.get(key) ?? '');
  const texts = Object.fromEntries(PLACE_TEXT_FIELDS.map((f) => [f, text(f)]));
  const context = text('context');
  return { ...texts, name: text('name'), terrain: (text('terrain') || 'town') as Terrain, ...(context ? { context: context as PlaceContext } : {}) };
}

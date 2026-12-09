import { ATTITUDES, capitalised, type Attitude, type Npc, type NpcLook } from '../../campaign/npcs';
import { ANCESTRIES } from '../../campaign/party';
import type { ScenePlace, ScenePresence } from '../../core/scene';
import { hrefFor } from '../../shell/router';
import { esc } from '../../ui/html';
import { lookLabel, npcCardHtml, npcToken, type CardContext } from '../cast/cards';

/** Screen-only state of the "In this scene" strip: an NPC's card, or the picker to bring someone in. */
export interface SceneCastUi {
  openId?: string;
  picking?: boolean;
  error?: string;
}


/** The card's buttons at the table: change the look, step out of the scene, edit in the Cast, close. */
function tableActions(npc: Npc): string {
  const id = esc(npc.id);
  return `<button class="ghost" data-act="another-look" data-id="${id}" title="Another hairstyle or headgear">Another look</button>
      <button class="ghost" data-leave="${id}">Leave the scene</button>
      <a class="click ghost" href="${hrefFor('cast', npc.id)}">Edit in Cast</a>
      <button class="ghost" data-act="close-scene-npc" aria-label="Close" autofocus>×</button>`;
}

const grid = (npcs: readonly Npc[]) =>
  `<div class="npc-grid">${npcs
    .map((npc) => `<button class="npc-tile att-${npc.attitude}" data-join="${esc(npc.id)}">${npcToken(npc)}<span class="who"><span class="name">${esc(npc.name)}</span><span class="muted small">${esc([lookLabel(npc.look), npc.role].filter(Boolean).join(' · '))}</span></span></button>`)
    .join('')}</div>`;

/**
 * Bring someone in: the Cast members who aren't here yet (those usually at the scene's place
 * first, with a button to bring them all), or a new NPC with just a name.
 */
function picker(away: readonly Npc[], error: string | undefined, place: ScenePlace | undefined): string {
  const looks: NpcLook[] = [...ANCESTRIES, 'stranger'];
  const usual = place ? away.filter((n) => n.placeId === place.id) : [];
  const rest = away.filter((n) => !usual.includes(n));
  const usualList = usual.length
    ? `<div class="row"><h3 class="small-head">Usually at ${esc(place!.name)}</h3><button class="ghost" data-act="join-usual">Bring them all in</button></div>${grid(usual)}${rest.length ? '<h3 class="small-head">Everyone else</h3>' : ''}`
    : '';
  const list = away.length ? usualList + (rest.length ? grid(rest) : '') : '<p class="muted small">Everyone in the Cast is here already.</p>';
  return `<section class="panel scene-picker">
  <div class="row"><h2>Who comes into the scene?</h2><button class="ghost" data-act="close-scene-npc" aria-label="Close" style="margin-left:auto">×</button></div>
  ${list}
  <form data-form="quick-npc" class="row quick-npc">
    <label class="field">Someone new <input name="name" maxlength="60" placeholder="Name" required></label>
    <select name="look" aria-label="Portrait">${looks.map((l) => `<option value="${l}">${lookLabel(l)}</option>`).join('')}</select>
    <select name="attitude" aria-label="Attitude">${ATTITUDES.map((a) => `<option value="${a}"${a === 'neutral' ? ' selected' : ''}>${capitalised(a)}</option>`).join('')}</select>
    <button>Add to the scene</button>
  </form>
  ${error ? `<p class="warn">${esc(error)}</p>` : '<p class="muted small">Someone new also joins the Cast, where you can fill in the rest later.</p>'}
</section>`;
}

/**
 * The NPCs in the scene, under the party: a tap opens their card (attitude, look, leave).
 * NPCs removed from the Cast since they joined are left out.
 */
export function sceneCastHtml(npcs: readonly Npc[], present: readonly ScenePresence[], ui: SceneCastUi, ctx?: CardContext, place?: ScenePlace): string {
  const here = present.flatMap((p) => npcs.find((n) => n.id === p.id) ?? []);
  const away = [...npcs].reverse().filter((n) => !here.includes(n));
  const tokens = here
    .map((npc) => `<button class="scene-npc att-${npc.attitude}" data-scene-npc="${esc(npc.id)}" aria-haspopup="dialog">${npcToken(npc)}<span class="name">${esc(npc.name)}</span></button>`)
    .join('');
  const open = here.find((n) => n.id === ui.openId);
  const inside = ui.picking
    ? picker(away, ui.error, place)
    : open
      ? npcCardHtml(open, tableActions(open), `<a href="${hrefFor('cast', open.id)}">Add a look, what they want and a voice in the Cast</a>`, ctx)
      : '';
  const dialog = inside ? `<dialog class="pc-dialog npc-dialog glass" aria-label="${esc(open?.name ?? 'Who comes into the scene?')}">${inside}</dialog>` : '';
  return `<section class="scene-cast" aria-label="In this scene">
  <span class="muted small">In this scene</span>${tokens}
  <button class="ghost add-npc" data-act="scene-add-npc" aria-haspopup="dialog">+ ${here.length ? 'Someone else' : 'Someone'}</button>
</section>${dialog}`;
}

export function readQuickNpc(form: HTMLFormElement): { name: string; look: NpcLook; attitude: Attitude } {
  const data = new FormData(form);
  return { name: String(data.get('name') ?? ''), look: String(data.get('look') || 'human') as NpcLook, attitude: String(data.get('attitude') || 'neutral') as Attitude };
}

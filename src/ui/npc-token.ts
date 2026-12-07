import { capitalised, type Attitude, type NpcLook, type ThreatType } from '../campaign/npcs';
import { esc } from './html';
import { npcPortraitSvg, type PortraitState } from './portraits';

/**
 * Small glyphs for the threat badge, in a 12 × 12 box, drawn in the badge's text colour.
 * The frame already tells minion, standard and solo apart by size and ring; the badge names the rest.
 */
const BADGES: Partial<Record<ThreatType, string>> = {
  bruiser: '<path d="M1.5 2H8.5V6H1.5Z" fill="currentColor"/><path d="M5 6 9.8 11" stroke="currentColor" stroke-width="2"/>',
  leader: '<path d="M1.5 9.5 2.5 3.5 4.8 6 6 2 7.2 6 9.5 3.5 10.5 9.5Z" fill="currentColor"/>',
  solo: '<path d="M6 .8 7.5 4.3 11.2 4.6 8.4 7 9.3 10.8 6 8.8 2.7 10.8 3.6 7 .8 4.6 4.5 4.3Z" fill="currentColor"/>',
  ranged: '<circle cx="6" cy="6" r="3.6" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M6 .8V3.4M6 8.6V11.2M.8 6H3.4M8.6 6H11.2" stroke="currentColor" stroke-width="1.4"/>',
  skulk: '<path d="M1.5 6.5C3.5 9 8.5 9 10.5 6.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M3 8.3 2 10M6 9V11M9 8.3 10 10" stroke="currentColor" stroke-width="1.3"/>',
  support: '<path d="M6 1.5V10.5M1.5 6H10.5" stroke="currentColor" stroke-width="2.2"/>',
  social: '<path d="M2 2.5H10A1 1 0 0 1 11 3.5V7.5A1 1 0 0 1 10 8.5H5.5L3 10.8V8.5H2A1 1 0 0 1 1 7.5V3.5A1 1 0 0 1 2 2.5Z" fill="currentColor"/>',
};

export interface NpcTokenInput {
  readonly name: string;
  readonly look: NpcLook;
  readonly attitude: Attitude;
  readonly variant?: number;
  /** No type: townsfolk, a plain circle like a PC's. */
  readonly type?: ThreatType;
  /** Minions come in a group: how many, and how many are still standing. */
  readonly count?: number;
  readonly left?: number;
  readonly state?: PortraitState;
  readonly lit?: boolean;
}

/**
 * An NPC's token: the portrait in a frame for its threat type (the bigger and heavier, the more
 * dangerous), a badge for the type, and a count for minions. The look is styled in styles.css (`.npc`).
 */
export function npcTokenHtml(npc: NpcTokenInput, size: 'small' | 'big' = 'small'): string {
  const type = npc.type;
  const build = type === 'bruiser' ? 'broad' : type === 'horde' ? 'horde' : undefined;
  const svg = npcPortraitSvg({ name: npc.name, look: npc.look, attitude: npc.attitude, variant: npc.variant, build, state: npc.state, lit: npc.lit });
  const glyph = type ? BADGES[type] : undefined;
  const badge = glyph ? `<span class="npc-badge" title="${capitalised(type!)}" aria-hidden="true"><svg viewBox="0 0 12 12">${glyph}</svg></span>` : '';
  const left = npc.left ?? npc.count;
  const counted = npc.count !== undefined && npc.count > 1;
  const count = counted ? `<span class="npc-count" aria-hidden="true">${left !== undefined && left < npc.count! ? `${left}/${npc.count}` : `×${npc.count}`}</span>` : '';
  const out = npc.count !== undefined && left === 0 ? ' out' : '';
  const what = [capitalised(npc.attitude), type ? capitalised(type) : '', counted ? `${left} of ${npc.count} standing` : ''].filter(Boolean).join(', ');
  return `<span class="npc ${type ?? 'townsfolk'} ${size}${out}"><span class="disc">${svg}</span>${badge}${count}<span class="sr-only">${esc(what)}</span></span>`;
}

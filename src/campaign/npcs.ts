import type { Thresholds, Tier } from '../core/locked';
import { parseDamage } from '../core/stat-block';
import type { Ancestry } from './party';

/** How an NPC feels about the party, from worst to best. The portrait's backdrop shows it. */
export const ATTITUDES = ['hostile', 'wary', 'neutral', 'friendly', 'devoted'] as const;
export type Attitude = (typeof ATTITUDES)[number];

/**
 * The adversary types, roughly from least to most dangerous, then the ones with a special role.
 * An NPC without a type is townsfolk: not meant to be fought.
 */
export const THREAT_TYPES = ['minion', 'standard', 'bruiser', 'leader', 'solo', 'horde', 'ranged', 'skulk', 'support', 'social'] as const;
export type ThreatType = (typeof THREAT_TYPES)[number];

/** What an NPC looks like: an ancestry's silhouette, or a hooded stranger who gives nothing away. */
export type NpcLook = Ancestry | 'stranger';

export const capitalised = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1);

/** The written parts of an NPC card. All optional: a name is enough to get going at the table. */
export const NPC_TEXT_FIELDS = ['role', 'appearance', 'quirks', 'wants', 'manner', 'voice', 'notes', 'secret'] as const;
export type NpcTextField = (typeof NPC_TEXT_FIELDS)[number];

/**
 * A person the party meets: townsfolk, a rival, a villain. The attitude is to the party and changes
 * in play; whether they're truly good or evil belongs in the secret, which players never see.
 */
export interface Npc extends Partial<Readonly<Record<NpcTextField, string>>> {
  readonly id: string;
  readonly name: string;
  readonly look: NpcLook;
  /** The GM's pick of hair or headgear; without one, the name picks. */
  readonly variant?: number;
  readonly attitude: Attitude;
  /** Set once the NPC is an adversary ("Make it a fight"); townsfolk have none. */
  readonly fight?: NpcFight;
  /** The place where they're usually found (a Places id), if any. */
  readonly placeId?: string;
}

export type NewNpc = Omit<Npc, 'id' | 'variant' | 'fight'>;

/** The NPC with these texts, trimmed; empty ones are left out. */
function withTexts<T extends Partial<Record<NpcTextField, string>>>(base: T, input: Partial<Record<NpcTextField, string>>): T {
  const out: Record<string, unknown> = { ...base };
  for (const field of NPC_TEXT_FIELDS) {
    const text = input[field]?.trim();
    if (text) out[field] = text;
    else delete out[field];
  }
  return out as T;
}

/** Builds an NPC from the form, or explains what's missing. */
export function createNpc(id: string, input: NewNpc): Npc | { readonly error: string } {
  const name = input.name.trim();
  if (!name) return { error: 'Give them a name, even a working one ("the toll keeper").' };
  const base: Npc = { id, name, look: input.look, attitude: input.attitude, ...(input.placeId ? { placeId: input.placeId } : {}) };
  return withTexts(base, input);
}

/** The NPC with the form's changes; the chosen look stays. */
export function editNpc(npc: Npc, input: NewNpc): Npc | { readonly error: string } {
  const made = createNpc(npc.id, input);
  if ('error' in made) return made;
  const withFight = npc.fight ? { ...made, fight: npc.fight } : made;
  return npc.variant === undefined || input.look !== npc.look ? withFight : { ...withFight, variant: npc.variant };
}

/** Where they're usually found; undefined for nowhere in particular. */
export function withPlace<T extends Npc>(npc: T, placeId: string | undefined): T {
  const { placeId: _old, ...rest } = npc;
  return (placeId ? { ...rest, placeId } : rest) as T;
}

export const withAttitude = (npc: Npc, attitude: Attitude): Npc => ({ ...npc, attitude });
export const withVariant = (npc: Npc, variant: number): Npc => ({ ...npc, variant });

/**
 * Each type in a few plain words of our own, for the GM picking one: what it does at the table.
 * The fight builder (later) explains them more fully.
 */
export const THREAT_HINTS: Readonly<Record<ThreatType, string>> = {
  minion: 'goes down to any hit; comes in groups',
  standard: 'an ordinary foe with no special role',
  bruiser: 'hits hard and can take a beating',
  leader: 'directs the others and makes them better',
  solo: 'takes on the whole party alone',
  horde: 'a crowd acting as one, weaker as it is cut down',
  ranged: 'strikes from afar, fragile up close',
  skulk: 'ambushes, slips away, hard to pin down',
  support: 'helps its allies or hinders the party',
  social: 'a challenge of words rather than blows',
};

/** Tracks for a fight, like a PC's: marked out of max. */
export interface NpcTrack {
  readonly marked: number;
  readonly max: number;
}

/**
 * An NPC as an adversary. Minions are counted as a group (how many, how many are down) instead of
 * tracking HP; everyone else marks HP and Stress. The numbers come from the GM's own stat block.
 */
export interface NpcFight {
  readonly type: ThreatType;
  readonly hp: NpcTrack;
  readonly stress: NpcTrack;
  readonly difficulty?: number;
  readonly count?: number;
  readonly down?: number;
  /** The rest of the stat block, all optional: the tier it was built for, its attack, damage and thresholds. */
  readonly tier?: Tier;
  readonly attackModifier?: number;
  readonly damage?: string;
  readonly thresholds?: Thresholds;
}

export interface FightInput {
  readonly type: ThreatType;
  readonly hpMax: number;
  readonly stressMax: number;
  readonly difficulty?: number;
  readonly count: number;
  readonly tier?: Tier;
  readonly attackModifier?: number;
  readonly damage?: string;
  readonly thresholds?: Thresholds;
}

const whole = (n: number, min: number) => Number.isInteger(n) && n >= min;

/** Turns an NPC into an adversary, or changes the fight (marks are kept, within the new maximums). */
export function makeFight(npc: Npc, input: FightInput): Npc | { readonly error: string } {
  const minion = input.type === 'minion';
  if (minion && !whole(input.count, 1)) return { error: 'How many are in the group? 1 or more.' };
  if (!minion && (!whole(input.hpMax, 1) || !whole(input.stressMax, 0))) return { error: 'HP needs a maximum of 1 or more, and Stress 0 or more, from the stat block.' };
  if (input.difficulty !== undefined && !whole(input.difficulty, 1)) return { error: 'Difficulty is a whole number, 1 or more (or leave it empty).' };
  if (input.attackModifier !== undefined && !Number.isInteger(input.attackModifier)) return { error: 'Attack is a whole number like +3 or −1 (or leave it empty).' };
  const damage = input.damage?.trim();
  if (damage && parseDamage(damage) === undefined) return { error: 'Damage is dice like 1d10+3, or a number (or leave it empty).' };
  const t = minion ? undefined : input.thresholds;
  if (t && !(whole(t.major, 1) && whole(t.severe, 1) && t.major < t.severe)) return { error: 'Thresholds need Major below Severe, both 1 or more (or leave both empty).' };
  const before = npc.fight;
  const kept = (t: NpcTrack | undefined, max: number): NpcTrack => ({ marked: Math.min(t?.marked ?? 0, max), max });
  const fight: NpcFight = {
    type: input.type,
    hp: minion ? { marked: 0, max: 1 } : kept(before?.hp, input.hpMax),
    stress: minion ? { marked: 0, max: 0 } : kept(before?.stress, input.stressMax),
    ...(input.difficulty !== undefined ? { difficulty: input.difficulty } : {}),
    ...(minion ? { count: input.count, down: Math.min(before?.down ?? 0, input.count) } : {}),
    ...(input.tier !== undefined ? { tier: input.tier } : {}),
    ...(input.attackModifier !== undefined ? { attackModifier: input.attackModifier } : {}),
    ...(damage ? { damage: damage.replace(/\s+/g, '') } : {}),
    ...(t ? { thresholds: { major: t.major, severe: t.severe } } : {}),
  };
  return { ...npc, fight };
}

/** Back to townsfolk: the fight's numbers are dropped. */
export function endFight<T extends Npc>(npc: T): T {
  const { fight: _gone, ...rest } = npc;
  return rest as T;
}

/** Marks (or clears, with a negative delta) HP or Stress, kept between 0 and the max. */
export function markNpc<T extends Npc>(npc: T, track: 'hp' | 'stress', delta: number): T {
  if (!npc.fight) return npc;
  const t = npc.fight[track];
  return { ...npc, fight: { ...npc.fight, [track]: { ...t, marked: Math.min(t.max, Math.max(0, t.marked + delta)) } } };
}

/** Minions: one more (or one fewer, with -1) down, kept between none and the whole group. */
export function downMinions<T extends Npc>(npc: T, delta: number): T {
  const f = npc.fight;
  if (!f?.count) return npc;
  return { ...npc, fight: { ...f, down: Math.min(f.count, Math.max(0, (f.down ?? 0) + delta)) } };
}

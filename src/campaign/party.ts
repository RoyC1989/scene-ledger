import type { Thresholds } from '../core/locked';

/** Silhouettes we can draw for placeholder portraits (more later). */
/** The Core Set's ancestries: the five most common first, then the rest alphabetically (the order of the picker). */
export const ANCESTRIES = [
  'human', 'elf', 'dwarf', 'orc', 'goblin',
  'clank', 'drakona', 'faerie', 'faun', 'firbolg', 'fungril', 'galapa', 'giant', 'halfling', 'infernis', 'katari', 'ribbet', 'simiah',
] as const;
export type Ancestry = (typeof ANCESTRIES)[number];

/** Something a PC marks, with its maximum from the character sheet. */
export interface Track {
  readonly marked: number;
  readonly max: number;
}

/**
 * How close a track is to all marked: the last empty slot matters (for HP the next mark
 * means a death move, for Stress it spills over), so the app warns about it.
 */
export function trackState(t: Track): 'open' | 'last' | 'full' {
  if (t.max > 0 && t.marked >= t.max) return 'full';
  return t.max - t.marked === 1 ? 'last' : 'open';
}

/** A player character's token: what the GM needs to see at a glance. Numbers come from the sheet. */
export interface Pc {
  readonly id: string;
  readonly name: string;
  readonly ancestry: Ancestry;
  readonly hp: Track;
  readonly stress: Track;
  /** Hope the PC has now (not marked), out of its max. */
  readonly hope: Track;
  readonly thresholds: Thresholds;
  readonly conditions: readonly string[];
}

export type TrackName = 'hp' | 'stress' | 'hope';

/** Conditions offered with one tap; the GM can type others. */
export const COMMON_CONDITIONS = ['Hidden', 'Restrained', 'Vulnerable'] as const;

export interface NewPc {
  readonly name: string;
  readonly ancestry: Ancestry;
  readonly hpMax: number;
  readonly stressMax: number;
  readonly hopeMax: number;
  readonly major: number;
  readonly severe: number;
}

const wholeAtLeast = (n: number, min: number) => Number.isInteger(n) && n >= min;

/** Builds a PC from the form, or explains in plain words what's wrong. */
export function createPc(id: string, input: NewPc): Pc | { readonly error: string } {
  const name = input.name.trim();
  if (!name) return { error: 'Give the character a name.' };
  if (![input.hpMax, input.stressMax, input.hopeMax].every((n) => wholeAtLeast(n, 1))) {
    return { error: 'HP, Stress and Hope need a maximum of 1 or more, from the character sheet.' };
  }
  if (!wholeAtLeast(input.major, 1) || !wholeAtLeast(input.severe, input.major + 1)) {
    return { error: 'Thresholds: Major is 1 or more, and Severe is higher than Major.' };
  }
  return {
    id,
    name,
    ancestry: input.ancestry,
    hp: { marked: 0, max: input.hpMax },
    stress: { marked: 0, max: input.stressMax },
    hope: { marked: 0, max: input.hopeMax },
    thresholds: { major: input.major, severe: input.severe },
    conditions: [],
  };
}

/** Moves a track by some amount, kept between 0 and its max. */
export function mark(pc: Pc, track: TrackName, delta: number): Pc {
  const current = pc[track];
  const marked = Math.min(current.max, Math.max(0, current.marked + delta));
  return { ...pc, [track]: { ...current, marked } };
}

/** Adds the condition, or removes it if the PC already has it. */
export function toggleCondition(pc: Pc, condition: string): Pc {
  const name = condition.trim();
  if (!name) return pc;
  const has = pc.conditions.some((c) => c.toLowerCase() === name.toLowerCase());
  return { ...pc, conditions: has ? pc.conditions.filter((c) => c.toLowerCase() !== name.toLowerCase()) : [...pc.conditions, name] };
}

/** Changes the sheet values; marked amounts are kept within the new maximums. */
export function editPc(pc: Pc, input: NewPc): Pc | { readonly error: string } {
  const edited = createPc(pc.id, input);
  if ('error' in edited) return edited;
  const keep = (t: Track, max: number): Track => ({ max, marked: Math.min(t.marked, max) });
  return { ...edited, hp: keep(pc.hp, input.hpMax), stress: keep(pc.stress, input.stressMax), hope: keep(pc.hope, input.hopeMax), conditions: pc.conditions };
}

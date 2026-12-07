import { battleBudget, type Budget, type BudgetOptions } from '../core/encounter';
import type { BattlePoints, Tier } from '../core/locked';
import { createNpc, makeFight, type FightInput, type Npc } from './npcs';

/**
 * A fight the GM puts together ahead of time (the Fights view): which NPCs take part, at what
 * tier, for how many PCs, and the choices that change the budget. The adversaries themselves
 * are Cast NPCs with a fight, so their numbers and tracks live on their cards.
 */
export interface Encounter extends BudgetOptions {
  readonly id: string;
  readonly name: string;
  readonly tier: Tier;
  /** How many PCs fight; empty means the whole party. */
  readonly partySize?: number;
  /** The NPCs in it, in the order they were added. */
  readonly npcIds: readonly string[];
}

export function createEncounter(id: string, name: string, tier: Tier): Encounter | { readonly error: string } {
  const trimmed = name.trim();
  if (!trimmed) return { error: 'Give the fight a name, like "Ambush at the ford".' };
  return { id, name: trimmed.slice(0, 80), tier, npcIds: [] };
}

/** Changes the fight's name, tier, party size or options; an empty name keeps the old one. */
export function editEncounter(encounter: Encounter, changes: Partial<Omit<Encounter, 'id' | 'npcIds'>>): Encounter {
  const name = changes.name?.trim().slice(0, 80) || encounter.name;
  const { partySize, ...rest } = { ...encounter, ...changes, name };
  const size = partySize !== undefined && Number.isInteger(partySize) && partySize >= 1 ? { partySize } : {};
  return { ...rest, ...size };
}

export function withAdversary(encounter: Encounter, npcId: string): Encounter {
  return encounter.npcIds.includes(npcId) ? encounter : { ...encounter, npcIds: [...encounter.npcIds, npcId] };
}

export function withoutAdversary(encounter: Encounter, npcId: string): Encounter {
  return { ...encounter, npcIds: encounter.npcIds.filter((id) => id !== npcId) };
}

/** The NPCs in the fight that are still in the Cast and still have a fight. */
export function adversariesOf(encounter: Encounter, npcs: readonly Npc[]): readonly Npc[] {
  return encounter.npcIds.flatMap((id) => npcs.find((n) => n.id === id && n.fight) ?? []);
}

/** How many PCs the fight is for: the GM's number, or the party's size (at least one). */
export function partySizeOf(encounter: Encounter, partyCount: number): number {
  return encounter.partySize ?? Math.max(1, partyCount);
}

/** The fight's budget against what its adversaries cost; undefined without the budget numbers. */
export function encounterBudget(encounter: Encounter, npcs: readonly Npc[], partyCount: number, bp: BattlePoints | undefined): Budget | undefined {
  if (!bp) return undefined;
  const adversaries = adversariesOf(encounter, npcs).map(({ fight }) => ({ type: fight!.type, ...(fight!.tier ? { tier: fight!.tier } : {}), ...(fight!.count ? { count: fight!.count } : {}) }));
  return battleBudget(partySizeOf(encounter, partyCount), encounter.tier, adversaries, encounter, bp);
}

/** The most adversaries of one kind added at once. */
export const MAX_COPIES = 20;

/**
 * New adversaries for a fight (they join the Cast too): several of a kind get a number each
 * ("Bandit 1", "Bandit 2"), so each has its own HP; Minions are one group of that size.
 */
export function newAdversaries(makeId: () => string, name: string, input: FightInput): readonly Npc[] | { readonly error: string } {
  const trimmed = name.trim();
  if (!trimmed) return { error: 'Give the adversary a name, like "Bandit".' };
  const minion = input.type === 'minion';
  if (!Number.isInteger(input.count) || input.count < 1 || input.count > MAX_COPIES) return { error: `How many: 1 to ${MAX_COPIES}.` };
  const names = minion || input.count === 1 ? [trimmed] : Array.from({ length: input.count }, (_, i) => `${trimmed} ${i + 1}`);
  const made: Npc[] = [];
  for (const each of names) {
    const npc = createNpc(makeId(), { name: each, look: 'stranger', attitude: 'hostile' });
    if ('error' in npc) return npc;
    const fighter = makeFight(npc, { ...input, count: minion ? input.count : 1 });
    if ('error' in fighter) return fighter;
    made.push(fighter);
  }
  return made;
}

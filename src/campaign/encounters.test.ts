import { describe, expect, it } from 'vitest';
import { dummyWithTypes } from '../core/test-fixtures';
import { adversariesOf, createEncounter, newAdversaries, editEncounter, encounterBudget, partySizeOf, withAdversary, withoutAdversary, type Encounter } from './encounters';
import { createNpc, makeFight, type Npc } from './npcs';

const npc = (id: string, fight?: Parameters<typeof makeFight>[1]) => {
  const base = createNpc(id, { name: id, look: 'human', attitude: 'hostile' }) as Npc;
  return fight ? (makeFight(base, fight) as Npc) : base;
};
const solo = npc('wyrm', { type: 'solo', hpMax: 9, stressMax: 3, count: 1 });
const thugs = npc('thugs', { type: 'minion', hpMax: 0, stressMax: 0, count: 5 });
const baker = npc('baker');
const ambush = createEncounter('e1', 'Ambush at the ford', 1) as Encounter;

describe('encounters', () => {
  it('given no name, when created, then the GM is asked for one', () => {
    expect(createEncounter('e1', '  ', 1)).toHaveProperty('error');
  });

  it('given an NPC added twice, when added, then it is in the fight once', () => {
    expect(withAdversary(withAdversary(ambush, 'wyrm'), 'wyrm').npcIds).toEqual(['wyrm']);
  });

  it('given an adversary, when removed, then the fight no longer lists it', () => {
    expect(withoutAdversary(withAdversary(ambush, 'wyrm'), 'wyrm').npcIds).toEqual([]);
  });

  it('given an NPC without a fight or no longer in the Cast, when listing adversaries, then it is left out', () => {
    const fight = ['wyrm', 'baker', 'gone'].reduce(withAdversary, ambush);
    expect(adversariesOf(fight, [solo, baker]).map((n) => n.id)).toEqual(['wyrm']);
  });

  it('given no party size of its own, when counted, then the whole party fights', () => {
    expect(partySizeOf(ambush, 3)).toBe(3);
  });

  it('given a party size that is not a whole number, when edited, then the party size is left out', () => {
    expect(editEncounter({ ...ambush, partySize: 4 }, { partySize: 0 }).partySize).toBeUndefined();
  });

  it('given an empty name, when edited, then the old name is kept', () => {
    expect(editEncounter(ambush, { name: ' ' }).name).toBe('Ambush at the ford');
  });

  it('given the budget numbers, when budgeted, then the minion group is costed for the party size', () => {
    const budget = encounterBudget(withAdversary(withAdversary(ambush, 'wyrm'), 'thugs'), [solo, thugs], 4, dummyWithTypes.battlePoints);
    expect(budget?.costs).toEqual([5, 2]);
  });

  it('given no budget numbers, when budgeted, then there is no budget', () => {
    expect(encounterBudget(ambush, [], 4, undefined)).toBeUndefined();
  });
});

describe('new adversaries', () => {
  const ids = () => {
    let n = 0;
    return () => `id${++n}`;
  };

  it('given three Standards, when added, then each gets a number and its own HP', () => {
    const made = newAdversaries(ids(), 'Bandit', { type: 'standard', hpMax: 4, stressMax: 1, count: 3 }) as Npc[];
    expect(made.map((n) => [n.name, n.fight?.hp.max])).toEqual([['Bandit 1', 4], ['Bandit 2', 4], ['Bandit 3', 4]]);
  });

  it('given five Minions, when added, then they are one group of five', () => {
    const made = newAdversaries(ids(), 'Rats', { type: 'minion', hpMax: Number.NaN, stressMax: 0, count: 5 }) as Npc[];
    expect(made.map((n) => [n.name, n.fight?.count])).toEqual([['Rats', 5]]);
  });

  it('given a new adversary, when added, then it starts hostile with a hooded look', () => {
    const [made] = newAdversaries(ids(), 'Bandit', { type: 'standard', hpMax: 4, stressMax: 1, count: 1 }) as Npc[];
    expect([made?.attitude, made?.look]).toEqual(['hostile', 'stranger']);
  });

  it('given no HP for a Standard, when added, then the fight asks for it', () => {
    expect(newAdversaries(ids(), 'Bandit', { type: 'standard', hpMax: Number.NaN, stressMax: 1, count: 1 })).toHaveProperty('error');
  });

  it('given more than the maximum, when added, then the GM is told the limit', () => {
    expect(newAdversaries(ids(), 'Bandit', { type: 'standard', hpMax: 4, stressMax: 1, count: 21 })).toEqual({ error: 'How many: 1 to 20.' });
  });
});

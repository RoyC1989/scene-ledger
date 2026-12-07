import { describe, expect, it } from 'vitest';
import { adversaryCost, battleBudget } from './encounter';
import { dummyWithTypes } from './test-fixtures';

// Dummy budget: 3 per PC + 1; solo 5, bruiser 4, standard 2, minion 1 per group; see test-fixtures.
const bp = dummyWithTypes.battlePoints!;

describe('adversaryCost', () => {
  it('given a Bruiser, when costed, then it costs the Bruiser price', () => {
    expect(adversaryCost({ type: 'bruiser' }, 4, bp)).toBe(4);
  });

  it('given minions the size of the party, when costed, then they cost one group', () => {
    expect(adversaryCost({ type: 'minion', count: 4 }, 4, bp)).toBe(1);
  });

  it('given one minion more than the party, when costed, then a second group is paid for', () => {
    expect(adversaryCost({ type: 'minion', count: 5 }, 4, bp)).toBe(2);
  });
});

describe('battleBudget', () => {
  it('given four PCs, when budgeted, then the base is per PC plus the base', () => {
    expect(battleBudget(4, 1, [{ type: 'solo' }], {}, bp).base).toBe(13);
  });

  it('given no Bruisers, Hordes, Leaders or Solos, when budgeted, then the budget grows', () => {
    expect(battleBudget(4, 1, [{ type: 'standard' }], {}, bp).adjustments).toEqual([{ key: 'noHeavy', points: 1 }]);
  });

  it('given enough Solos, when budgeted, then the many-Solos adjustment applies', () => {
    expect(battleBudget(4, 1, [{ type: 'solo' }, { type: 'solo' }], {}, bp).adjustments.map((a) => a.key)).toEqual(['manySolos']);
  });

  it('given an adversary from a lower tier, when budgeted, then the lower-tier adjustment applies once', () => {
    const budget = battleBudget(4, 2, [{ type: 'solo', tier: 1 }, { type: 'bruiser', tier: 1 }], {}, bp);
    expect(budget.adjustments).toEqual([{ key: 'lowerTier', points: 1 }]);
  });

  it('given the GM picks easier, harder and extra damage, when budgeted, then all three adjust it', () => {
    const budget = battleBudget(4, 1, [{ type: 'solo' }], { easier: true, harder: true, extraDamage: true }, bp);
    expect(budget.adjustments.map((a) => a.key)).toEqual(['easier', 'harder', 'extraDamage']);
  });

  it('given adversaries that cost less than the budget, when budgeted, then points are left', () => {
    expect(battleBudget(4, 1, [{ type: 'solo' }], {}, bp)).toMatchObject({ total: 13, spent: 5, left: 8, status: 'under' });
  });

  it('given adversaries that cost exactly the budget, when budgeted, then it is on budget', () => {
    expect(battleBudget(1, 1, [{ type: 'bruiser' }], {}, bp)).toMatchObject({ left: 0, status: 'on' });
  });

  it('given adversaries that cost more than the budget, when budgeted, then it is over', () => {
    expect(battleBudget(1, 1, [{ type: 'solo' }], {}, bp)).toMatchObject({ left: -1, status: 'over' });
  });
});

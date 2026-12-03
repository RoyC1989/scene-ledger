import { describe, expect, it } from 'vitest';
import { guidance } from '../guidance';
import { buildGuide } from './guide';
import type { GuideRequest } from './guide';
import { dummyLocked } from './test-fixtures';

const base: GuideRequest = { outcome: 'failureFear', context: 'combat', tier: 1, severity: 'typical' };

describe('consequence guide', () => {
  it('given a failure with Fear, when the guide opens, then it frames a hard move with a major cost and a Fear gained', () => {
    const guide = buildGuide(base, guidance);
    expect([guide.framing, guide.weight, guide.fearGained]).toEqual(['hard', 'major', true]);
  });

  it('given an outcome, context and severity, when the guide opens, then it shows the matching suggestions', () => {
    const guide = buildGuide({ ...base, context: 'traversal', severity: 'harsh' }, guidance);
    expect(guide.suggestions).toEqual(guidance.consequences.traversal.failureFear.harsh);
  });

  it('given a critical, when the guide opens, then it offers openings and no costs', () => {
    const guide = buildGuide({ ...base, outcome: 'critical' }, guidance);
    expect([guide.costs.length, guide.suggestions.length > 0, guide.suggestions.every((s) => s.costs.length === 0)]).toEqual([0, true, true]);
  });

  it('given a minor outcome, when the guide opens, then major-only costs are left out', () => {
    const costs = buildGuide({ ...base, outcome: 'failureHope' }, guidance).costs.map((c) => c.cost);
    expect(costs).not.toContain('separated');
  });

  it('given a major outcome, when the guide opens, then major-only costs are offered too', () => {
    const costs = buildGuide(base, guidance).costs.map((c) => c.cost);
    expect(costs).toContain('separated');
  });

  it('given a tier, when the guide opens, then it shows the Fear ideas for that tier', () => {
    expect(buildGuide({ ...base, tier: 3 }, guidance).fearSpend).toEqual(guidance.fearSpendByTier['3']);
  });
});

describe('damage in the guide', () => {
  it('given locked numbers missing, when damage fits, then the guide says the numbers are locked', () => {
    expect(buildGuide(base, guidance).damage.status).toBe('locked');
  });

  it('given a combat scene and the numbers, when damage fits, then the adversary dice for the severity are shown', () => {
    const damage = buildGuide({ ...base, severity: 'light' }, guidance, dummyLocked).damage;
    expect(damage).toMatchObject({ status: 'ready', source: 'adversary', dice: '1d4+1' });
  });

  it('given a non-combat scene and the numbers, when damage fits, then the environment dice are used', () => {
    const damage = buildGuide({ ...base, context: 'traversal', severity: 'harsh' }, guidance, dummyLocked).damage;
    expect(damage).toMatchObject({ status: 'ready', source: 'environment', dice: '2d4+1' });
  });

  it('given a social scene, when the guide opens, then there is no damage to roll', () => {
    expect(buildGuide({ ...base, context: 'social' }, guidance, dummyLocked).damage.status).toBe('none');
  });

  it('given a success with Hope, when the guide opens, then there is no damage to roll', () => {
    expect(buildGuide({ ...base, outcome: 'successHope' }, guidance, dummyLocked).damage.status).toBe('none');
  });

  it('given party thresholds, when damage fits, then each PC gets an expected HP cost', () => {
    const party = [{ name: 'Kira', thresholds: { major: 3, severe: 4 } }];
    const damage = buildGuide({ ...base, severity: 'light', party }, guidance, dummyLocked).damage;
    // 1d4+1 → 2 (1 HP), 3 (4 HP), 4 (9 HP), 5 (9 HP) with dummy numbers
    expect(damage.status === 'ready' && damage.perPc[0]?.expectedHp).toBeCloseTo((1 + 4 + 9 + 9) / 4);
  });

  it('given no party entered, when damage fits, then there are no per-PC costs', () => {
    const damage = buildGuide({ ...base, severity: 'light' }, guidance, dummyLocked).damage;
    expect(damage.status === 'ready' && damage.perPc).toEqual([]);
  });
});

/**
 * DUMMY numbers for tests. They are made up on purpose and are NOT the SRD
 * values: real numbers never go into git (see CLAUDE.md).
 */
import type { LockedData, TierBenchmarks } from './locked';

function tier(levels: [number, number], step: number): TierBenchmarks {
  return {
    levels,
    adversary: {
      attackModifier: step,
      damageDice: { low: `1d4+${step}`, high: `1d8+${step + 2}` },
      difficulty: 10 + step,
      thresholds: { major: 5 + step, severe: 9 + step },
    },
    environment: {
      damageDice: { low: `1d4`, high: `2d4+${step}` },
      difficulty: 9 + step,
    },
  };
}

export const dummyLocked: LockedData = {
  source: 'dummy test data',
  tiers: {
    '1': tier([1, 3], 1),
    '2': tier([4, 6], 2),
    '3': tier([7, 9], 3),
    '4': tier([10, 12], 4),
  },
  fear: {
    max: 7,
    budgetBySceneType: {
      incidental: [0, 2],
      minor: [1, 2],
      standard: [2, 5],
      major: [3, 6],
      climactic: [5, 7],
    },
  },
  dynamicCountdown: {
    progress: { critical: 5, successHope: 4, successFear: 0, failureHope: 0, failureFear: 1 },
    consequence: { critical: 0, successHope: 1, successFear: 2, failureHope: 3, failureFear: 6 },
  },
  damageToHp: { belowMajor: 1, major: 4, severe: 9 },
};

/** The dummy numbers plus made-up typical stat blocks for a few types (others are missing on purpose) and a made-up budget. */
export const dummyWithTypes: LockedData = {
  ...dummyLocked,
  adversaryTypes: {
    '1': {
      solo: { hp: 11, stress: 5, difficulty: 13, thresholds: { major: 8, severe: 14 }, attackModifier: 3, damage: '1d12+2' },
      minion: { hp: 1, stress: 1, difficulty: 9, attackModifier: -1, damage: '2' },
    },
    '2': { solo: { hp: 13, stress: 6, difficulty: 15, thresholds: { major: 12, severe: 22 }, attackModifier: 4, damage: '2d10+3' } },
    '3': {},
    '4': {},
  },
  battlePoints: {
    perPc: 3,
    base: 1,
    costs: { minion: 1, social: 1, support: 1, horde: 2, ranged: 2, skulk: 2, standard: 2, leader: 3, bruiser: 4, solo: 5 },
    adjust: { easier: -1, harder: 2, manySolos: -2, manySolosFrom: 2, extraDamage: -2, extraDamageDice: '1d4', extraDamageFlat: 2, lowerTier: 1, noHeavy: 1 },
  },
};

import type { Dice } from './dice';
import { distributionOf, middleDice, parseDice } from './dice';
import type { DamageToHp, DiceRange, Thresholds, TierBenchmarks } from './locked';

/** Where in the tier's damage range a hit lands. */
export const SEVERITIES = ['light', 'typical', 'harsh'] as const;
export type Severity = (typeof SEVERITIES)[number];

/** The scene-level setting: how hard this scene hits by default. */
export const CONSEQUENCE_LEVELS = ['low', 'typical', 'high'] as const;
export type ConsequenceLevel = (typeof CONSEQUENCE_LEVELS)[number];

/** Who deals the damage: an adversary (combat) or the environment. */
export type DamageSource = 'adversary' | 'environment';

const STARTING_SEVERITY: Readonly<Record<ConsequenceLevel, Severity>> = {
  low: 'light',
  typical: 'typical',
  high: 'harsh',
};

export function startingSeverity(level: ConsequenceLevel): Severity {
  return STARTING_SEVERITY[level];
}

/** The damage cycle: light → typical → harsh → light. */
export function nextSeverity(severity: Severity): Severity {
  const index = SEVERITIES.indexOf(severity);
  return SEVERITIES[(index + 1) % SEVERITIES.length] as Severity;
}

export function damageRangeFor(benchmarks: TierBenchmarks, source: DamageSource): DiceRange {
  return benchmarks[source].damageDice;
}

/** Light is the low end of the range, harsh the high end, typical in between. */
export function damageDiceFor(range: DiceRange, severity: Severity): Dice {
  const low = parseDice(range.low);
  const high = parseDice(range.high);
  if (severity === 'light') return low;
  if (severity === 'harsh') return high;
  return middleDice(low, high);
}

/** Hit Points marked for one damage total against a set of thresholds. */
export function hpMarkedFor(damage: number, thresholds: Thresholds, table: DamageToHp): number {
  if (damage <= 0) return 0;
  if (damage >= thresholds.severe) return table.severe;
  if (damage >= thresholds.major) return table.major;
  return table.belowMajor;
}

/** The average Hit Points a roll of these dice marks against these thresholds. */
export function expectedHpMarked(dice: Dice, thresholds: Thresholds, table: DamageToHp): number {
  return distributionOf(dice).reduce(
    (sum, [total, chance]) => sum + chance * hpMarkedFor(total, thresholds, table),
    0,
  );
}

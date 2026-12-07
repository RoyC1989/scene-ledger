/**
 * Types for the locked numbers (see data/benchmarks.schema.md).
 * The values come from the SRD and are never in git: they arrive encrypted at
 * deploy time. Everything in src/core takes them as a parameter and works,
 * with less detail, when they are missing.
 */
import type { Outcome } from './outcomes';

export const TIERS = [1, 2, 3, 4] as const;
export type Tier = (typeof TIERS)[number];

export const SCENE_TYPES = ['incidental', 'minor', 'standard', 'major', 'climactic'] as const;
export type SceneType = (typeof SCENE_TYPES)[number];

/** A dice range from the benchmarks, e.g. low "1d4+1", high "1d8+3". */
export interface DiceRange {
  readonly low: string;
  readonly high: string;
}

export interface Thresholds {
  readonly major: number;
  readonly severe: number;
}

export interface TierBenchmarks {
  readonly levels: readonly [number, number];
  readonly adversary: {
    readonly attackModifier: number;
    readonly damageDice: DiceRange;
    readonly difficulty: number;
    readonly thresholds: Thresholds;
  };
  readonly environment: {
    readonly damageDice: DiceRange;
    readonly difficulty: number;
  };
}

/** Ticks per outcome for one kind of dynamic countdown. */
export type OutcomeTicks = Readonly<Record<Outcome, number>>;

export interface DynamicCountdownChart {
  readonly progress: OutcomeTicks;
  readonly consequence: OutcomeTicks;
}

/** Hit Points marked for damage below Major, at Major and at Severe. */
export interface DamageToHp {
  readonly belowMajor: number;
  readonly major: number;
  readonly severe: number;
}

/**
 * A typical adversary of one type at one tier, worked out from the SRD's own stat blocks
 * (the middle value of each). Minions have no thresholds; their damage may be a flat number.
 */
export interface TypeBenchmarks {
  readonly hp: number;
  readonly stress: number;
  readonly difficulty: number;
  readonly thresholds?: Thresholds;
  readonly attackModifier: number;
  /** Dice like "1d10+3", or a flat number like "4". */
  readonly damage: string;
}

/**
 * The encounter budget: points per PC plus a base, adjustments for how the fight is built,
 * and what each adversary type costs (minions per group as big as the party).
 * Adjustments are signed: negative ones lower the budget.
 */
export interface BattlePoints {
  readonly perPc: number;
  readonly base: number;
  readonly costs: Readonly<Record<string, number>>;
  readonly adjust: {
    readonly easier: number;
    readonly harder: number;
    readonly manySolos: number;
    /** From how many Solos the manySolos adjustment applies. */
    readonly manySolosFrom: number;
    readonly extraDamage: number;
    /** The extra damage that adjustment stands for: dice, or a flat bonus instead. */
    readonly extraDamageDice: string;
    readonly extraDamageFlat: number;
    readonly lowerTier: number;
    readonly noHeavy: number;
  };
}

export interface LockedData {
  readonly source: string;
  readonly tiers: Readonly<Record<`${Tier}`, TierBenchmarks>>;
  readonly fear: {
    readonly max: number;
    readonly budgetBySceneType: Readonly<Record<SceneType, readonly [number, number]>>;
  };
  readonly dynamicCountdown: DynamicCountdownChart;
  readonly damageToHp: DamageToHp;
  /** Typical stat blocks per tier and adversary type; optional, the fight numbers secret adds it. */
  readonly adversaryTypes?: Readonly<Record<`${Tier}`, Readonly<Record<string, TypeBenchmarks>>>>;
  /** The encounter budget; optional, the fight numbers secret adds it. */
  readonly battlePoints?: BattlePoints;
}

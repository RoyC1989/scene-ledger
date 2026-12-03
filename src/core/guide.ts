import type { Severity } from './damage';
import { damageDiceFor, damageRangeFor, expectedHpMarked } from './damage';
import { formatDice, meanOf } from './dice';
import type { LockedData, Thresholds, Tier } from './locked';
import type { ConsequenceWeight, MoveFraming, Outcome } from './outcomes';
import { outcomeInfo } from './outcomes';
import type { Context } from './scene';
import { benchmarksFor } from './tiers';

/** The kinds of cost a GM move can carry. */
export const COSTS = [
  'damage',
  'stress',
  'hope',
  'condition',
  'countdown',
  'newThreat',
  'raisedStakes',
  'separated',
  'lostOpportunity',
] as const;
export type Cost = (typeof COSTS)[number];

/** The outcomes that call for a cost. */
export type ConsequenceOutcome = 'successFear' | 'failureHope' | 'failureFear';
/** The outcomes that call for an opening instead. */
export type OpportunityOutcome = 'critical' | 'successHope';

export interface Suggestion {
  readonly text: string;
  readonly costs: readonly Cost[];
}

export interface CostInfo {
  readonly label: string;
  readonly explain: string;
  /** "major" costs only fit failures with Fear. */
  readonly fits: 'both' | 'major';
}

/** Our own guidance text (data/guidance/*.json). */
export interface Guidance {
  readonly consequences: Readonly<Record<Context, Readonly<Record<ConsequenceOutcome, Readonly<Record<Severity, readonly Suggestion[]>>>>>>;
  readonly opportunities: Readonly<Record<Context, Readonly<Record<OpportunityOutcome, readonly string[]>>>>;
  readonly outcomes: Readonly<Record<Outcome, { readonly headline: string; readonly framing: string }>>;
  readonly costs: Readonly<Record<Cost, CostInfo>>;
  readonly fearSpendByTier: Readonly<Record<`${Tier}`, readonly string[]>>;
}

/** A PC's thresholds, from the party tokens, so damage can show their HP cost. */
export interface PartyMember {
  readonly name: string;
  readonly thresholds: Thresholds;
}

export interface GuideRequest {
  readonly outcome: Outcome;
  readonly context: Context;
  readonly tier: Tier;
  readonly severity: Severity;
  readonly party?: readonly PartyMember[];
}

export type DamageGuide =
  /** Nothing to roll: no cost is called for, or the scene isn't physical (social). */
  | { readonly status: 'none' }
  /** Damage fits, but the numbers are locked. */
  | { readonly status: 'locked' }
  | {
      readonly status: 'ready';
      readonly source: 'adversary' | 'environment';
      readonly dice: string;
      readonly average: number;
      /** Average HP marked per PC; empty when the numbers or thresholds are missing. */
      readonly perPc: readonly { readonly name: string; readonly expectedHp: number }[];
    };

export interface ConsequenceGuide {
  readonly outcome: Outcome;
  readonly headline: string;
  readonly framing: MoveFraming;
  readonly framingText: string;
  readonly weight: ConsequenceWeight;
  readonly fearGained: boolean;
  readonly severity: Severity;
  readonly damage: DamageGuide;
  /** The general cost options that fit this outcome. */
  readonly costs: readonly ({ readonly cost: Cost } & CostInfo)[];
  /** Ready-made consequences, or openings on a critical or a success with Hope. */
  readonly suggestions: readonly Suggestion[];
  /** What spending a Fear could look like at this tier. */
  readonly fearSpend: readonly string[];
}

function isOpportunity(outcome: Outcome): outcome is OpportunityOutcome {
  return outcome === 'critical' || outcome === 'successHope';
}

function damageGuide(request: GuideRequest, weight: ConsequenceWeight, locked?: LockedData): DamageGuide {
  if (weight === 'none' || request.context === 'social') return { status: 'none' };
  const benchmarks = benchmarksFor(request.tier, locked);
  if (!benchmarks || !locked) return { status: 'locked' };
  const source = request.context === 'combat' ? 'adversary' : 'environment';
  const dice = damageDiceFor(damageRangeFor(benchmarks, source), request.severity);
  return {
    status: 'ready',
    source,
    dice: formatDice(dice),
    average: meanOf(dice),
    perPc: (request.party ?? []).map(({ name, thresholds }) => ({
      name,
      expectedHp: expectedHpMarked(dice, thresholds, locked.damageToHp),
    })),
  };
}

/** Everything the consequence guide shows for one logged roll. */
export function buildGuide(request: GuideRequest, guidance: Guidance, locked?: LockedData): ConsequenceGuide {
  const { outcome, context, tier, severity } = request;
  const info = outcomeInfo(outcome);
  const suggestions: readonly Suggestion[] = isOpportunity(outcome)
    ? guidance.opportunities[context][outcome].map((text) => ({ text, costs: [] }))
    : guidance.consequences[context][outcome][severity];
  const costs =
    info.weight === 'none'
      ? []
      : COSTS.filter((cost) => info.weight === 'major' || guidance.costs[cost].fits === 'both').map((cost) => ({
          cost,
          ...guidance.costs[cost],
        }));
  return {
    outcome,
    headline: guidance.outcomes[outcome].headline,
    framing: info.framing,
    framingText: guidance.outcomes[outcome].framing,
    weight: info.weight,
    fearGained: info.withFear,
    severity,
    damage: damageGuide(request, info.weight, locked),
    costs,
    suggestions,
    fearSpend: guidance.fearSpendByTier[`${tier}`],
  };
}

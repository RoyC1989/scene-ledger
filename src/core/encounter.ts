import type { BattlePoints, Tier } from './locked';

/** One adversary as the budget sees it: its type, its tier if it has one, and a minion group's size. */
export interface BudgetAdversary {
  readonly type: string;
  readonly tier?: Tier;
  readonly count?: number;
}

/** The GM's choices for the fight that change the budget. */
export interface BudgetOptions {
  readonly easier?: boolean;
  readonly harder?: boolean;
  readonly extraDamage?: boolean;
}

export const ADJUSTMENTS = ['easier', 'harder', 'manySolos', 'extraDamage', 'lowerTier', 'noHeavy'] as const;
export type Adjustment = (typeof ADJUSTMENTS)[number];

/** The types that make a fight heavy; without any of them the budget is a little bigger. */
const HEAVY = new Set(['bruiser', 'horde', 'leader', 'solo']);

export interface Budget {
  /** Points from the party size alone. */
  readonly base: number;
  /** The adjustments that apply, with their (signed) points. */
  readonly adjustments: readonly { readonly key: Adjustment; readonly points: number }[];
  readonly total: number;
  /** What each adversary costs, in the order given. */
  readonly costs: readonly number[];
  readonly spent: number;
  readonly left: number;
  readonly status: 'under' | 'on' | 'over';
}

/** What one adversary costs. A minion group pays per group as big as the party (rounded up). */
export function adversaryCost(adversary: BudgetAdversary, partySize: number, bp: BattlePoints): number {
  const cost = bp.costs[adversary.type] ?? 0;
  if (adversary.type !== 'minion') return cost;
  return Math.ceil(Math.max(1, adversary.count ?? 1) / Math.max(1, partySize)) * cost;
}

/** The encounter budget for a fight at `tier`, against what its adversaries cost. */
export function battleBudget(partySize: number, tier: Tier, adversaries: readonly BudgetAdversary[], options: BudgetOptions, bp: BattlePoints): Budget {
  const size = Math.max(1, partySize);
  const base = bp.perPc * size + bp.base;
  const solos = adversaries.filter((a) => a.type === 'solo').length;
  const applies: Record<Adjustment, boolean> = {
    easier: !!options.easier,
    harder: !!options.harder,
    manySolos: solos >= bp.adjust.manySolosFrom,
    extraDamage: !!options.extraDamage,
    lowerTier: adversaries.some((a) => a.tier !== undefined && a.tier < tier),
    noHeavy: !adversaries.some((a) => HEAVY.has(a.type)),
  };
  const adjustments = ADJUSTMENTS.filter((key) => applies[key]).map((key) => ({ key, points: bp.adjust[key] }));
  const total = base + adjustments.reduce((sum, a) => sum + a.points, 0);
  const costs = adversaries.map((a) => adversaryCost(a, size, bp));
  const spent = costs.reduce((sum, c) => sum + c, 0);
  const left = total - spent;
  return { base, adjustments, total, costs, spent, left, status: left > 0 ? 'under' : left === 0 ? 'on' : 'over' };
}

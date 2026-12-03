import type { LockedData, SceneType } from './locked';

/** The GM's Fear pool. `max` is the cap from the locked numbers, if unlocked. */
export interface FearPool {
  readonly value: number;
  readonly max?: number;
}

function clamp(value: number, max?: number): number {
  const floored = Math.max(0, Math.round(value));
  return max === undefined ? floored : Math.min(floored, max);
}

export function gainFear(pool: FearPool, amount = 1): FearPool {
  return { ...pool, value: clamp(pool.value + amount, pool.max) };
}

/** Spending never takes the pool below zero. Check `canSpendFear` first to refuse instead. */
export function spendFear(pool: FearPool, amount = 1): FearPool {
  return { ...pool, value: clamp(pool.value - amount, pool.max) };
}

export function canSpendFear(pool: FearPool, amount = 1): boolean {
  return pool.value >= amount;
}

export function setFear(pool: FearPool, value: number): FearPool {
  return { ...pool, value: clamp(value, pool.max) };
}

/** The suggested Fear to spend in a scene of this type, or undefined while locked. */
export function fearBudgetFor(sceneType: SceneType, locked?: LockedData): readonly [number, number] | undefined {
  return locked?.fear.budgetBySceneType[sceneType];
}

export type BudgetStatus = 'under' | 'within' | 'over';

export function budgetStatus(spent: number, [min, max]: readonly [number, number]): BudgetStatus {
  if (spent < min) return 'under';
  if (spent > max) return 'over';
  return 'within';
}

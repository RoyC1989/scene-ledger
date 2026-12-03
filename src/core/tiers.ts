import type { LockedData, Tier, TierBenchmarks } from './locked';
import { TIERS } from './locked';

export function isTier(value: number): value is Tier {
  return (TIERS as readonly number[]).includes(value);
}

/** The benchmarks for a tier, or undefined while the numbers are locked. */
export function benchmarksFor(tier: Tier, locked?: LockedData): TierBenchmarks | undefined {
  return locked?.tiers[`${tier}`];
}

/** The tier for a character level, using the level bands in the locked data. */
export function tierForLevel(level: number, locked: LockedData): Tier | undefined {
  return TIERS.find((tier) => {
    const [from, to] = locked.tiers[`${tier}`].levels;
    return level >= from && level <= to;
  });
}

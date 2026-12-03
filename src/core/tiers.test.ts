import { describe, expect, it } from 'vitest';
import { benchmarksFor, isTier, tierForLevel } from './tiers';
import { dummyLocked } from './test-fixtures';

describe('tiers', () => {
  it('given numbers 1 to 4, when checked, then they are tiers', () => {
    expect([1, 2, 3, 4].every(isTier)).toBe(true);
  });

  it('given 0 or 5, when checked, then they are not tiers', () => {
    expect(isTier(0)).toBe(false);
    expect(isTier(5)).toBe(false);
  });

  it('given locked numbers, when asking for a tier, then its benchmarks come back', () => {
    expect(benchmarksFor(2, dummyLocked)?.adversary.difficulty).toBe(12);
  });

  it('given no locked numbers, when asking for a tier, then there are no benchmarks', () => {
    expect(benchmarksFor(2)).toBeUndefined();
  });

  it('given a level inside a band, when finding its tier, then the band decides', () => {
    expect(tierForLevel(5, dummyLocked)).toBe(2);
  });

  it('given a level outside every band, when finding its tier, then there is none', () => {
    expect(tierForLevel(13, dummyLocked)).toBeUndefined();
  });
});

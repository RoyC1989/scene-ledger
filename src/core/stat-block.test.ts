import { describe, expect, it } from 'vitest';
import { expectedHpFrom, formatModifier, parseDamage, suggestStatBlock } from './stat-block';
import { dummyLocked, dummyWithTypes } from './test-fixtures';

describe('suggestStatBlock', () => {
  it('given a typical stat block for the type and tier, when suggested, then it is used as is', () => {
    expect(suggestStatBlock('solo', 2, dummyWithTypes)).toEqual({ ...dummyWithTypes.adversaryTypes!['2'].solo, fromType: true });
  });

  it('given no typical stat block for the type, when suggested, then the tier numbers fill in without HP or Stress', () => {
    const block = suggestStatBlock('bruiser', 1, dummyWithTypes);
    expect(block).toEqual({ difficulty: 11, thresholds: { major: 6, severe: 10 }, attackModifier: 1, damage: block.damage, fromType: false });
  });

  it('given only the tier numbers, when suggested, then the damage is the typical dice between low and high', () => {
    expect(suggestStatBlock('standard', 1, dummyLocked).damage).toBe('1d6+2');
  });

  it('given a minion without a typical stat block, when suggested, then it gets no thresholds', () => {
    expect(suggestStatBlock('minion', 3, dummyLocked).thresholds).toBeUndefined();
  });
});

describe('parseDamage', () => {
  it('given dice, when parsed, then they are dice', () => {
    expect(parseDamage('1d10+3')).toEqual({ count: 1, sides: 10, modifier: 3 });
  });

  it('given a flat number, when parsed, then it is that number', () => {
    expect(parseDamage(' 4 ')).toBe(4);
  });

  it('given text that is neither, when parsed, then it is undefined', () => {
    expect(parseDamage('a lot')).toBeUndefined();
  });
});

describe('expectedHpFrom', () => {
  const thresholds = { major: 5, severe: 9 };
  const table = { belowMajor: 1, major: 2, severe: 3 };

  it('given flat damage at the Major threshold, when worked out, then it marks the Major HP', () => {
    expect(expectedHpFrom('5', thresholds, table)).toBe(2);
  });

  it('given dice that always land below Major, when worked out, then it marks the lowest HP', () => {
    expect(expectedHpFrom('1d4', thresholds, table)).toBe(1);
  });

  it('given damage that cannot be read, when worked out, then there is no answer', () => {
    expect(expectedHpFrom('lots', thresholds, table)).toBeUndefined();
  });
});

describe('formatModifier', () => {
  it('given a bonus and a penalty, when written, then they read like a stat block', () => {
    expect([formatModifier(3), formatModifier(-1), formatModifier(0)]).toEqual(['+3', '−1', '+0']);
  });
});

import { describe, expect, it } from 'vitest';
import { distributionOf, formatDice, maxOf, meanOf, middleDice, minOf, parseDice, rollDice } from './dice';

describe('parseDice', () => {
  it('given "2d6+4", when parsed, then count, sides and modifier are read', () => {
    expect(parseDice('2d6+4')).toEqual({ count: 2, sides: 6, modifier: 4 });
  });

  it('given a negative modifier and spaces, when parsed, then the modifier is negative', () => {
    expect(parseDice(' 1d8 - 2 ')).toEqual({ count: 1, sides: 8, modifier: -2 });
  });

  it('given no modifier, when parsed, then the modifier is 0', () => {
    expect(parseDice('3d4').modifier).toBe(0);
  });

  it('given text that is not dice, when parsed, then it throws', () => {
    expect(() => parseDice('lots')).toThrow();
  });

  it('given zero dice, when parsed, then it throws', () => {
    expect(() => parseDice('0d6')).toThrow();
  });
});

describe('formatDice', () => {
  it('given dice, when formatted and parsed again, then they are unchanged', () => {
    for (const text of ['2d6+4', '1d8-2', '3d4']) expect(formatDice(parseDice(text))).toBe(text);
  });
});

describe('dice statistics', () => {
  it('given 2d6+4, when summarised, then min, mean and max are 6, 11 and 16', () => {
    const dice = parseDice('2d6+4');
    expect([minOf(dice), meanOf(dice), maxOf(dice)]).toEqual([6, 11, 16]);
  });

  it('given 2d6, when the distribution is built, then 7 is the most likely total at 6 in 36', () => {
    const distribution = new Map(distributionOf(parseDice('2d6')));
    expect(distribution.get(7)).toBeCloseTo(6 / 36);
  });

  it('given any dice, when the distribution is built, then the chances add up to 1', () => {
    const total = distributionOf(parseDice('3d8+2')).reduce((sum, [, chance]) => sum + chance, 0);
    expect(total).toBeCloseTo(1);
  });
});

describe('middleDice', () => {
  it('given the same count, when finding the middle, then the die size lands in between', () => {
    expect(formatDice(middleDice(parseDice('1d4+2'), parseDice('1d8+4')))).toBe('1d6+3');
  });

  it('given different counts, when finding the middle, then the count is averaged too', () => {
    expect(formatDice(middleDice(parseDice('2d4'), parseDice('4d10+2')))).toBe('3d8+1');
  });
});

describe('rollDice', () => {
  it('given the lowest random value, when rolled, then the result is the minimum', () => {
    expect(rollDice(parseDice('2d6+4'), () => 0)).toBe(6);
  });

  it('given the highest random value, when rolled, then the result is the maximum', () => {
    expect(rollDice(parseDice('2d6+4'), () => 0.999)).toBe(16);
  });
});

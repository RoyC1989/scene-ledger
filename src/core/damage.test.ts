import { describe, expect, it } from 'vitest';
import { formatDice, parseDice } from './dice';
import {
  damageDiceFor,
  damageRangeFor,
  expectedHpMarked,
  hpMarkedFor,
  nextSeverity,
  startingSeverity,
} from './damage';
import { dummyLocked } from './test-fixtures';

const range = { low: '1d4+2', high: '1d8+4' };
const thresholds = { major: 3, severe: 4 };
const table = dummyLocked.damageToHp; // dummy: 1 / 4 / 9

describe('damage cycle', () => {
  it('given each severity, when cycled, then it goes light → typical → harsh → light', () => {
    expect([nextSeverity('light'), nextSeverity('typical'), nextSeverity('harsh')]).toEqual(['typical', 'harsh', 'light']);
  });

  it('given a scene consequence level, when the guide opens, then it starts at the matching severity', () => {
    expect([startingSeverity('low'), startingSeverity('typical'), startingSeverity('high')]).toEqual(['light', 'typical', 'harsh']);
  });
});

describe('damageDiceFor', () => {
  it('given light, when picking dice, then it is the low end of the range', () => {
    expect(formatDice(damageDiceFor(range, 'light'))).toBe('1d4+2');
  });

  it('given harsh, when picking dice, then it is the high end of the range', () => {
    expect(formatDice(damageDiceFor(range, 'harsh'))).toBe('1d8+4');
  });

  it('given typical, when picking dice, then it is in the middle of the range', () => {
    expect(formatDice(damageDiceFor(range, 'typical'))).toBe('1d6+3');
  });

  it('given an environment, when picking the range, then the environment dice are used', () => {
    expect(damageRangeFor(dummyLocked.tiers['1'], 'environment')).toEqual({ low: '1d4', high: '2d4+1' });
  });
});

describe('hpMarkedFor', () => {
  it('given damage below Major, when marking HP, then the below-Major amount is marked', () => {
    expect(hpMarkedFor(2, thresholds, table)).toBe(1);
  });

  it('given damage exactly at Major, when marking HP, then the Major amount is marked', () => {
    expect(hpMarkedFor(3, thresholds, table)).toBe(4);
  });

  it('given damage at or above Severe, when marking HP, then the Severe amount is marked', () => {
    expect(hpMarkedFor(10, thresholds, table)).toBe(9);
  });

  it('given no damage, when marking HP, then nothing is marked', () => {
    expect(hpMarkedFor(0, thresholds, table)).toBe(0);
  });
});

describe('expectedHpMarked', () => {
  it('given 1d4 against thresholds 3 and 4, when averaged, then it weighs every face equally', () => {
    // faces 1, 2 → 1 HP; 3 → 4 HP; 4 → 9 HP
    expect(expectedHpMarked(parseDice('1d4'), thresholds, table)).toBeCloseTo((1 + 1 + 4 + 9) / 4);
  });

  it('given dice that always reach Severe, when averaged, then it is the Severe amount', () => {
    expect(expectedHpMarked(parseDice('1d4+10'), thresholds, table)).toBe(9);
  });
});

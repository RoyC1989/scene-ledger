import { describe, expect, it } from 'vitest';
import { budgetStatus, canSpendFear, fearBudgetFor, gainFear, setFear, spendFear } from './fear';
import { dummyLocked } from './test-fixtures';

describe('Fear pool', () => {
  it('given some Fear, when the GM gains one, then it goes up by one', () => {
    expect(gainFear({ value: 2 }).value).toBe(3);
  });

  it('given a full pool, when the GM gains more, then it stays at the cap', () => {
    expect(gainFear({ value: 7, max: 7 }, 2).value).toBe(7);
  });

  it('given no cap (numbers locked), when the GM gains Fear, then it keeps counting', () => {
    expect(gainFear({ value: 20 }).value).toBe(21);
  });

  it('given some Fear, when the GM spends one, then it goes down by one', () => {
    expect(spendFear({ value: 2 }).value).toBe(1);
  });

  it('given an empty pool, when the GM spends, then it stays at 0', () => {
    expect(spendFear({ value: 0 }).value).toBe(0);
  });

  it('given less Fear than the cost, when checking, then it cannot be spent', () => {
    expect(canSpendFear({ value: 1 }, 2)).toBe(false);
  });

  it('given a value above the cap, when set by hand, then it is clamped to the cap', () => {
    expect(setFear({ value: 0, max: 7 }, 9).value).toBe(7);
  });
});

describe('Fear budget', () => {
  it('given locked numbers, when asking for a scene type, then its range comes back', () => {
    expect(fearBudgetFor('standard', dummyLocked)).toEqual([2, 5]);
  });

  it('given no locked numbers, when asking, then there is no budget', () => {
    expect(fearBudgetFor('standard')).toBeUndefined();
  });

  it('given spending below the range, when checked, then it is under budget', () => {
    expect(budgetStatus(1, [2, 5])).toBe('under');
  });

  it('given spending inside the range, when checked, then it is within budget', () => {
    expect(budgetStatus(5, [2, 5])).toBe('within');
  });

  it('given spending above the range, when checked, then it is over budget', () => {
    expect(budgetStatus(6, [2, 5])).toBe('over');
  });
});

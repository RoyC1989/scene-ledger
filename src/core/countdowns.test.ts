import { describe, expect, it } from 'vitest';
import type { Countdown, NewCountdown } from './countdowns';
import { advance, advanceAll, createCountdown, createLinkedPair, goesOffNext, isDone, stepsFor, windBack } from './countdowns';
import { dummyLocked } from './test-fixtures';

const chart = dummyLocked.dynamicCountdown;

function make(overrides: Partial<NewCountdown> = {}): Countdown {
  return createCountdown({ id: 'c1', name: 'Guards arrive', kind: 'standard', start: 3, ...overrides });
}

describe('createCountdown', () => {
  it('given a start value, when created, then it begins at that value and has not triggered', () => {
    expect(make()).toMatchObject({ value: 3, start: 3, triggers: 0, loop: 'none' });
  });

  it('given a start below 1, when created, then it throws', () => {
    expect(() => make({ start: 0 })).toThrow();
  });

  it('given a link id, when a pair is created, then both share it as progress and consequence', () => {
    const [progress, consequence] = createLinkedPair('race', { id: 'p', name: 'Escape', start: 4 }, { id: 'q', name: 'Collapse', start: 3 });
    expect([progress.kind, consequence.kind, progress.linkId, consequence.linkId]).toEqual(['progress', 'consequence', 'race', 'race']);
  });
});

describe('stepsFor', () => {
  it('given a standard countdown, when any action roll is made, then it moves 1', () => {
    expect(stepsFor(make(), { type: 'roll', outcome: 'critical' })).toBe(1);
  });

  it('given a standard countdown, when the party rests, then it does not move', () => {
    expect(stepsFor(make(), { type: 'rest' })).toBe(0);
  });

  it('given a long-term countdown, when the party rests, then it moves 1', () => {
    expect(stepsFor(make({ kind: 'longTerm' }), { type: 'rest' })).toBe(1);
  });

  it('given a long-term countdown, when an action roll is made, then it does not move', () => {
    expect(stepsFor(make({ kind: 'longTerm' }), { type: 'roll', outcome: 'failureFear' })).toBe(0);
  });

  it('given a consequence countdown and the chart, when a roll is made, then the chart sets the steps', () => {
    expect(stepsFor(make({ kind: 'consequence' }), { type: 'roll', outcome: 'failureHope' }, chart)).toBe(3);
  });

  it('given a progress countdown and the chart, when a roll is made, then the progress column is used', () => {
    expect(stepsFor(make({ kind: 'progress' }), { type: 'roll', outcome: 'successHope' }, chart)).toBe(4);
  });

  it('given a dynamic countdown without the chart (locked), when a roll is made, then it does not move by itself', () => {
    expect(stepsFor(make({ kind: 'consequence' }), { type: 'roll', outcome: 'failureFear' })).toBe(0);
  });
});

describe('advance', () => {
  it('given a countdown at 3, when advanced 1, then it shows 2', () => {
    expect(advance(make(), 1).value).toBe(2);
  });

  it('given a countdown at 1, when advanced, then it reaches 0, triggers and is done', () => {
    const done = advance(make({ start: 1 }), 1);
    expect([done.value, done.triggers, isDone(done)]).toEqual([0, 1, true]);
  });

  it('given a finished countdown, when advanced again, then nothing changes', () => {
    const done = advance(make({ start: 1 }), 1);
    expect(advance(done, 2)).toEqual(done);
  });

  it('given a loop countdown, when it reaches 0, then it restarts from its start value', () => {
    expect(advance(make({ start: 2, loop: 'loop' }), 2)).toMatchObject({ value: 2, start: 2, triggers: 1 });
  });

  it('given an increasing countdown, when it loops, then it restarts one higher', () => {
    expect(advance(make({ start: 2, loop: 'increasing' }), 2)).toMatchObject({ value: 3, start: 3 });
  });

  it('given a decreasing countdown, when it loops, then it restarts one lower', () => {
    expect(advance(make({ start: 3, loop: 'decreasing' }), 3)).toMatchObject({ value: 2, start: 2 });
  });

  it('given a decreasing countdown at start 1, when it loops, then it never restarts below 1', () => {
    expect(advance(make({ start: 1, loop: 'decreasing' }), 1)).toMatchObject({ value: 1, start: 1 });
  });

  it('given a loop countdown, when advanced past 0, then leftover steps carry into the new round', () => {
    expect(advance(make({ start: 2, loop: 'loop' }), 3)).toMatchObject({ value: 1, triggers: 1 });
  });
});

describe('windBack', () => {
  it('given a ticked countdown, when wound back, then it goes up by 1', () => {
    expect(windBack(advance(make(), 2)).value).toBe(2);
  });

  it('given a countdown at its start, when wound back, then it stays at the start', () => {
    expect(windBack(make()).value).toBe(3);
  });

  it('given a finished countdown, when wound back, then it is open again and the trigger is taken back', () => {
    const reopened = windBack(advance(make({ start: 1 }), 1));
    expect([reopened.value, reopened.triggers, isDone(reopened)]).toEqual([1, 0, false]);
  });
});

describe('advanceAll', () => {
  it('given several countdowns, when a roll is made, then each moves by its own kind', () => {
    const countdowns = [make({ id: 'std' }), make({ id: 'long', kind: 'longTerm' })];
    const { countdowns: next } = advanceAll(countdowns, { type: 'roll', outcome: 'successHope' }, chart);
    expect(next.map((c) => c.value)).toEqual([2, 3]);
  });

  it('given a countdown that reaches 0, when advanced, then its id is reported as triggered', () => {
    const { triggered } = advanceAll([make({ id: 'near', start: 1 }), make({ id: 'far' })], { type: 'roll', outcome: 'critical' });
    expect(triggered).toEqual(['near']);
  });

  it('given a linked pair, when one roll is made, then both move on the same outcome', () => {
    const pair = createLinkedPair('race', { id: 'p', name: 'Escape', start: 6 }, { id: 'q', name: 'Collapse', start: 6 });
    const { countdowns } = advanceAll(pair, { type: 'roll', outcome: 'successFear' }, chart);
    expect(countdowns.map((c) => c.value)).toEqual([6, 4]); // dummy chart: progress 0, consequence 2
  });
});

describe('goesOffNext', () => {
  it('given a standard countdown at 1, when checked, then it goes off on the next roll', () => {
    expect(goesOffNext(make({ start: 1 }))).toBe('roll');
  });

  it('given a standard countdown at 2, when checked, then it is not about to go off', () => {
    expect(goesOffNext(make({ start: 2 }))).toBeUndefined();
  });

  it('given a dynamic countdown only some results reach, when checked with the chart, then some rolls set it off', () => {
    expect(goesOffNext(make({ kind: 'consequence', start: 3 }), chart)).toBe('someRolls');
  });

  it('given a dynamic countdown without the chart, when checked, then nothing is predicted', () => {
    expect(goesOffNext(make({ kind: 'progress', start: 1 }))).toBeUndefined();
  });

  it('given a long-term countdown at 1, when checked, then it goes off at the next rest', () => {
    expect(goesOffNext(make({ kind: 'longTerm', start: 1 }))).toBe('rest');
  });

  it('given a finished countdown, when checked, then it is not about to go off', () => {
    expect(goesOffNext(advance(make({ start: 1 }), 1))).toBeUndefined();
  });
});

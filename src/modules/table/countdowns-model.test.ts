import { describe, expect, it } from 'vitest';
import { createCountdown } from '../../core/countdowns';
import { countdownsFromForm, describeCountdown, readStart, ringFraction, type CountdownForm } from './countdowns-model';

const counter = () => {
  let n = 0;
  return () => `id${++n}`;
};
const form = (changes: Partial<CountdownForm> = {}): CountdownForm => ({
  name: 'The ropes give way',
  kind: 'standard',
  start: '4',
  loop: 'none',
  rivalName: '',
  rivalStart: '',
  ...changes,
});

describe('readStart', () => {
  it('given a whole number, when read, then it is the start', () => {
    expect(readStart(' 6 ')).toBe(6);
  });

  it('given dice, when read, then they are rolled once', () => {
    expect(readStart('1d6', () => 0.99)).toBe(6);
  });

  it('given zero, when read, then it is refused', () => {
    expect(readStart('0')).toBeUndefined();
  });

  it('given words, when read, then it is refused', () => {
    expect(readStart('soon')).toBeUndefined();
  });
});

describe('countdownsFromForm', () => {
  it('given a filled-in standard countdown, when built, then there is one countdown at its start', () => {
    const result = countdownsFromForm(form(), counter());
    expect('countdowns' in result && result.countdowns.map((c) => [c.name, c.kind, c.value])).toEqual([['The ropes give way', 'standard', 4]]);
  });

  it('given no name, when built, then it asks for one', () => {
    expect(countdownsFromForm(form({ name: ' ' }), counter())).toEqual({ error: 'Give the countdown a name.' });
  });

  it('given a pair, when built, then a progress and a consequence countdown share a link', () => {
    const result = countdownsFromForm(form({ kind: 'pair', name: 'Reach the far side', rivalName: 'The ropes snap', rivalStart: '3' }), counter());
    if (!('countdowns' in result)) throw new Error(result.error);
    const [progress, consequence] = result.countdowns;
    expect([progress?.kind, consequence?.kind, progress?.linkId === consequence?.linkId]).toEqual(['progress', 'consequence', true]);
  });

  it('given a pair without the rival filled in, when built, then it asks for it', () => {
    expect('error' in countdownsFromForm(form({ kind: 'pair' }), counter())).toBe(true);
  });
});

describe('describeCountdown', () => {
  it('given a progress countdown while the numbers are locked, when described, then it says to tick by hand', () => {
    const c = createCountdown({ id: 'a', name: 'x', kind: 'progress', start: 3 });
    expect(describeCountdown(c, false)).toBe('progress · tick by hand');
  });

  it('given a looping countdown that went off twice, when described, then it says so', () => {
    const c = { ...createCountdown({ id: 'a', name: 'x', kind: 'standard', start: 3, loop: 'loop' }), triggers: 2 };
    expect(describeCountdown(c, false)).toBe('every roll · repeats · reached 0 ×2');
  });
});

describe('ringFraction', () => {
  it('given 2 of 4 left, when drawn, then half the ring shows', () => {
    expect(ringFraction({ ...createCountdown({ id: 'a', name: 'x', kind: 'standard', start: 4 }), value: 2 })).toBe(0.5);
  });
});

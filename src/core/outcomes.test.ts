import { describe, expect, it } from 'vitest';
import { OUTCOMES, callsForConsequence, gainsFear, outcomeInfo } from './outcomes';

describe('outcomes', () => {
  it('given a roll with Fear, when it is logged, then the GM gains Fear', () => {
    expect(gainsFear('successFear')).toBe(true);
    expect(gainsFear('failureFear')).toBe(true);
  });

  it('given a roll with Hope or a critical, when it is logged, then the GM gains no Fear', () => {
    expect(gainsFear('critical')).toBe(false);
    expect(gainsFear('successHope')).toBe(false);
    expect(gainsFear('failureHope')).toBe(false);
  });

  it('given a critical or a success with Hope, when choosing a response, then no consequence is called for', () => {
    expect(callsForConsequence('critical')).toBe(false);
    expect(callsForConsequence('successHope')).toBe(false);
  });

  it('given a failure with Fear, when choosing a response, then it calls for a major consequence and a hard move', () => {
    expect(outcomeInfo('failureFear')).toMatchObject({ weight: 'major', framing: 'hard' });
  });

  it('given a failure with Hope, when choosing a response, then it calls for a minor consequence and a soft move', () => {
    expect(outcomeInfo('failureHope')).toMatchObject({ weight: 'minor', framing: 'soft' });
  });

  it('given a success with Fear, when choosing a response, then it calls for a minor consequence and a hard move', () => {
    expect(outcomeInfo('successFear')).toMatchObject({ weight: 'minor', framing: 'hard' });
  });

  it('given every outcome, when looking up its info, then each has a label', () => {
    for (const outcome of OUTCOMES) expect(outcomeInfo(outcome).label).not.toBe('');
  });
});

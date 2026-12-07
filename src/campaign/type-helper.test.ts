import { describe, expect, it } from 'vitest';
import { THREAT_TYPES } from './npcs';
import { TYPE_QUESTIONS, afterAnswer } from './type-helper';

describe('which type is this?', () => {
  it('given a question, when answered yes, then its type is the answer', () => {
    expect(afterAnswer(1, true)).toEqual({ type: 'solo' });
  });

  it('given a question that is not the last, when answered no, then the next question follows', () => {
    expect(afterAnswer(0, false)).toEqual({ step: 1 });
  });

  it('given the last question, when answered no, then it is a Standard foe', () => {
    expect(afterAnswer(TYPE_QUESTIONS.length - 1, false)).toEqual({ type: 'standard' });
  });

  it('given a step past the questions, when answered, then it falls back to Standard', () => {
    expect(afterAnswer(TYPE_QUESTIONS.length, true)).toEqual({ type: 'standard' });
  });

  it('given every type, when the questions are checked, then each one but Standard can be reached', () => {
    const reached = new Set(TYPE_QUESTIONS.map((q) => q.yes));
    expect([...reached].sort()).toEqual(THREAT_TYPES.filter((t) => t !== 'standard').sort());
  });

  it('given the questions, when their text is checked, then there are no digits (no rules numbers)', () => {
    for (const q of TYPE_QUESTIONS) expect(q.ask).not.toMatch(/\d/);
  });
});

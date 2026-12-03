import { describe, expect, it } from 'vitest';
import { firstScene } from '../../campaign/campaign';
import type { LogEntry, TableEvent } from '../../core/scene';
import { lastRoll, logLines, sceneSummary } from './model';

const entry = (event: TableEvent): LogEntry => ({ event, triggered: [] });

describe('sceneSummary', () => {
  it('given a tier 2 traversal scene with 7 rolls, when summarised, then it reads as one quiet line', () => {
    expect(sceneSummary({ ...firstScene, context: 'traversal', tier: 2 }, 7)).toBe('Traversal · standard scene · tier 2 · 7 rolls');
  });

  it('given one roll, when summarised, then "roll" is singular', () => {
    expect(sceneSummary(firstScene, 1)).toContain('· 1 roll');
  });
});

describe('lastRoll', () => {
  it('given a roll followed by other events, when asked, then it returns that roll', () => {
    const log = [entry({ type: 'roll', outcome: 'failureFear' }), entry({ type: 'consequence', text: 'They fall' })];
    expect(lastRoll(log)).toBe('failureFear');
  });

  it('given no rolls, when asked, then there is none', () => {
    expect(lastRoll([entry({ type: 'rest' })])).toBeUndefined();
  });
});

describe('logLines', () => {
  it('given two events, when listed, then the newest comes first', () => {
    const lines = logLines([entry({ type: 'roll', outcome: 'critical' }), entry({ type: 'rest' })]);
    expect(lines.map((l) => l.title)).toEqual(['Rest', 'Critical']);
  });

  it('given a roll with Fear and a note, when listed, then it is violet and keeps the note', () => {
    expect(logLines([entry({ type: 'roll', outcome: 'successFear', note: 'Mira climbs' })])[0]).toEqual({
      title: 'Success with Fear',
      detail: 'Mira climbs',
      tone: 'fear',
    });
  });

  it('given a roll with Hope, when listed, then it is gold', () => {
    expect(logLines([entry({ type: 'roll', outcome: 'failureHope' })])[0]?.tone).toBe('hope');
  });
});

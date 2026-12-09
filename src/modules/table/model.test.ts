import { describe, expect, it } from 'vitest';
import { firstScene } from '../../campaign/campaign';
import { createCountdown } from '../../core/countdowns';
import type { LogEntry, TableEvent } from '../../core/scene';
import { lastRoll, logLines, pickIdeas, sceneSummary } from './model';

const entry = (event: TableEvent): LogEntry => ({ event, triggered: [] });

describe('sceneSummary', () => {
  it('given a place, when summarised, then the line starts with where it is', () => {
    expect(sceneSummary({ ...firstScene, place: { id: 'm', name: 'The mill' } }, 1)).toMatch(/^At The mill · Exploration/);
  });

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

  it('given a roll that set off a countdown, when listed, then the line names it', () => {
    const ropes = createCountdown({ id: 'r', name: 'The ropes give way', kind: 'standard', start: 1 });
    const log = [entry({ type: 'countdownAdded', countdowns: [ropes] }), { event: { type: 'roll', outcome: 'failureHope' } as TableEvent, triggered: ['r'] }];
    expect(logLines(log)[0]?.title).toBe('Failure with Hope · The ropes give way reached 0');
  });

  it('given a tick on a countdown from an earlier scene, when listed, then it is named from the known list', () => {
    const old = createCountdown({ id: 'o', name: 'The duke returns', kind: 'longTerm', start: 3 });
    expect(logLines([entry({ type: 'countdownTicked', id: 'o', steps: 1 })], [old])[0]?.detail).toBe('The duke returns');
  });
});

describe('pickIdeas', () => {
  const ideas = ['a', 'b', 'c', 'd', 'e'];

  it('given a start, when picked, then that many ideas follow it', () => {
    expect(pickIdeas(ideas, 1, 2)).toEqual(['b', 'c']);
  });

  it('given a start near the end, when picked, then it goes round to the beginning', () => {
    expect(pickIdeas(ideas, 9, 2)).toEqual(['e', 'a']);
  });

  it('given no more ideas than asked for, when picked, then all of them are shown', () => {
    expect(pickIdeas(['a', 'b'], 7, 2)).toEqual(['a', 'b']);
  });
});

describe('log lines for NPCs', () => {
  const entry = (event: TableEvent): LogEntry => ({ event, triggered: [] });

  it('given an NPC joined, when shown in the log, then the line names them', () => {
    expect(logLines([entry({ type: 'npcJoined', id: 'a', name: 'Hesk' })])[0]?.title).toBe('Hesk joined the scene');
  });

  it('given an NPC left, when shown in the log, then the line names them', () => {
    expect(logLines([entry({ type: 'npcLeft', id: 'a', name: 'Hesk' })])[0]?.title).toBe('Hesk left the scene');
  });
});

describe('a scene change in the log', () => {
  it('given the party moved to a place, when read, then the line says where they are now', () => {
    expect(logLines([entry({ type: 'sceneUpdated', changes: { place: { id: 'm', name: 'The mill' } } })])[0]?.title).toBe('Now at The mill');
  });
});

import { describe, expect, it } from 'vitest';
import { createCountdown } from './countdowns';
import type { Scene, TableEvent } from './scene';
import { applyEvent, eventText, nextScene, replay, rollCounts, sceneChanges, startTable, undoLast, withText } from './scene';
import { dummyLocked } from './test-fixtures';

const scene: Scene = { name: 'The rope bridge', consequenceLevel: 'typical', sceneType: 'standard', context: 'traversal', tier: 1 };
const rules = { chart: dummyLocked.dynamicCountdown };
const start = startTable(scene, { value: 2, max: 7 });
const countdown = (id: string, kind: 'standard' | 'longTerm' | 'consequence' = 'standard', startValue = 3) =>
  createCountdown({ id, name: id, kind, start: startValue });

describe('rolls', () => {
  it('given a roll with Fear, when logged, then the GM gains a Fear', () => {
    expect(applyEvent(start, { type: 'roll', outcome: 'failureFear' }).fear.value).toBe(3);
  });

  it('given a roll with Hope, when logged, then Fear stays the same', () => {
    expect(applyEvent(start, { type: 'roll', outcome: 'failureHope' }).fear.value).toBe(2);
  });

  it('given a roll with a note, when logged, then the log keeps the note', () => {
    const state = applyEvent(start, { type: 'roll', outcome: 'critical', note: 'Kira leaps the gap' });
    expect(state.log[0]?.event).toEqual({ type: 'roll', outcome: 'critical', note: 'Kira leaps the gap' });
  });

  it('given several rolls, when counted, then each outcome has its own count', () => {
    const events: TableEvent[] = [
      { type: 'roll', outcome: 'failureFear' },
      { type: 'roll', outcome: 'failureFear' },
      { type: 'roll', outcome: 'successHope' },
    ];
    expect(rollCounts(replay(start, events).log)).toEqual({ critical: 0, successHope: 1, successFear: 0, failureHope: 0, failureFear: 2 });
  });
});

describe('countdowns at the table', () => {
  it('given a scene countdown, when a roll is logged, then it ticks by itself', () => {
    const state = replay(start, [{ type: 'countdownAdded', countdowns: [countdown('guards')] }, { type: 'roll', outcome: 'successHope' }]);
    expect(state.countdowns[0]?.value).toBe(2);
  });

  it('given a dynamic countdown and the chart, when a roll is logged, then it ticks by the chart', () => {
    const events: TableEvent[] = [{ type: 'countdownAdded', countdowns: [countdown('flood', 'consequence', 9)] }, { type: 'roll', outcome: 'failureFear' }];
    expect(replay(start, events, rules).countdowns[0]?.value).toBe(3); // dummy chart: 6
  });

  it('given a countdown that reaches 0 on a roll, when logged, then the log entry names it', () => {
    const state = replay(start, [{ type: 'countdownAdded', countdowns: [countdown('guards', 'standard', 1)] }, { type: 'roll', outcome: 'critical' }]);
    expect(state.log.at(-1)?.triggered).toEqual(['guards']);
  });

  it('given a long-term countdown, when the party rests, then it ticks', () => {
    const state = replay(start, [{ type: 'countdownAdded', countdowns: [countdown('ritual', 'longTerm')] }, { type: 'rest' }]);
    expect(state.countdowns[0]?.value).toBe(2);
  });

  it('given a countdown, when ticked by hand, then it moves by the given steps', () => {
    const state = replay(start, [{ type: 'countdownAdded', countdowns: [countdown('guards')] }, { type: 'countdownTicked', id: 'guards', steps: 2 }]);
    expect(state.countdowns[0]?.value).toBe(1);
  });

  it('given a ticked countdown, when ticked back by hand, then it goes up again', () => {
    const events: TableEvent[] = [
      { type: 'countdownAdded', countdowns: [countdown('guards')] },
      { type: 'countdownTicked', id: 'guards', steps: 2 },
      { type: 'countdownTicked', id: 'guards', steps: -1 },
    ];
    expect(replay(start, events).countdowns[0]?.value).toBe(2);
  });

  it('given a countdown, when removed, then it is gone', () => {
    const state = replay(start, [{ type: 'countdownAdded', countdowns: [countdown('guards')] }, { type: 'countdownRemoved', id: 'guards' }]);
    expect(state.countdowns).toEqual([]);
  });
});

describe('Fear in a scene', () => {
  it('given Fear in the pool, when the GM spends some, then the pool drops and the scene counts it', () => {
    const state = applyEvent(start, { type: 'fearSpent', amount: 2 });
    expect([state.fear.value, state.fearSpent]).toEqual([0, 2]);
  });

  it('given too little Fear, when the GM spends more, then only what was there counts as spent', () => {
    expect(applyEvent(start, { type: 'fearSpent', amount: 5 }).fearSpent).toBe(2);
  });

  it('given Fear gained outside a roll (a rest), when logged, then the pool goes up', () => {
    expect(applyEvent(start, { type: 'fearGained', amount: 2 }).fear.value).toBe(4);
  });
});

describe('sceneChanges', () => {
  const mill = { id: 'm', name: 'The mill' };

  it('given only the tier changed, when compared, then only the tier is a change', () => {
    expect(sceneChanges(scene, { ...scene, tier: 2 })).toEqual({ tier: 2 });
  });

  it('given the same place as a new object, when compared, then nothing changed', () => {
    expect(sceneChanges({ ...scene, place: mill }, { ...scene, place: { ...mill } })).toEqual({});
  });

  it('given no place before and none after, when compared, then nothing changed', () => {
    expect(sceneChanges(scene, { ...scene, place: null })).toEqual({});
  });

  it('given the place taken away, when compared, then the change is null so it survives an export', () => {
    expect(JSON.parse(JSON.stringify(sceneChanges({ ...scene, place: mill }, { ...scene, place: null })))).toEqual({ place: null });
  });

  it('given a place taken away, when the change is applied, then the scene has no place', () => {
    const there = startTable({ ...scene, place: mill }, { value: 0 });
    expect(applyEvent(there, { type: 'sceneUpdated', changes: { place: null } }).scene.place).toBeNull();
  });
});

describe('scene changes', () => {
  it('given a scene, when its consequence level is changed, then the new level applies', () => {
    expect(applyEvent(start, { type: 'sceneUpdated', changes: { consequenceLevel: 'high' } }).scene.consequenceLevel).toBe('high');
  });

  it('given a chosen consequence, when logged, then it is in the log', () => {
    expect(applyEvent(start, { type: 'consequence', text: 'Separated' }).log).toHaveLength(1);
  });
});

describe('undo', () => {
  it('given a roll with Fear, when undone, then the Fear and the log entry are taken back', () => {
    const current = replay(start, [{ type: 'roll', outcome: 'successHope' }, { type: 'roll', outcome: 'failureFear' }]);
    const undone = undoLast(start, current);
    expect([undone.fear.value, undone.log.length]).toEqual([2, 1]);
  });

  it('given a roll that ticked a countdown, when undone, then the countdown is back where it was', () => {
    const current = replay(start, [{ type: 'countdownAdded', countdowns: [countdown('guards')] }, { type: 'roll', outcome: 'critical' }]);
    expect(undoLast(start, current).countdowns[0]?.value).toBe(3);
  });

  it('given nothing logged, when undone, then the state is the scene start', () => {
    expect(undoLast(start, start)).toEqual(start);
  });
});

describe('next scene', () => {
  it('given a finished scene, when the next one starts, then Fear carries over and the log is empty', () => {
    const played = replay(start, [{ type: 'roll', outcome: 'failureFear' }]);
    const next = nextScene(played, { ...scene, name: 'The camp' });
    expect([next.fear.value, next.log.length, next.fearSpent]).toEqual([3, 0, 0]);
  });

  it('given scene and long-term countdowns, when the next scene starts, then only the long-term ones stay', () => {
    const played = replay(start, [{ type: 'countdownAdded', countdowns: [countdown('guards'), countdown('ritual', 'longTerm')] }]);
    expect(nextScene(played, scene).countdowns.map((c) => c.id)).toEqual(['ritual']);
  });
});

describe('Fear cap from the rules', () => {
  const uncapped = startTable(scene, { value: 2 });
  const fear = (outcome: 'failureFear') => ({ type: 'roll', outcome }) as TableEvent;

  it('given a cap in the rules, when Fear is gained past it, then it stops at the cap', () => {
    expect(replay(uncapped, [fear('failureFear'), fear('failureFear')], { fearMax: 3 }).fear.value).toBe(3);
  });

  it('given no cap, when Fear is gained, then it keeps counting', () => {
    expect(replay(uncapped, [fear('failureFear'), fear('failureFear')]).fear.value).toBe(4);
  });
});

describe('the words on an event', () => {
  it('given a roll without a note, when its text is read, then it is empty but editable', () => {
    expect(eventText({ type: 'roll', outcome: 'critical' })).toBe('');
  });

  it('given a rest, when its text is read, then it has none to edit', () => {
    expect(eventText({ type: 'rest' })).toBeUndefined();
  });

  it('given a roll, when it gets a note, then the note is tidied', () => {
    expect(withText({ type: 'roll', outcome: 'critical' }, '  Mira\n jumps ')).toEqual({ type: 'roll', outcome: 'critical', note: 'Mira jumps' });
  });

  it('given a roll with a note, when the note is emptied, then it is dropped', () => {
    expect(withText({ type: 'fearSpent', amount: 1, note: 'x' }, ' ')).toEqual({ type: 'fearSpent', amount: 1 });
  });

  it('given a consequence, when its text is emptied, then it keeps the old text', () => {
    const event: TableEvent = { type: 'consequence', text: 'The bridge sways' };
    expect(withText(event, '')).toBe(event);
  });
});

describe('notes', () => {
  it('given a note, when played, then it is logged and nothing else changes', () => {
    const start = startTable(scene, { value: 2 });
    const after = applyEvent(start, { type: 'note', text: 'They found the key' });
    expect([after.log.length, after.fear.value, after.countdowns]).toEqual([1, 2, start.countdowns]);
  });

  it('given a note, when its words are changed, then the text is replaced', () => {
    expect(withText({ type: 'note', text: 'key' }, 'the brass key')).toEqual({ type: 'note', text: 'the brass key' });
  });
});

describe('setting Fear', () => {
  it('given Fear set by hand, when played, then the pool has that value and nothing counts as spent', () => {
    const after = applyEvent(startTable(scene, { value: 5 }), { type: 'fearSet', value: 2 });
    expect([after.fear.value, after.fearSpent]).toEqual([2, 0]);
  });

  it('given a cap, when Fear is set above it, then it stops at the cap', () => {
    expect(applyEvent(startTable(scene, { value: 0, max: 4 }), { type: 'fearSet', value: 9 }).fear.value).toBe(4);
  });
});

describe('NPCs in the scene', () => {
  const start = startTable({ name: 'The toll bridge', consequenceLevel: 'typical', sceneType: 'standard', context: 'social', tier: 1 }, { value: 0 });
  const hesk = { type: 'npcJoined', id: 'n1', name: 'Hesk' } as const;

  it('given a new scene, when read, then no NPCs are in it', () => {
    expect(replay(start, []).present ?? []).toEqual([]);
  });

  it('given an NPC joins, when replayed, then they are in the scene', () => {
    expect(replay(start, [hesk]).present).toEqual([{ id: 'n1', name: 'Hesk' }]);
  });

  it('given an NPC joins twice, when replayed, then they are in it once', () => {
    expect(replay(start, [hesk, hesk]).present).toHaveLength(1);
  });

  it('given an NPC leaves, when replayed, then they are out of the scene', () => {
    expect(replay(start, [hesk, { type: 'npcLeft', id: 'n1', name: 'Hesk' }]).present).toEqual([]);
  });

  it('given NPCs in a scene, when the next scene starts, then it starts with nobody', () => {
    expect(nextScene(replay(start, [hesk]), start.scene).present ?? []).toEqual([]);
  });
});

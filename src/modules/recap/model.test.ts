import { describe, expect, it } from 'vitest';
import { addEvent, addPc, firstScene, logRoll, newCampaign, startNextScene, startNextSession, toggleSpotlight, updateParty, type Campaign } from '../../campaign/campaign';
import { createPc, toggleCondition, type Pc } from '../../campaign/party';
import { createCountdown } from '../../core/countdowns';
import type { TableEvent } from '../../core/scene';
import { dummyLocked } from '../../core/test-fixtures';
import { currentRecord, recapMarkdown, recapOf, sessionMarkdown, sessionsOf } from './model';

const t0 = new Date('2026-12-04T19:00:00Z');
const mira = createPc('m', { name: 'Mira', ancestry: 'elf', hpMax: 6, stressMax: 5, hopeMax: 6, major: 3, severe: 6 }) as Pc;
const play = (c: Campaign, ...events: TableEvent[]) => events.reduce((x, e) => addEvent(x, e, t0), c);
const fresh = () => newCampaign('c', 'The Salt Roads', t0);
const recapNow = (c: Campaign) => recapOf(currentRecord(c));

describe('recapOf', () => {
  it('given rolls, when recapped, then they are counted per outcome in table order', () => {
    const c = play(fresh(), { type: 'roll', outcome: 'failureFear' }, { type: 'roll', outcome: 'critical' }, { type: 'roll', outcome: 'failureFear' });
    expect(recapNow(c).rolls).toBe('1 Critical, 2 Failure with Fear');
  });

  it('given Fear from a roll and Fear spent, when recapped, then both are counted', () => {
    const c = play(fresh(), { type: 'roll', outcome: 'successFear' }, { type: 'fearGained', amount: 2 }, { type: 'fearSpent', amount: 1 });
    expect(recapNow(c).fear).toEqual({ gained: 3, spent: 1 });
  });

  it('given unlocked numbers, when recapped, then the Fear budget of the scene type is included', () => {
    const recap = recapOf(currentRecord(fresh()), {}, dummyLocked);
    expect(recap.fear.budget).toEqual(dummyLocked.fear.budgetBySceneType.standard);
  });

  it('given a countdown that reached 0, when recapped, then it is named', () => {
    const ropes = createCountdown({ id: 'r', name: 'The ropes give way', kind: 'standard', start: 1 });
    const c = play(fresh(), { type: 'countdownAdded', countdowns: [ropes] }, { type: 'countdownTicked', id: 'r', steps: 1 });
    expect(recapNow(c).countdownsDone).toEqual(['The ropes give way']);
  });

  it('given a scene edit and a removed countdown, when recapped, then they are left out of what happened', () => {
    const c = play(fresh(), { type: 'sceneUpdated', changes: { name: 'The gorge' } }, { type: 'countdownRemoved', id: 'x' }, { type: 'rest' });
    expect(recapNow(c).happened.map((l) => l.title)).toEqual(['Rest']);
  });

  it('given events, when recapped, then what happened reads oldest first', () => {
    const c = play(fresh(), { type: 'roll', outcome: 'critical' }, { type: 'consequence', text: 'The bridge sways' });
    expect(recapNow(c).happened.map((l) => l.title)).toEqual(['Critical', 'Consequence']);
  });

  it('given a note without a roll, when recapped, then it is part of what happened', () => {
    expect(recapNow(play(fresh(), { type: 'note', text: 'They found the key' })).happened).toEqual([{ title: 'Note', detail: 'They found the key', tone: 'accent' }]);
  });

  it('given a Critical for the PC in the spotlight, when recapped, then the line names them and what it did', () => {
    let c = toggleSpotlight(addPc(fresh(), mira, t0), 'm', t0);
    c = logRoll(updateParty(c, 'm', (p) => ({ ...p, stress: { ...p.stress, marked: 1 } }), t0), 'critical', '', t0);
    expect(recapNow(c).happened[0]?.title).toBe('Critical · Mira (+1 Hope, −1 Stress)');
  });

  it('given the scene was renamed, when recapped, then the title is its last name', () => {
    expect(recapNow(play(fresh(), { type: 'sceneUpdated', changes: { name: 'The gorge' } })).title).toBe('The gorge');
  });

  it('given a hidden PC, when recapped, then the party line shows their tracks and conditions', () => {
    const c = addPc(fresh(), toggleCondition(mira, 'Hidden'), t0);
    expect(recapNow(c).party).toEqual(['Mira (HP 0/6, Stress 0/5, Hope 0/6; Hidden)']);
  });

  it('given the second part of a scene split by a new session, when recapped, then only Fear spent in that part counts', () => {
    const first = startNextSession(play(fresh(), { type: 'fearGained', amount: 3 }, { type: 'fearSpent', amount: 2 }), t0);
    expect(recapNow(play(first, { type: 'fearSpent', amount: 1 })).fear).toMatchObject({ gained: 0, spent: 1 });
  });
});

describe('recapMarkdown', () => {
  it('given a finished scene, when written as Markdown, then it starts with its name as a heading', () => {
    const c = startNextScene(play(fresh(), { type: 'rest' }), firstScene, t0);
    expect(recapMarkdown(recapOf(c.scenes[0]!))).toMatch(/^## Opening scene\n/);
  });

  it('given the scene still going on, when written as Markdown, then the heading says so', () => {
    expect(recapMarkdown(recapNow(play(fresh(), { type: 'rest' })))).toContain('## Opening scene (still going on)');
  });

  it('given a note with Markdown symbols, when written, then they are escaped so they show as typed', () => {
    const c = play(fresh(), { type: 'roll', outcome: 'critical', note: 'Mira *jumps* #1' });
    expect(recapMarkdown(recapNow(c))).toContain('- Critical: Mira \\*jumps\\* \\#1');
  });

  it('given a GM note, when written, then it is a quote', () => {
    expect(recapMarkdown({ ...recapNow(fresh()), note: 'They trust the duke.' })).toContain('\n> They trust the duke.');
  });

  it('given no rolls, when written, then there is no rolls line', () => {
    expect(recapMarkdown(recapNow(fresh()))).not.toContain('**Rolls:**');
  });
});

describe('sessionMarkdown', () => {
  it('given two scenes, when written, then both follow the campaign and session heading in order', () => {
    const text = sessionMarkdown('The Salt Roads', 2, [{ ...recapNow(fresh()), title: 'A' }, { ...recapNow(fresh()), title: 'B' }]);
    expect(text.match(/^#{1,2} .*/gm)?.slice(0, 3)).toEqual(['# The Salt Roads, session 2', '## A (still going on)', '## B (still going on)']);
  });

  it('given no scenes, when written, then it says so', () => {
    expect(sessionMarkdown('X', 1, [])).toContain('No scenes kept');
  });
});

describe('sessionsOf', () => {
  it('given scenes over two sessions, when grouped, then the newest session comes first', () => {
    let c = startNextScene(play(fresh(), { type: 'rest' }), firstScene, t0);
    c = startNextSession(play(c, { type: 'rest' }), t0);
    expect(sessionsOf(c).map((g) => [g.session, g.scenes.length])).toEqual([[2, 0], [1, 2]]);
  });

  it('given events in the current scene, when grouped, then it comes last in its session', () => {
    const c = play(startNextScene(play(fresh(), { type: 'rest' }), firstScene, t0), { type: 'rest' });
    expect(sessionsOf(c)[0]?.scenes.map((s) => s.id).at(-1)).toBe('current');
  });

  it('given a new campaign, when grouped, then there is one empty session', () => {
    expect(sessionsOf(fresh())).toEqual([{ session: 1, scenes: [] }]);
  });
});

describe('who was there', () => {
  const joined = (id: string, name: string): TableEvent => ({ type: 'npcJoined', id, name });

  it('given NPCs who joined the scene, when recapped, then they are named in order, once each', () => {
    const c = play(newCampaign('c', 'Salt', t0), joined('a', 'Hesk'), joined('b', 'Sefa'), { type: 'npcLeft', id: 'a', name: 'Hesk' }, joined('a', 'Hesk'));
    expect(recapOf(currentRecord(c)).cast).toEqual(['Hesk', 'Sefa']);
  });

  it('given an NPC still here from the last session, when recapped, then they are named too', () => {
    const c = startNextSession(play(newCampaign('c', 'Salt', t0), joined('a', 'Hesk'), { type: 'rest' }), t0);
    expect(recapOf(currentRecord(play(c, { type: 'rest' }))).cast).toEqual(['Hesk']);
  });

  it('given NPCs in the scene, when copied as Markdown, then there is a "Who was there" line', () => {
    expect(recapMarkdown(recapOf(currentRecord(play(newCampaign('c', 'Salt', t0), joined('a', 'Hesk')))))).toContain('- **Who was there:** Hesk');
  });

  it('given no NPCs, when copied as Markdown, then there is no "Who was there" line', () => {
    expect(recapMarkdown(recapOf(currentRecord(play(newCampaign('c', 'Salt', t0), { type: 'rest' }))))).not.toContain('Who was there');
  });
});

import { describe, expect, it } from 'vitest';
import { addEvent, addPc, newCampaign, startNextScene, type Campaign } from './campaign';
import { createPc, type Pc } from './party';
import { DEFAULT_NAME, hideSetup, setupChecklist } from './setup';

const t = new Date('2026-12-04T20:00:00Z');
const fresh = () => newCampaign('c', DEFAULT_NAME, t);
const steps = (c: Campaign, numbers: 'absent' | 'locked' | 'unlocked' = 'locked') => setupChecklist(c, numbers).filter((i) => !i.done).map((i) => i.step);
const mira = createPc('m', { name: 'Mira', ancestry: 'elf', hpMax: 6, stressMax: 6, hopeMax: 6, major: 7, severe: 14 }) as Pc;

describe('setupChecklist', () => {
  it('given a brand new campaign, when checked, then every step is still to do', () => {
    expect(steps(fresh())).toEqual(['name', 'party', 'scene', 'unlock']);
  });

  it('given a copy without numbers, when checked, then there is nothing to unlock', () => {
    expect(steps(fresh(), 'absent')).not.toContain('unlock');
  });

  it('given a named campaign with a party, when checked, then those steps are done', () => {
    expect(steps(addPc(newCampaign('c', 'Salt', t), mira, t))).toEqual(['scene', 'unlock']);
  });

  it('given the first scene was renamed, when checked, then the scene step is done', () => {
    expect(steps(addEvent(fresh(), { type: 'sceneUpdated', changes: { name: 'The gorge' } }, t))).not.toContain('scene');
  });

  it('given every step done, when checked, then there is no checklist', () => {
    const c = addEvent(addPc(newCampaign('c', 'Salt', t), mira, t), { type: 'sceneUpdated', changes: { name: 'The gorge' } }, t);
    expect(setupChecklist(c, 'unlocked')).toEqual([]);
  });

  it('given a scene already filed, when checked, then play has started and there is no checklist', () => {
    const played = startNextScene(addEvent(fresh(), { type: 'rest' }, t), { name: 'B', consequenceLevel: 'typical', sceneType: 'standard', context: 'event', tier: 1 }, t);
    expect(setupChecklist(played, 'locked')).toEqual([]);
  });

  it('given the GM closed it, when checked, then there is no checklist', () => {
    expect(setupChecklist(hideSetup(fresh(), t), 'locked')).toEqual([]);
  });
});

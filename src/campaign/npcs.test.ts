import { describe, expect, it } from 'vitest';
import { createNpc, downMinions, editNpc, endFight, makeFight, markNpc, withAttitude, withPlace, type NewNpc, type Npc } from './npcs';

const hesk: NewNpc = { name: 'Hesk', look: 'dwarf', attitude: 'wary', role: 'toll keeper' };

describe('createNpc', () => {
  it('given a name, when created, then the NPC has it, trimmed', () => {
    expect((createNpc('n1', { ...hesk, name: '  Hesk ' }) as Npc).name).toBe('Hesk');
  });

  it('given no name, when created, then the GM is asked for one', () => {
    expect(createNpc('n1', { ...hesk, name: ' ' })).toHaveProperty('error');
  });

  it('given empty text fields, when created, then they are left out of the save', () => {
    expect(createNpc('n1', { ...hesk, voice: '  ', secret: '' })).not.toHaveProperty('voice');
  });

  it('given text with spaces around it, when created, then it is trimmed', () => {
    expect((createNpc('n1', { ...hesk, wants: ' the fees \n' }) as Npc).wants).toBe('the fees');
  });
});

describe('editNpc', () => {
  const chosen: Npc = { ...(createNpc('n1', hesk) as Npc), variant: 2 };

  it('given a chosen look, when the card is edited, then the look stays', () => {
    expect((editNpc(chosen, { ...hesk, role: 'gate guard' }) as Npc).variant).toBe(2);
  });

  it('given a new portrait, when edited, then the chosen look is reset for the new silhouette', () => {
    expect(editNpc(chosen, { ...hesk, look: 'elf' })).not.toHaveProperty('variant');
  });

  it('given a cleared field, when edited, then it is gone', () => {
    expect(editNpc(chosen, { ...hesk, role: '' })).not.toHaveProperty('role');
  });

  it('given an edit, when saved, then the id stays the same', () => {
    expect((editNpc(chosen, hesk) as Npc).id).toBe('n1');
  });
});

describe('withAttitude', () => {
  it('given a wary NPC, when befriended, then they are friendly', () => {
    expect(withAttitude(createNpc('n1', hesk) as Npc, 'friendly').attitude).toBe('friendly');
  });
});

describe('fights', () => {
  const base = createNpc('n1', hesk) as Npc;
  const bruiser = makeFight(base, { type: 'bruiser', hpMax: 6, stressMax: 3, count: 1 }) as Npc;
  const thugs = makeFight(base, { type: 'minion', hpMax: 0, stressMax: 0, count: 4 }) as Npc;

  it('given the rest of a stat block, when made a fight, then tier, attack, damage and thresholds are kept', () => {
    const solo = makeFight(base, { type: 'solo', hpMax: 9, stressMax: 4, count: 1, tier: 2, attackModifier: 3, damage: '2d10 + 3', thresholds: { major: 9, severe: 17 } }) as Npc;
    expect(solo.fight).toMatchObject({ tier: 2, attackModifier: 3, damage: '2d10+3', thresholds: { major: 9, severe: 17 } });
  });

  it('given damage that is neither dice nor a number, when made a fight, then it asks for dice', () => {
    expect(makeFight(base, { type: 'solo', hpMax: 9, stressMax: 4, count: 1, damage: 'lots' })).toEqual({ error: expect.stringContaining('dice like') });
  });

  it('given Major at or above Severe, when made a fight, then it asks for Major below Severe', () => {
    expect(makeFight(base, { type: 'solo', hpMax: 9, stressMax: 4, count: 1, thresholds: { major: 9, severe: 9 } })).toEqual({ error: expect.stringContaining('Major below Severe') });
  });

  it('given minions with thresholds, when made a fight, then the thresholds are left out', () => {
    const group = makeFight(base, { type: 'minion', hpMax: 0, stressMax: 0, count: 4, thresholds: { major: 3, severe: 6 } }) as Npc;
    expect(group.fight?.thresholds).toBeUndefined();
  });

  it('given a townsfolk NPC, when made a fight, then they get the type and empty tracks', () => {
    expect(bruiser.fight).toEqual({ type: 'bruiser', hp: { marked: 0, max: 6 }, stress: { marked: 0, max: 3 } });
  });

  it('given no HP maximum, when made a fight, then the GM is asked for one', () => {
    expect(makeFight(base, { type: 'standard', hpMax: 0, stressMax: 2, count: 1 })).toHaveProperty('error');
  });

  it('given minions, when made a fight, then they are a group with none down and no HP to track', () => {
    expect([thugs.fight?.count, thugs.fight?.down]).toEqual([4, 0]);
  });

  it('given a bruiser, when HP is marked past the max, then it stops at the max', () => {
    expect(markNpc(bruiser, 'hp', 9).fight?.hp.marked).toBe(6);
  });

  it('given marks, when the fight is changed to a smaller max, then the marks are kept within it', () => {
    const hurt = markNpc(bruiser, 'hp', 5);
    expect((makeFight(hurt, { type: 'bruiser', hpMax: 4, stressMax: 3, count: 1 }) as Npc).fight?.hp).toEqual({ marked: 4, max: 4 });
  });

  it('given four minions, when two go down, then two are left', () => {
    expect(downMinions(downMinions(thugs, 1), 1).fight?.down).toBe(2);
  });

  it('given all minions down, when one more is hit, then it stays at all down', () => {
    expect(downMinions(downMinions(thugs, 4), 1).fight?.down).toBe(4);
  });

  it('given a fight, when it ends, then the NPC is townsfolk again', () => {
    expect(endFight(bruiser)).not.toHaveProperty('fight');
  });

  it('given a fight, when the card is edited, then the fight stays', () => {
    expect((editNpc(bruiser, { ...hesk, role: 'enforcer' }) as Npc).fight?.type).toBe('bruiser');
  });

  it('given a Difficulty that is not a whole number, when made a fight, then it is refused', () => {
    expect(makeFight(base, { type: 'standard', hpMax: 3, stressMax: 1, count: 1, difficulty: 1.5 })).toHaveProperty('error');
  });
});

describe('withPlace', () => {
  const ada = createNpc('a', { name: 'Ada', look: 'human', attitude: 'neutral' }) as Npc;

  it('given a place, when set, then the NPC is usually there', () => {
    expect(withPlace(ada, 'm').placeId).toBe('m');
  });

  it('given no place, when set, then the NPC has none', () => {
    expect(withPlace(withPlace(ada, 'm'), undefined)).not.toHaveProperty('placeId');
  });

  it('given a place on the form, when the NPC is edited, then it is kept', () => {
    expect(editNpc(ada, { name: 'Ada', look: 'human', attitude: 'neutral', placeId: 'm' })).toHaveProperty('placeId', 'm');
  });
});

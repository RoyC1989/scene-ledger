import { describe, expect, it } from 'vitest';
import { createNpc, editNpc, withAttitude, type NewNpc, type Npc } from './npcs';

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

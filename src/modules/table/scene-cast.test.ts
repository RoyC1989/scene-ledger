import { describe, expect, it } from 'vitest';
import { createNpc, type Npc } from '../../campaign/npcs';
import { sceneCastHtml } from './scene-cast';

const npc = (id: string, name: string) => createNpc(id, { name, look: 'human', attitude: 'neutral' }) as Npc;
const cast = [npc('a', 'Hesk'), npc('b', 'Sefa')];

describe('sceneCastHtml', () => {
  it('given NPCs in the scene, when drawn, then each has a token to tap', () => {
    expect(sceneCastHtml(cast, [{ id: 'a', name: 'Hesk' }], {}).match(/data-scene-npc=/g)).toHaveLength(1);
  });

  it('given the picker, when drawn, then it offers only the Cast members who are not here', () => {
    const html = sceneCastHtml(cast, [{ id: 'a', name: 'Hesk' }], { picking: true });
    expect([html.includes('data-join="b"'), html.includes('data-join="a"')]).toEqual([true, false]);
  });

  it('given an NPC removed from the Cast while in the scene, when drawn, then they are left out', () => {
    expect(sceneCastHtml([], [{ id: 'a', name: 'Hesk' }], {})).not.toContain('data-scene-npc');
  });

  it('given an open NPC card at the table, when drawn, then it offers to leave the scene and to edit in the Cast', () => {
    const html = sceneCastHtml(cast, [{ id: 'a', name: 'Hesk' }], { openId: 'a' });
    expect([html.includes('data-leave="a"'), html.includes('href="#/cast/a"')]).toEqual([true, true]);
  });
});

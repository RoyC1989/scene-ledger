import { describe, expect, it } from 'vitest';
import { createNpc, type Npc } from '../../campaign/npcs';
import { sceneCastHtml } from './scene-cast';

const npc = (id: string, name: string) => createNpc(id, { name, look: 'human', attitude: 'neutral' }) as Npc;
const cast = [npc('a', 'Hesk'), npc('b', 'Sefa')];
const mill = { id: 'm', name: 'The mill' };
const withMiller = [...cast, { ...npc('c', 'Oona'), placeId: 'm' }];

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

  it('given a scene at a place, when the picker opens, then the people usually there come first', () => {
    const html = sceneCastHtml(withMiller, [], { picking: true }, undefined, mill);
    expect(html.indexOf('data-join="c"')).toBeLessThan(html.indexOf('data-join="a"'));
  });

  it('given a scene at a place with people usually there, when the picker opens, then it offers to bring them all', () => {
    expect(sceneCastHtml(withMiller, [], { picking: true }, undefined, mill)).toContain('data-act="join-usual"');
  });

  it('given a scene with no place, when the picker opens, then there is no group for a place', () => {
    expect(sceneCastHtml(withMiller, [], { picking: true })).not.toContain('Usually at');
  });
});

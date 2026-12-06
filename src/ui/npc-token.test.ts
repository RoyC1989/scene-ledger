import { describe, expect, it } from 'vitest';
import { npcTokenHtml } from './npc-token';

describe('npcTokenHtml', () => {
  const tull = { name: 'Big Tull', look: 'firbolg', attitude: 'hostile' } as const;

  it('given an NPC without a type, when drawn, then it is a townsfolk token without a badge', () => {
    const html = npcTokenHtml(tull);
    expect([html.includes('townsfolk'), html.includes('npc-badge')]).toEqual([true, false]);
  });

  it('given a Bruiser, when drawn, then it gets the Bruiser frame, badge and broad shoulders', () => {
    const html = npcTokenHtml({ ...tull, type: 'bruiser' });
    expect([html.includes('npc bruiser'), html.includes('title="Bruiser"'), html.includes('scale(1.22 1)')]).toEqual([true, true, true]);
  });

  it('given a Standard adversary, when drawn, then the ring alone shows it: no badge', () => {
    expect(npcTokenHtml({ ...tull, type: 'standard' })).not.toContain('npc-badge');
  });

  it('given four minions all standing, when drawn, then the count says ×4', () => {
    expect(npcTokenHtml({ ...tull, type: 'minion', count: 4 })).toContain('>×4<');
  });

  it('given four minions with three left, when drawn, then the count says 3/4', () => {
    expect(npcTokenHtml({ ...tull, type: 'minion', count: 4, left: 3 })).toContain('>3/4<');
  });

  it('given a group with none left, when drawn, then the token is marked as out', () => {
    expect(npcTokenHtml({ ...tull, type: 'minion', count: 4, left: 0 })).toMatch(/class="npc minion small out"/);
  });

  it('given a type and an attitude, when drawn, then screen readers hear both', () => {
    expect(npcTokenHtml({ ...tull, type: 'solo' })).toContain('<span class="sr-only">Hostile, Solo</span>');
  });
});

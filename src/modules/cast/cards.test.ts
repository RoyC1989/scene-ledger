import { describe, expect, it } from 'vitest';
import { createNpc, type Npc } from '../../campaign/npcs';
import { castHtml } from './cards';

const npc = (id: string, name: string, extra: Partial<Npc> = {}) => ({ ...(createNpc(id, { name, look: 'human', attitude: 'wary' }) as Npc), ...extra });

describe('castHtml', () => {
  it('given no NPCs, when drawn, then it explains what the Cast is for', () => {
    expect(castHtml([], {})).toContain('No one yet');
  });

  it('given several NPCs, when drawn, then the newest comes first', () => {
    const html = castHtml([npc('a', 'Ada'), npc('b', 'Bram')], {});
    expect(html.indexOf('Bram')).toBeLessThan(html.indexOf('Ada'));
  });

  it('given an open card, when drawn, then the current attitude is the pressed chip', () => {
    expect(castHtml([npc('a', 'Ada')], { openId: 'a' })).toMatch(/class="chip att-wary on"[^>]*aria-pressed="true"/);
  });

  it('given a secret, when the GM opens the card, then it shows, marked as GM only', () => {
    expect(castHtml([npc('a', 'Ada', { secret: 'works for the cult' })], { openId: 'a' })).toContain('Secret (GM only)</dt><dd>works for the cult');
  });

  it('given a closed card, when drawn, then the secret is not on the page', () => {
    expect(castHtml([npc('a', 'Ada', { secret: 'works for the cult' })], {})).not.toContain('works for the cult');
  });

  it('given a name with markup, when drawn, then it is escaped', () => {
    expect(castHtml([npc('a', '<b>Ada</b>')], { openId: 'a' })).not.toContain('<b>Ada');
  });
});

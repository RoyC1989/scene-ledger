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

describe('the fight on a card', () => {
  const vey = (fight?: Npc['fight']) => ({ ...npc('a', 'Vey'), ...(fight ? { fight } : {}) });

  it('given townsfolk, when the card opens, then it offers to make them a fight', () => {
    expect(castHtml([vey()], { openId: 'a' })).toContain('<summary>Make it a fight</summary>');
  });

  it('given the fight form, when drawn, then the type helper starts at the first question with every answer hidden', () => {
    const html = castHtml([vey()], { openId: 'a' });
    expect(html).toContain('<div data-helper-step="0">');
    expect(html).toContain('<div data-helper-step="1" hidden>');
    expect(html).not.toMatch(/data-helper-result="[a-z]+">/);
  });

  it('given the type helper, when drawn, then its buttons never submit the fight form', () => {
    const buttons = castHtml([vey()], { openId: 'a' }).match(/<button[^>]*data-(helper|use)-[^>]*>/g) ?? [];
    expect(buttons.length).toBeGreaterThan(0);
    for (const b of buttons) expect(b).toContain('type="button"');
  });

  it('given a Bruiser, when the card opens, then HP and Stress can be marked', () => {
    const html = castHtml([vey({ type: 'bruiser', hp: { marked: 2, max: 6 }, stress: { marked: 0, max: 3 } })], { openId: 'a' });
    expect([html.includes('data-npc-mark="hp"'), html.includes('data-npc-mark="stress"')]).toEqual([true, true]);
  });

  it('given a group of minions, when the card opens, then it counts who is standing instead of HP', () => {
    const html = castHtml([vey({ type: 'minion', hp: { marked: 0, max: 1 }, stress: { marked: 0, max: 0 }, count: 4, down: 1 })], { openId: 'a' });
    expect([html.includes('3<small>/4</small>'), html.includes('data-npc-mark')]).toEqual([true, false]);
  });

  it('given a fight with a Difficulty, when listed, then the tile names the type and Difficulty', () => {
    expect(castHtml([vey({ type: 'leader', hp: { marked: 0, max: 5 }, stress: { marked: 0, max: 3 }, difficulty: 14 })], {})).toContain('Leader · Difficulty 14');
  });
});

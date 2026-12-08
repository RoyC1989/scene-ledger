import { describe, expect, it } from 'vitest';
import { createNpc, type Npc } from '../../campaign/npcs';
import { createPlace, type Place } from '../../campaign/places';
import { dummyLocked, dummyWithTypes } from '../../core/test-fixtures';
import { castHtml, type CardContext } from './cards';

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

describe('the fight form with the rules numbers', () => {
  const vey = (fight?: Npc['fight']) => ({ ...npc('a', 'Vey'), ...(fight ? { fight } : {}) });
  const unlocked = (locked = dummyWithTypes, tier: CardContext['tier'] = 2): CardContext => ({ tier, locked, party: [{ name: 'Mira', thresholds: { major: 5, severe: 9 } }] });

  it('given locked numbers, when a new fight is drawn, then it starts at the scene tier', () => {
    expect(castHtml([vey()], { openId: 'a' }, unlocked())).toContain('<option value="2" selected>Tier 2</option>');
  });

  it('given unlocked numbers, when a new fight is drawn, then Difficulty is filled in from the tier', () => {
    expect(castHtml([vey()], { openId: 'a' }, unlocked(dummyLocked))).toMatch(/name="difficulty"[^>]*value="12"/);
  });

  it('given only the tier numbers, when a new fight is drawn, then HP stays empty for the stat block', () => {
    expect(castHtml([vey()], { openId: 'a' }, unlocked(dummyLocked))).toMatch(/name="hpMax"[^>]*value=""/);
  });

  it('given unlocked numbers, when a new fight is drawn, then the form says where the numbers came from', () => {
    expect(castHtml([vey()], { openId: 'a' }, unlocked(dummyLocked))).toContain('Filled in for a Tier 2 Standard');
  });

  it('given locked numbers, when a new fight is drawn, then nothing is filled in', () => {
    expect(castHtml([vey()], { openId: 'a' }, { tier: 2, party: [] })).toMatch(/name="difficulty"[^>]*value=""/);
  });

  it('given a fight with attack, damage and thresholds, when the card opens, then its stat line shows them', () => {
    const fight = { type: 'solo' as const, hp: { marked: 0, max: 9 }, stress: { marked: 0, max: 3 }, tier: 2 as const, attackModifier: 3, damage: '2d10+3', thresholds: { major: 9, severe: 17 } };
    expect(castHtml([vey(fight)], { openId: 'a' })).toContain('Tier 2 · Attack +3 · Damage 2d10+3 · Thresholds 9 / 17');
  });

  it('given unlocked numbers and a party, when a fighter with damage is open, then it says what a hit marks on each PC', () => {
    const fight = { type: 'solo' as const, hp: { marked: 0, max: 9 }, stress: { marked: 0, max: 3 }, damage: '9' };
    expect(castHtml([vey(fight)], { openId: 'a' }, unlocked(dummyLocked))).toContain('≈ 9 HP for Mira');
  });

  it('given locked numbers, when a fighter with damage is open, then no HP per PC is guessed', () => {
    const fight = { type: 'solo' as const, hp: { marked: 0, max: 9 }, stress: { marked: 0, max: 3 }, damage: '9' };
    expect(castHtml([vey(fight)], { openId: 'a' }, { tier: 1, party: [{ name: 'Mira', thresholds: { major: 5, severe: 9 } }] })).not.toContain('HP for Mira');
  });
});


describe('where an NPC usually is', () => {
  const mill = createPlace('m', { name: 'The mill', terrain: 'hills' }) as Place;
  const ctx = { tier: 1 as const, party: [], places: [mill] };

  it('given an NPC with a place, when the card opens, then it links to the place', () => {
    expect(castHtml([npc('a', 'Ada', { placeId: 'm' })], { openId: 'a' }, ctx)).toContain('Usually at <a href="#/places/m">The mill</a>');
  });

  it('given a place that was removed, when the card opens, then no place is shown', () => {
    expect(castHtml([npc('a', 'Ada', { placeId: 'gone' })], { openId: 'a' }, ctx)).not.toContain('Usually at');
  });

  it('given places in the campaign, when the NPC is edited, then the form preselects their place', () => {
    expect(castHtml([npc('a', 'Ada', { placeId: 'm' })], { openId: 'a', form: 'edit' }, ctx)).toContain('<option value="m" selected>The mill</option>');
  });

  it('given no places yet, when the form opens, then it asks nothing about places', () => {
    expect(castHtml([], { form: 'add' })).not.toContain('Usually at');
  });
});

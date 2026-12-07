import { describe, expect, it } from 'vitest';
import { withAdversary, type Encounter } from '../../campaign/encounters';
import { createNpc, makeFight, type Npc } from '../../campaign/npcs';
import { dummyLocked, dummyWithTypes } from '../../core/test-fixtures';
import { adjustmentLabel, budgetSummary, fightsHtml, roomFor, type FightsContext } from './view';

const fighter = (id: string, type: 'solo' | 'standard' | 'minion', extra: object = {}) =>
  makeFight(createNpc(id, { name: id, look: 'human', attitude: 'hostile' }) as Npc, { type, hpMax: 6, stressMax: 2, count: type === 'minion' ? 4 : 1, ...extra }) as Npc;
const wyrm = fighter('Wyrm', 'solo');
const guard = fighter('Guard', 'standard');
const baker = createNpc('Baker', { name: 'Baker', look: 'human', attitude: 'friendly' }) as Npc;
const ambush: Encounter = withAdversary({ id: 'e1', name: 'Ambush', tier: 1, npcIds: [] }, 'Wyrm');
const ctx = (extra: Partial<FightsContext> = {}): FightsContext => ({ npcs: [wyrm, guard, baker], partyCount: 4, sceneTier: 2, presentIds: [], ...extra });

describe('the fights list', () => {
  it('given no fights, when drawn, then it explains what a fight is for', () => {
    expect(fightsHtml([], {}, ctx())).toContain('No fights yet');
  });

  it('given the new fight form, when drawn, then the tier starts at the scene tier', () => {
    expect(fightsHtml([], { adding: true }, ctx())).toContain('<option value="2" selected>Tier 2</option>');
  });

  it('given unlocked budget numbers, when a fight is listed, then its tile says how it sits on the budget', () => {
    expect(fightsHtml([ambush], {}, ctx({ locked: dummyWithTypes }))).toContain('8 points left');
  });
});

describe('an open fight', () => {
  it('given locked numbers, when open, then the budget asks to unlock them', () => {
    expect(fightsHtml([ambush], { openId: 'e1' }, ctx())).toContain('The budget uses the rules numbers');
  });

  it('given numbers without the budget, when open, then it says the budget is not on the site yet', () => {
    expect(fightsHtml([ambush], { openId: 'e1' }, ctx({ locked: dummyLocked }))).toContain("aren't on this site yet");
  });

  it('given the budget numbers, when open, then each adversary shows its cost', () => {
    expect(fightsHtml([ambush], { openId: 'e1' }, ctx({ locked: dummyWithTypes }))).toContain('<span class="cost">5 points</span>');
  });

  it('given points left, when open, then it suggests what still fits', () => {
    expect(fightsHtml([ambush], { openId: 'e1' }, ctx({ locked: dummyWithTypes }))).toContain('Room for a Solo, or cheaper ones.');
  });

  it('given the Cast, when adding from it, then only NPCs with a fight who are not in it yet are offered', () => {
    const html = fightsHtml([ambush], { openId: 'e1' }, ctx());
    expect([html.includes('<option value="Guard">'), html.includes('<option value="Wyrm">'), html.includes('<option value="Baker">')]).toEqual([true, false, false]);
  });

  it('given everyone already in the scene, when open, then bringing them in is not offered again', () => {
    expect(fightsHtml([ambush], { openId: 'e1' }, ctx({ presentIds: ['Wyrm'] }))).toMatch(/data-bring="e1" disabled>Everyone is in the scene/);
  });

  it('given a fight with no adversaries, when open, then there is nothing to hand off', () => {
    expect(fightsHtml([{ ...ambush, npcIds: [] }], { openId: 'e1' }, ctx())).not.toContain('data-start-scene');
  });
});

describe('budget words', () => {
  const bp = dummyWithTypes.battlePoints!;

  it('given the many-Solos adjustment, when labelled, then it says from how many', () => {
    expect(adjustmentLabel('manySolos', bp)).toBe('2 or more Solos');
  });

  it('given an over-budget fight, when summed up, then it says by how much', () => {
    expect(budgetSummary({ base: 4, adjustments: [], total: 4, costs: [5], spent: 5, left: -1, status: 'over' })).toMatch(/^1 point over budget/);
  });

  it('given one point left, when suggesting, then every type that costs one point is named', () => {
    expect(roomFor(1, bp)).toBe('Room for a group of Minions, a Support or a Social.');
  });

  it('given no points left, when suggesting, then there is nothing to suggest', () => {
    expect(roomFor(0, bp)).toBe('');
  });
});

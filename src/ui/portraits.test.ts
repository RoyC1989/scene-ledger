import { describe, expect, it } from 'vitest';
import { ANCESTRIES } from '../campaign/party';
import { SHAPES, STRANGER, lookCount, nameHash, npcPortraitSvg, portraitSvg } from './portraits';

describe('portraitSvg', () => {
  it('given the same name twice, when drawn, then the portrait is the same', () => {
    expect(portraitSvg('Mira Vell', 'elf')).toBe(portraitSvg('Mira Vell', 'elf'));
  });

  it('given two similar names, when drawn, then they get different colours', () => {
    expect(nameHash('Mira') % 360).not.toBe(nameHash('Mirb') % 360);
  });

  it('given a name with markup, when drawn, then the label is escaped', () => {
    expect(portraitSvg('<b>"x"</b>', 'human')).not.toContain('<b>');
  });

  it('given the spotlight, when drawn, then it gets the warm light from above', () => {
    expect(portraitSvg('Quill', 'goblin', true)).toContain('#fff3d6');
  });

  it('given an orc, when drawn, then it has tusks and other ancestries do not', () => {
    const tuskColour = /hsl\(\d+ 30% 85%\)/;
    expect([tuskColour.test(portraitSvg('Grom', 'orc')), tuskColour.test(portraitSvg('Grom', 'dwarf'))]).toEqual([true, false]);
  });

  describe('with the PC\'s state', () => {
    const state = (hp: number, stress: number, hope: number) => ({ hp: { marked: hp, max: 6 }, stress: { marked: stress, max: 6 }, hope: { marked: hope, max: 6 } });

    it('given three Hope, when drawn, then there are three sparks', () => {
      expect(portraitSvg('Ayla', 'human', false, state(0, 0, 3)).match(/class="spark"/g)).toHaveLength(3);
    });

    it('given more Hope than fits, when drawn, then it stops at six sparks', () => {
      const lots = { ...state(0, 0, 0), hope: { marked: 9, max: 9 } };
      expect(portraitSvg('Ayla', 'human', false, lots).match(/class="spark"/g)).toHaveLength(6);
    });

    it('given HP marked, when drawn, then the background is less colourful than unhurt', () => {
      const saturation = (svg: string) => Number(/hsl\(\d+ (\d+)%/.exec(svg)?.[1]);
      expect(saturation(portraitSvg('Ayla', 'human', false, state(4, 0, 0)))).toBeLessThan(saturation(portraitSvg('Ayla', 'human', false, state(0, 0, 0))));
    });

    it('given all HP marked, when drawn, then the portrait is greyed out', () => {
      expect(portraitSvg('Ayla', 'human', false, state(6, 0, 0))).toContain('grayscale(1)');
    });

    it('given Stress, when drawn, then the edges are shaded; without Stress they are not', () => {
      const shaded = (stress: number) => portraitSvg('Ayla', 'human', false, state(0, stress, 0)).includes('#8fa3c7');
      expect([shaded(3), shaded(0)]).toEqual([true, false]);
    });
  });

  // The design language in docs/portraits.md, checked for every ancestry, including new ones.
  describe.each([...ANCESTRIES, 'stranger' as const])('the %s shape', (ancestry) => {
    const shape = ancestry === 'stranger' ? STRANGER : SHAPES[ancestry];
    const layers = [shape.body, shape.head, shape.accent?.shape ?? '', ...shape.variants.flatMap((v) => [v.back ?? '', v.front ?? ''])];

    it('given the design rules, when checked, then it has at least three hair or headgear variants', () => {
      expect(shape.variants.length).toBeGreaterThanOrEqual(3);
    });

    it('given the design rules, when checked, then every point stays inside the 48 × 48 box', () => {
      const numbers = layers.join(' ').match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
      expect(numbers.filter((n) => n < 0 || n > 48)).toEqual([]);
    });

    it('given the design rules, when checked, then the body reaches the bottom edge', () => {
      expect(shape.body).toMatch(/48/);
    });

    it('given the design rules, when drawn, then it uses no colours of its own', () => {
      expect(layers.join('')).not.toMatch(/fill=|stroke=|style=|#[0-9a-f]{3}/i);
    });
  });
});

describe('npcPortraitSvg', () => {
  const hesk = { name: 'Hesk', look: 'dwarf', attitude: 'wary' } as const;
  const firstStop = (svg: string) => /<stop offset="0" stop-color="([^"]+)"/.exec(svg)?.[1];

  it('given the same NPC twice, when drawn, then the portrait is the same', () => {
    expect(npcPortraitSvg(hesk)).toBe(npcPortraitSvg(hesk));
  });

  it('given another attitude, when drawn, then the backdrop colour changes', () => {
    expect(firstStop(npcPortraitSvg({ ...hesk, attitude: 'friendly' }))).not.toBe(firstStop(npcPortraitSvg(hesk)));
  });

  it('given hostile and friendly, when drawn, then hostile is the darker of the two', () => {
    const lightness = (svg: string) => Number(/ (\d+)%\)$/.exec(firstStop(svg) ?? '')?.[1]);
    expect(lightness(npcPortraitSvg({ ...hesk, attitude: 'hostile' }))).toBeLessThan(lightness(npcPortraitSvg({ ...hesk, attitude: 'friendly' })));
  });

  it('given a chosen look, when drawn, then each look gives a different portrait', () => {
    const looks = [0, 1, 2].map((variant) => npcPortraitSvg({ ...hesk, variant }));
    expect(new Set(looks).size).toBe(3);
  });

  it('given a horde, when drawn, then it shows three figures', () => {
    expect(npcPortraitSvg({ ...hesk, build: 'horde' }).match(/<g transform="translate/g)).toHaveLength(3);
  });

  it('given all HP marked, when drawn, then the NPC is greyed out', () => {
    expect(npcPortraitSvg({ ...hesk, state: { hp: { marked: 3, max: 3 }, stress: { marked: 0, max: 2 } } })).toContain('grayscale(1)');
  });

  it('given an NPC, when drawn, then the label names the attitude', () => {
    expect(npcPortraitSvg(hesk)).toContain('aria-label="Hesk, wary"');
  });

  it('given the hooded stranger, when counted, then it has looks to choose from like an ancestry', () => {
    expect(lookCount('stranger')).toBeGreaterThanOrEqual(3);
  });
});

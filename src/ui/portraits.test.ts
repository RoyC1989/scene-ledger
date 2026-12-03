import { describe, expect, it } from 'vitest';
import { nameHash, portraitSvg } from './portraits';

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
});

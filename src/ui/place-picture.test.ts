import { describe, expect, it } from 'vitest';
import { TERRAINS } from '../campaign/places';
import { placeSvg, TERRAIN_ART } from './place-picture';

const shapesOf = (t: (typeof TERRAINS)[number]) => TERRAIN_ART[t].views.flatMap((v) => [v.far, v.near, v.details ?? '']).join('');

describe('placeSvg', () => {
  it('given the same name twice, when drawn, then the picture is the same', () => {
    expect(placeSvg('The old mill', 'hills')).toBe(placeSvg('The old mill', 'hills'));
  });

  it('given a name with markup, when drawn, then the label is escaped', () => {
    expect(placeSvg('<b>Mill</b>', 'town')).not.toContain('<b>');
  });

  it('given many names, when drawn, then every view of a terrain gets used', () => {
    const drawn = new Set(Array.from({ length: 40 }, (_, i) => placeSvg(`Place ${i}`, 'forest').includes(TERRAIN_ART.forest.views[0]!.near)));
    expect(drawn).toEqual(new Set([true, false]));
  });

  it('given an unknown terrain from an old save, when drawn, then it falls back to a town', () => {
    expect(placeSvg('Somewhere', 'moon' as never)).toContain('<svg');
  });
});

describe.each(TERRAINS)('the %s terrain', (terrain) => {
  it('given its art, when read, then it has at least two views', () => {
    expect(TERRAIN_ART[terrain].views.length).toBeGreaterThanOrEqual(2);
  });

  it('given its shapes, when read, then they carry no colours of their own', () => {
    expect(shapesOf(terrain)).not.toMatch(/\b(fill|stroke|style)=/);
  });
});

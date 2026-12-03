import { describe, expect, it } from 'vitest';
import { hrefFor, parseRoute } from './router';

const views = ['table', 'cast', 'reference'];

describe('parseRoute', () => {
  it('given an empty hash, when parsed, then it opens the home view', () => {
    expect(parseRoute('', views)).toEqual({ id: 'table', rest: [] });
  });

  it('given a known view, when parsed, then it opens that view', () => {
    expect(parseRoute('#/cast', views).id).toBe('cast');
  });

  it('given extra parts after the view, when parsed, then they are passed on decoded', () => {
    expect(parseRoute('#/cast/old%20mira', views).rest).toEqual(['old mira']);
  });

  it('given an unknown view, when parsed, then it falls back to the home view', () => {
    expect(parseRoute('#/nope/x', views)).toEqual({ id: 'table', rest: [] });
  });
});

describe('hrefFor', () => {
  it('given a view and a part with a space, when linked, then parseRoute reads it back', () => {
    expect(parseRoute(hrefFor('cast', 'old mira'), views)).toEqual({ id: 'cast', rest: ['old mira'] });
  });
});

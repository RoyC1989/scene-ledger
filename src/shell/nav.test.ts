import { describe, expect, it } from 'vitest';
import { navHtml } from './nav';

const views = [
  { id: 'table', label: 'Table' },
  { id: 'cast', label: 'Cast' },
];

describe('navHtml', () => {
  it('given two views, when drawn, then each gets a tab linking to its route', () => {
    expect(navHtml(views, 'table')).toContain('href="#/cast"');
  });

  it('given an open view, when drawn, then only its tab is marked as the current page', () => {
    const html = navHtml(views, 'cast');
    expect(html.match(/aria-current/g)).toHaveLength(1);
    expect(html).toContain('href="#/cast" class="on" aria-current="page"');
  });
});

import { describe, expect, it } from 'vitest';
import { boxesHtml } from './party-panel';

const count = (html: string, pattern: RegExp) => html.match(pattern)?.length ?? 0;

describe('boxesHtml', () => {
  it('given 2 of 6 HP marked, when drawn, then there are six boxes and two are filled', () => {
    const html = boxesHtml('hp', { marked: 2, max: 6 });
    expect([count(html, /<i/g), count(html, /class="on"/g)]).toEqual([6, 2]);
  });

  it('given one empty slot left, when drawn, then the row warns about the last one', () => {
    expect(boxesHtml('stress', { marked: 5, max: 6 })).toContain('boxes stress last');
  });

  it('given Hope, when drawn, then the row is marked as Hope so it looks like a resource', () => {
    expect(boxesHtml('hope', { marked: 3, max: 6 })).toContain('boxes hope');
  });
});

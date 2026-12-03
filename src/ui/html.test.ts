import { describe, expect, it } from 'vitest';
import { esc } from './html';

describe('esc', () => {
  it('given text with markup and quotes, when escaped, then none of it can open a tag or attribute', () => {
    expect(esc(`<b a="1">'&`)).toBe('&#60;b a=&#34;1&#34;&#62;&#39;&#38;');
  });

  it('given plain text, when escaped, then it is unchanged', () => {
    expect(esc('The Salt Roads')).toBe('The Salt Roads');
  });
});

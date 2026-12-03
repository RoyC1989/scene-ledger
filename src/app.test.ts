import { describe, expect, it } from 'vitest';
import { appTitle } from './app';

describe('app title', () => {
  it('given the licence rules, when the title is shown, then it does not name Daggerheart', () => {
    expect(appTitle.toLowerCase()).not.toContain('daggerheart');
  });
});

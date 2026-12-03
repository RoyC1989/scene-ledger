import { describe, expect, it } from 'vitest';
import { modules } from './index';

describe('module list', () => {
  it('given the module list, when read, then the Table view comes first as home', () => {
    expect(modules[0]?.id).toBe('table');
  });

  it('given the module list, when read, then every route id is unique', () => {
    const ids = modules.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('given the module list, when read, then every route id is safe to use in a URL as is', () => {
    expect(modules.every((m) => /^[a-z]+$/.test(m.id))).toBe(true);
  });
});

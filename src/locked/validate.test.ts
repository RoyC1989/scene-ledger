import { describe, expect, it } from 'vitest';
import { dummyLocked } from '../core/test-fixtures';
import { parseLocked } from './validate';

describe('parseLocked', () => {
  it('given a complete numbers file, when parsed, then it is accepted as is', () => {
    expect(parseLocked(JSON.stringify(dummyLocked))).toEqual(dummyLocked);
  });

  it('given text that is not JSON, when parsed, then it says so', () => {
    expect(() => parseLocked('nope')).toThrow('not valid JSON');
  });

  it('given a missing tier, when parsed, then the error names the missing fields', () => {
    const { '4': _, ...tiers } = dummyLocked.tiers;
    expect(() => parseLocked(JSON.stringify({ ...dummyLocked, tiers }))).toThrow('tiers.4.levels');
  });

  it('given damage dice that are not dice, when parsed, then the field is named but not its value', () => {
    const broken = structuredClone(dummyLocked) as unknown as { tiers: { '1': { adversary: { damageDice: { low: string } } } } };
    broken.tiers['1'].adversary.damageDice.low = 'lots-of-damage';
    let message = '';
    try {
      parseLocked(JSON.stringify(broken));
    } catch (error) {
      message = (error as Error).message;
    }
    expect([message.includes('tiers.1.adversary.damageDice.low'), message.includes('lots-of-damage')]).toEqual([true, false]);
  });
});

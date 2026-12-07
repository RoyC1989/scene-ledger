import { damageDiceFor, expectedHpMarked, hpMarkedFor } from './damage';
import { formatDice, parseDice, type Dice } from './dice';
import type { DamageToHp, LockedData, Thresholds, Tier } from './locked';

/** Suggested numbers for an adversary of a type at a tier; HP and Stress only when the typical stat blocks are there. */
export interface StatBlock {
  readonly hp?: number;
  readonly stress?: number;
  readonly difficulty: number;
  readonly thresholds?: Thresholds;
  readonly attackModifier: number;
  readonly damage: string;
  /** Whether it came from the typical stat block of this type, or only from the tier's general numbers. */
  readonly fromType: boolean;
}

/**
 * The typical stat block for this type and tier. Without one (a type the SRD has no example of
 * at this tier, or no typical stat blocks at all) it falls back to the tier's general numbers,
 * with typical damage and no HP or Stress. Minions never get thresholds.
 */
export function suggestStatBlock(type: string, tier: Tier, locked: LockedData): StatBlock {
  const typical = locked.adversaryTypes?.[`${tier}`]?.[type];
  if (typical) return { ...typical, fromType: true };
  const general = locked.tiers[`${tier}`].adversary;
  return {
    difficulty: general.difficulty,
    ...(type === 'minion' ? {} : { thresholds: general.thresholds }),
    attackModifier: general.attackModifier,
    damage: formatDice(damageDiceFor(general.damageDice, 'typical')),
    fromType: false,
  };
}

/** Damage as typed on a stat block: dice like "1d10+3", or a flat number like "4". Undefined if it's neither. */
export function parseDamage(text: string): Dice | number | undefined {
  const t = text.trim();
  if (/^\d+$/.test(t)) return Number(t);
  try {
    return parseDice(t);
  } catch {
    return undefined;
  }
}

/** The average HP one hit of this damage marks on someone with these thresholds; undefined for damage that can't be read. */
export function expectedHpFrom(damage: string, thresholds: Thresholds, table: DamageToHp): number | undefined {
  const parsed = parseDamage(damage);
  if (parsed === undefined) return undefined;
  return typeof parsed === 'number' ? hpMarkedFor(parsed, thresholds, table) : expectedHpMarked(parsed, thresholds, table);
}

/** An attack modifier as written on a stat block: +3, −1. */
export function formatModifier(n: number): string {
  return n < 0 ? `−${Math.abs(n)}` : `+${n}`;
}

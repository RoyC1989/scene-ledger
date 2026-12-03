/** A dice expression of the form NdS+M, e.g. 2d10+1. */
export interface Dice {
  readonly count: number;
  readonly sides: number;
  readonly modifier: number;
}

/** A total and its chance, for every total the dice can show. */
export type Distribution = ReadonlyArray<readonly [total: number, chance: number]>;

const STANDARD_DIE_SIZES = [4, 6, 8, 10, 12, 20] as const;
const PATTERN = /^\s*(\d+)\s*d\s*(\d+)\s*(?:([+-])\s*(\d+))?\s*$/i;

export function parseDice(text: string): Dice {
  const match = PATTERN.exec(text);
  if (!match) throw new Error(`Not a dice expression: "${text}"`);
  const [, count, sides, sign, amount] = match;
  const dice = {
    count: Number(count),
    sides: Number(sides),
    modifier: amount ? Number(amount) * (sign === '-' ? -1 : 1) : 0,
  };
  if (dice.count < 1 || dice.sides < 2) throw new Error(`Not a usable dice expression: "${text}"`);
  return dice;
}

export function formatDice({ count, sides, modifier }: Dice): string {
  if (modifier === 0) return `${count}d${sides}`;
  return `${count}d${sides}${modifier > 0 ? '+' : '-'}${Math.abs(modifier)}`;
}

export function meanOf({ count, sides, modifier }: Dice): number {
  return (count * (sides + 1)) / 2 + modifier;
}

export function minOf({ count, modifier }: Dice): number {
  return count + modifier;
}

export function maxOf({ count, sides, modifier }: Dice): number {
  return count * sides + modifier;
}

/** The exact chance of every total (by convolution; fine for table-sized dice). */
export function distributionOf({ count, sides, modifier }: Dice): Distribution {
  let ways = new Map<number, number>([[0, 1]]);
  for (let die = 0; die < count; die++) {
    const next = new Map<number, number>();
    for (const [sum, n] of ways) {
      for (let face = 1; face <= sides; face++) {
        next.set(sum + face, (next.get(sum + face) ?? 0) + n);
      }
    }
    ways = next;
  }
  const outcomes = sides ** count;
  return [...ways].map(([sum, n]) => [sum + modifier, n / outcomes] as const);
}

/**
 * A dice expression halfway between two others: the average count and
 * modifier, and the standard die size that brings the mean closest to the
 * middle of the two means (the smaller die on a tie).
 */
export function middleDice(low: Dice, high: Dice): Dice {
  const count = Math.round((low.count + high.count) / 2);
  const modifier = Math.round((low.modifier + high.modifier) / 2);
  const target = (meanOf(low) + meanOf(high)) / 2;
  let best: Dice = { count, sides: STANDARD_DIE_SIZES[0], modifier };
  for (const sides of STANDARD_DIE_SIZES) {
    const candidate = { count, sides, modifier };
    if (Math.abs(meanOf(candidate) - target) < Math.abs(meanOf(best) - target)) best = candidate;
  }
  return best;
}

/** Roll the dice. `random` returns a number in [0, 1), like Math.random. */
export function rollDice({ count, sides, modifier }: Dice, random: () => number = Math.random): number {
  let total = modifier;
  for (let die = 0; die < count; die++) total += 1 + Math.floor(random() * sides);
  return total;
}

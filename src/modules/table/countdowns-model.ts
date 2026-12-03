import { createCountdown, createLinkedPair, type Countdown, type CountdownKind, type LoopMode } from '../../core/countdowns';
import { parseDice, rollDice } from '../../core/dice';

/** Plain words for each kind, as the GM picks one. */
export const KIND_LABELS: Readonly<Record<CountdownKind, string>> = {
  standard: 'Standard: down 1 on every roll',
  progress: 'Progress: towards something good, moved by results',
  consequence: 'Consequence: towards something bad, moved by results',
  longTerm: 'Long-term: down 1 on every rest',
};

export const KIND_SHORT: Readonly<Record<CountdownKind, string>> = {
  standard: 'every roll',
  progress: 'progress',
  consequence: 'consequence',
  longTerm: 'every rest',
};

export const LOOP_LABELS: Readonly<Record<LoopMode, string>> = {
  none: 'Ends at 0',
  loop: 'Starts again from the same value',
  increasing: 'Starts again, one higher each time',
  decreasing: 'Starts again, one lower each time',
};

const LOOP_SHORT: Readonly<Record<LoopMode, string>> = {
  none: '',
  loop: 'repeats',
  increasing: 'repeats, slower each time',
  decreasing: 'repeats, faster each time',
};

/** The small line under a countdown's name. */
export function describeCountdown(countdown: Countdown, chartUnlocked: boolean): string {
  const parts = [KIND_SHORT[countdown.kind]];
  if (LOOP_SHORT[countdown.loop]) parts.push(LOOP_SHORT[countdown.loop]);
  const dynamic = countdown.kind === 'progress' || countdown.kind === 'consequence';
  if (dynamic && !chartUnlocked) parts.push('tick by hand');
  if (countdown.triggers > 0 && countdown.loop !== 'none') parts.push(`reached 0 ×${countdown.triggers}`);
  return parts.join(' · ');
}

/**
 * Reads a start value: a whole number (1 or more), or dice like "1d6" for a random start,
 * rolled now. Returns undefined when it can't be read.
 */
export function readStart(text: string, random: () => number = Math.random): number | undefined {
  const trimmed = text.trim().toLowerCase();
  if (/^\d+$/.test(trimmed)) {
    const value = Number(trimmed);
    return value >= 1 ? value : undefined;
  }
  try {
    return Math.max(1, rollDice(parseDice(trimmed), random));
  } catch {
    return undefined;
  }
}

export interface CountdownForm {
  readonly name: string;
  /** A kind, or "pair": a progress countdown racing a consequence countdown. */
  readonly kind: CountdownKind | 'pair';
  readonly start: string;
  readonly loop: LoopMode;
  readonly rivalName: string;
  readonly rivalStart: string;
}

/** Builds the countdowns from the add form, or explains in plain words what's missing. */
export function countdownsFromForm(
  form: CountdownForm,
  newId: () => string,
  random: () => number = Math.random,
): { readonly countdowns: readonly Countdown[] } | { readonly error: string } {
  const name = form.name.trim();
  const start = readStart(form.start, random);
  if (!name) return { error: 'Give the countdown a name.' };
  if (start === undefined) return { error: 'Start at a whole number (1 or more) or dice like 1d6.' };
  if (form.kind !== 'pair') {
    return { countdowns: [createCountdown({ id: newId(), name, kind: form.kind, start, loop: form.loop })] };
  }
  const rivalName = form.rivalName.trim();
  const rivalStart = readStart(form.rivalStart, random);
  if (!rivalName || rivalStart === undefined) return { error: 'A pair needs a name and a start for the consequence countdown too.' };
  return {
    countdowns: createLinkedPair(newId(), { id: newId(), name, start, loop: form.loop }, { id: newId(), name: rivalName, start: rivalStart }),
  };
}

/** How much of the ring is still left, from 1 (full) to 0. */
export function ringFraction({ value, start }: Countdown): number {
  return start > 0 ? Math.min(1, Math.max(0, value / start)) : 0;
}

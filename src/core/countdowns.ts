import type { DynamicCountdownChart } from './locked';
import { OUTCOMES, type Outcome } from './outcomes';

/**
 * Countdown kinds, in our own words:
 * - standard: goes down 1 on every action roll;
 * - progress: a dynamic countdown towards something good, moved by roll outcomes;
 * - consequence: a dynamic countdown towards something bad, moved by roll outcomes;
 * - longTerm: goes down 1 on every rest instead of on rolls.
 */
export const COUNTDOWN_KINDS = ['standard', 'progress', 'consequence', 'longTerm'] as const;
export type CountdownKind = (typeof COUNTDOWN_KINDS)[number];

/**
 * What happens when it reaches 0:
 * - none: it's done;
 * - loop: it starts again from the same value;
 * - increasing / decreasing: it starts again from one more / one less (never below 1).
 */
export const LOOP_MODES = ['none', 'loop', 'increasing', 'decreasing'] as const;
export type LoopMode = (typeof LOOP_MODES)[number];

export interface Countdown {
  readonly id: string;
  readonly name: string;
  readonly kind: CountdownKind;
  readonly loop: LoopMode;
  /** The value it starts (or restarts) from. */
  readonly start: number;
  readonly value: number;
  /** How many times it has reached 0. */
  readonly triggers: number;
  /** Links a progress and a consequence countdown that race each other. */
  readonly linkId?: string;
}

/** What can move a countdown. */
export type CountdownCause = { readonly type: 'roll'; readonly outcome: Outcome } | { readonly type: 'rest' };

export interface NewCountdown {
  readonly id: string;
  readonly name: string;
  readonly kind: CountdownKind;
  /** For a randomized start, roll it first (see rollDice) and pass the result. */
  readonly start: number;
  readonly loop?: LoopMode;
  readonly linkId?: string;
}

export function createCountdown({ id, name, kind, start, loop = 'none', linkId }: NewCountdown): Countdown {
  if (!Number.isInteger(start) || start < 1) throw new Error('A countdown starts at 1 or more.');
  return { id, name, kind, loop, start, value: start, triggers: 0, ...(linkId ? { linkId } : {}) };
}

/** A progress and a consequence countdown that move on the same rolls. */
export function createLinkedPair(
  linkId: string,
  progress: Omit<NewCountdown, 'kind' | 'linkId'>,
  consequence: Omit<NewCountdown, 'kind' | 'linkId'>,
): readonly [Countdown, Countdown] {
  return [
    createCountdown({ ...progress, kind: 'progress', linkId }),
    createCountdown({ ...consequence, kind: 'consequence', linkId }),
  ];
}

/** A countdown without a loop is done once it reaches 0. */
export function isDone(countdown: Countdown): boolean {
  return countdown.loop === 'none' && countdown.value === 0;
}

/** Whether this kind needs the locked chart to move by itself. */
export function needsChart(kind: CountdownKind): boolean {
  return kind === 'progress' || kind === 'consequence';
}

/**
 * How many steps a cause moves this countdown. Dynamic countdowns read the
 * locked chart; without it they don't move by themselves (tick by hand).
 */
export function stepsFor(countdown: Countdown, cause: CountdownCause, chart?: DynamicCountdownChart): number {
  switch (countdown.kind) {
    case 'standard':
      return cause.type === 'roll' ? 1 : 0;
    case 'longTerm':
      return cause.type === 'rest' ? 1 : 0;
    case 'progress':
    case 'consequence':
      return cause.type === 'roll' && chart ? chart[countdown.kind][cause.outcome] : 0;
  }
}

function restartValue({ loop, start }: Countdown): number {
  if (loop === 'increasing') return start + 1;
  if (loop === 'decreasing') return Math.max(1, start - 1);
  return start;
}

/**
 * Move a countdown down by some steps. A looping countdown that reaches 0
 * restarts, and leftover steps carry into the new round.
 */
export function advance(countdown: Countdown, steps: number): Countdown {
  let current = countdown;
  for (let step = 0; step < steps && !isDone(current); step++) {
    const value = current.value - 1;
    if (value > 0) {
      current = { ...current, value };
    } else if (current.loop === 'none') {
      current = { ...current, value: 0, triggers: current.triggers + 1 };
    } else {
      const start = restartValue(current);
      current = { ...current, start, value: start, triggers: current.triggers + 1 };
    }
  }
  return current;
}

/** Take back one hand tick: up by 1, never above the start. Reopens a finished countdown. */
export function windBack(countdown: Countdown): Countdown {
  if (countdown.value >= countdown.start) return countdown;
  const reopened = countdown.value === 0;
  return {
    ...countdown,
    value: countdown.value + 1,
    triggers: reopened ? Math.max(0, countdown.triggers - 1) : countdown.triggers,
  };
}

export interface AdvanceResult {
  readonly countdowns: readonly Countdown[];
  /** Ids of the countdowns that reached 0 (at least once) because of this cause. */
  readonly triggered: readonly string[];
}

/** Move every countdown that responds to this cause. */
export function advanceAll(
  countdowns: readonly Countdown[],
  cause: CountdownCause,
  chart?: DynamicCountdownChart,
): AdvanceResult {
  const triggered: string[] = [];
  const next = countdowns.map((countdown) => {
    const moved = advance(countdown, stepsFor(countdown, cause, chart));
    if (moved.triggers > countdown.triggers) triggered.push(countdown.id);
    return moved;
  });
  return { countdowns: next, triggered };
}

/**
 * Whether this countdown is about to reach 0: on the next roll whatever the result, on some
 * results of the next roll, or on the next rest. Undefined when it's further off or done.
 */
export function goesOffNext(countdown: Countdown, chart?: DynamicCountdownChart): 'roll' | 'someRolls' | 'rest' | undefined {
  if (isDone(countdown)) return undefined;
  const reaches = (cause: CountdownCause) => stepsFor(countdown, cause, chart) >= countdown.value;
  const byRoll = OUTCOMES.filter((outcome) => reaches({ type: 'roll', outcome })).length;
  if (byRoll === OUTCOMES.length) return 'roll';
  if (byRoll > 0) return 'someRolls';
  return reaches({ type: 'rest' }) ? 'rest' : undefined;
}

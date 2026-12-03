import type { ConsequenceLevel } from '../../core/damage';
import type { SceneType } from '../../core/locked';
import type { Outcome } from '../../core/outcomes';
import { outcomeInfo } from '../../core/outcomes';
import type { Context, LogEntry, Scene, TableEvent } from '../../core/scene';

/** Plain words for the scene settings, for labels and pickers. */
export const CONTEXT_LABELS: Readonly<Record<Context, string>> = {
  combat: 'Combat',
  exploration: 'Exploration',
  social: 'Social',
  traversal: 'Traversal',
  event: 'Event',
};

export const SCENE_TYPE_LABELS: Readonly<Record<SceneType, string>> = {
  incidental: 'Incidental scene',
  minor: 'Minor scene',
  standard: 'Standard scene',
  major: 'Major scene',
  climactic: 'Climactic scene',
};

export const CONSEQUENCE_LABELS: Readonly<Record<ConsequenceLevel, string>> = {
  low: 'Low stakes',
  typical: 'Typical stakes',
  high: 'High stakes',
};

/** The quiet line under the scene name, e.g. "Traversal · standard scene · tier 2 · 7 rolls". */
export function sceneSummary(scene: Scene, rolls: number): string {
  const rollText = rolls === 1 ? '1 roll' : `${rolls} rolls`;
  return [CONTEXT_LABELS[scene.context], SCENE_TYPE_LABELS[scene.sceneType].toLowerCase(), `tier ${scene.tier}`, rollText].join(' · ');
}

/** The most recent roll in the log, which the consequence guide answers. */
export function lastRoll(log: readonly LogEntry[]): Outcome | undefined {
  for (let i = log.length - 1; i >= 0; i--) {
    const event = log[i]!.event;
    if (event.type === 'roll') return event.outcome;
  }
  return undefined;
}

export type Tone = 'hope' | 'fear' | 'accent' | 'muted';

export interface LogLine {
  readonly title: string;
  readonly detail?: string;
  readonly tone: Tone;
}

function rollTone(outcome: Outcome): Tone {
  if (outcome === 'critical') return 'accent';
  return outcomeInfo(outcome).withFear ? 'fear' : 'hope';
}

function line(event: TableEvent): LogLine {
  switch (event.type) {
    case 'roll':
      return { title: outcomeInfo(event.outcome).label, detail: event.note, tone: rollTone(event.outcome) };
    case 'consequence':
      return { title: 'Consequence', detail: event.text, tone: 'muted' };
    case 'fearSpent':
      return { title: event.amount === 1 ? 'Spent a Fear' : `Spent ${event.amount} Fear`, detail: event.note, tone: 'fear' };
    case 'fearGained':
      return { title: event.amount === 1 ? 'Gained a Fear' : `Gained ${event.amount} Fear`, detail: event.note, tone: 'fear' };
    case 'rest':
      return { title: 'Rest', tone: 'muted' };
    case 'countdownAdded':
      return { title: 'Countdown added', detail: event.countdowns.map((c) => c.name).join(' and '), tone: 'muted' };
    case 'countdownTicked':
      return { title: event.steps < 0 ? 'Countdown wound back' : 'Countdown ticked', tone: 'muted' };
    case 'countdownRemoved':
      return { title: 'Countdown removed', tone: 'muted' };
    case 'sceneUpdated':
      return { title: 'Scene changed', tone: 'muted' };
  }
}

/** The log as the GM reads it: newest first. */
export function logLines(log: readonly LogEntry[]): readonly LogLine[] {
  return log.map((entry) => line(entry.event)).reverse();
}

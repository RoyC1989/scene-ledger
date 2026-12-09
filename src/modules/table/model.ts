import type { Countdown } from '../../core/countdowns';
import type { ConsequenceLevel } from '../../core/damage';
import type { SceneType } from '../../core/locked';
import type { Outcome } from '../../core/outcomes';
import { outcomeInfo } from '../../core/outcomes';
import type { Context, LogEntry, RollEffects, Scene } from '../../core/scene';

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
  const at = scene.place ? [`At ${scene.place.name}`] : [];
  return [...at, CONTEXT_LABELS[scene.context], SCENE_TYPE_LABELS[scene.sceneType].toLowerCase(), `tier ${scene.tier}`, rollText].join(' · ');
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

/** " (+1 Hope, −1 Stress)" */
function effectsText(effects?: RollEffects): string {
  if (!effects) return '';
  const signed = (n: number, what: string) => `${n > 0 ? '+' : '−'}${Math.abs(n)} ${what}`;
  const parts = [effects.hope ? signed(effects.hope, 'Hope') : '', effects.stress ? signed(effects.stress, 'Stress') : ''].filter(Boolean);
  return ` (${parts.join(', ')})`;
}

function line({ event, triggered }: LogEntry, names: ReadonlyMap<string, string>): LogLine {
  const went = triggered.map((id) => names.get(id) ?? 'A countdown');
  const off = went.length ? ` · ${went.join(', ')} reached 0` : '';
  switch (event.type) {
    case 'roll':
      return { title: outcomeInfo(event.outcome).label + (event.who ? ` · ${event.who}${effectsText(event.effects)}` : '') + off, detail: event.note, tone: rollTone(event.outcome) };
    case 'consequence':
      return { title: 'Consequence', detail: event.text, tone: 'muted' };
    case 'note':
      return { title: 'Note', detail: event.text, tone: 'accent' };
    case 'fearSpent':
      return { title: event.amount === 1 ? 'Spent a Fear' : `Spent ${event.amount} Fear`, detail: event.note, tone: 'fear' };
    case 'fearGained':
      return { title: event.amount === 1 ? 'Gained a Fear' : `Gained ${event.amount} Fear`, detail: event.note, tone: 'fear' };
    case 'fearSet':
      return { title: `Fear set to ${event.value}`, tone: 'fear' };
    case 'rest':
      return { title: 'Rest' + off, tone: 'muted' };
    case 'countdownAdded':
      return { title: 'Countdown added', detail: event.countdowns.map((c) => c.name).join(' and '), tone: 'muted' };
    case 'countdownTicked':
      return { title: (event.steps < 0 ? 'Wound back' : 'Ticked') + off, detail: names.get(event.id), tone: 'muted' };
    case 'countdownRemoved':
      return { title: 'Countdown removed', detail: names.get(event.id), tone: 'muted' };
    case 'sceneUpdated':
      if (event.changes.place) return { title: `Now at ${event.changes.place.name}`, tone: 'muted' };
      return { title: 'Scene changed', tone: 'muted' };
    case 'npcJoined':
      return { title: `${event.name} joined the scene`, tone: 'muted' };
    case 'npcLeft':
      return { title: `${event.name} left the scene`, tone: 'muted' };
  }
}

/**
 * The log as the GM reads it: newest first. `known` names countdowns that came from
 * an earlier scene; the ones added in this scene are read from the log itself.
 */
export function logLines(log: readonly LogEntry[], known: readonly Countdown[] = []): readonly LogLine[] {
  const names = new Map(known.map((c) => [c.id, c.name]));
  for (const { event } of log) if (event.type === 'countdownAdded') for (const c of event.countdowns) names.set(c.id, c.name);
  return log.map((entry) => line(entry, names)).reverse();
}

/**
 * A few ideas out of a longer list, going round: `start` moves on with every roll (and every
 * "Other ideas"), so the GM doesn't see the same two lines all evening.
 */
export function pickIdeas<T>(ideas: readonly T[], start: number, count: number): readonly T[] {
  if (ideas.length <= count) return ideas;
  return Array.from({ length: count }, (_, i) => ideas[(start + i) % ideas.length]!);
}

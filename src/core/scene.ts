import type { Countdown } from './countdowns';
import { advance, advanceAll, windBack } from './countdowns';
import type { ConsequenceLevel } from './damage';
import type { FearPool } from './fear';
import { gainFear, setFear, spendFear } from './fear';
import type { DynamicCountdownChart, SceneType, Tier } from './locked';
import type { Outcome } from './outcomes';
import { OUTCOMES, gainsFear } from './outcomes';

/** Where the scene happens: a fight, or one of the environment types. */
export const CONTEXTS = ['combat', 'exploration', 'social', 'traversal', 'event'] as const;
export type Context = (typeof CONTEXTS)[number];

/** Where a scene happens: a place by id, and its name as it was then, for the log and the recap. */
export interface ScenePlace {
  readonly id: string;
  readonly name: string;
}

export interface Scene {
  readonly name: string;
  readonly consequenceLevel: ConsequenceLevel;
  readonly sceneType: SceneType;
  readonly context: Context;
  readonly tier: Tier;
  /** Where it happens. Null (not just missing) when a change takes the place away, so the change survives an export. */
  readonly place?: ScenePlace | null;
}

/** Whether two scenes happen at the same place (or both nowhere in particular). */
export const samePlace = (a: Scene['place'], b: Scene['place']): boolean => (a?.id ?? null) === (b?.id ?? null);

/** The scene's settings that differ from `before`, for a `sceneUpdated` event. */
export function sceneChanges(before: Scene, after: Scene): Partial<Scene> {
  const keys = Object.keys(after) as (keyof Scene)[];
  const changed = keys.filter((k) => (k === 'place' ? !samePlace(before.place, after.place) : before[k] !== after[k]));
  return Object.fromEntries(changed.map((k) => [k, k === 'place' ? (after.place ?? null) : after[k]]));
}

/** Everything that can happen at the table. The table state is these events replayed. */
export type TableEvent =
  | {
      readonly type: 'roll';
      readonly outcome: Outcome;
      readonly note?: string;
      /** The PC in the spotlight when the roll was logged, by name as it was then. */
      readonly who?: string;
      /** What the roll did to that PC's tracks, so undo can put it back. */
      readonly effects?: RollEffects;
    }
  | { readonly type: 'consequence'; readonly text: string }
  /** Something worth remembering that isn't a roll: "they found the key". */
  | { readonly type: 'note'; readonly text: string }
  | { readonly type: 'fearSpent'; readonly amount: number; readonly note?: string }
  | { readonly type: 'fearGained'; readonly amount: number; readonly note?: string }
  /** The GM sets the pool straight, e.g. to carry Fear over from paper notes. */
  | { readonly type: 'fearSet'; readonly value: number }
  | { readonly type: 'rest' }
  | { readonly type: 'countdownAdded'; readonly countdowns: readonly Countdown[] }
  | { readonly type: 'countdownTicked'; readonly id: string; readonly steps: number }
  | { readonly type: 'countdownRemoved'; readonly id: string }
  | { readonly type: 'sceneUpdated'; readonly changes: Partial<Scene> }
  /** An NPC from the Cast steps into the scene, or out of it; the name is kept as it was then, for the log and recap. */
  | { readonly type: 'npcJoined'; readonly id: string; readonly name: string }
  | { readonly type: 'npcLeft'; readonly id: string; readonly name: string };

/** Track changes a roll made on a PC: a Hope for a roll with Hope, a Stress cleared on a Critical. */
export interface RollEffects {
  readonly pcId: string;
  readonly hope?: number;
  readonly stress?: number;
}

export interface LogEntry {
  readonly event: TableEvent;
  /** Ids of countdowns that reached 0 because of this event. */
  readonly triggered: readonly string[];
}

export interface TableState {
  readonly scene: Scene;
  readonly fear: FearPool;
  /** Fear spent in this scene, for the budget. */
  readonly fearSpent: number;
  readonly countdowns: readonly Countdown[];
  readonly log: readonly LogEntry[];
  /** NPCs in the scene now. Missing in saves from before NPCs could join a scene: read it as none. */
  readonly present?: readonly ScenePresence[];
}

/** An NPC in the scene, by id, with the name they had when they joined. */
export interface ScenePresence {
  readonly id: string;
  readonly name: string;
}

/** The rules the events are played with. The chart is missing while the numbers are locked. */
export interface TableRules {
  readonly chart?: DynamicCountdownChart;
  /** The Fear cap, also from the locked numbers. */
  readonly fearMax?: number;
}

export function startTable(scene: Scene, fear: FearPool): TableState {
  return { scene, fear, fearSpent: 0, countdowns: [], log: [] };
}

/**
 * Begin the next scene: Fear carries over, long-term countdowns stay,
 * everything else belongs to the old scene.
 */
export function nextScene(state: TableState, scene: Scene): TableState {
  return {
    ...startTable(scene, state.fear),
    countdowns: state.countdowns.filter((countdown) => countdown.kind === 'longTerm'),
  };
}

function logged(state: TableState, event: TableEvent, triggered: readonly string[] = []): TableState {
  return { ...state, log: [...state.log, { event, triggered }] };
}

export function applyEvent(state: TableState, event: TableEvent, rules: TableRules = {}): TableState {
  switch (event.type) {
    case 'roll': {
      const { countdowns, triggered } = advanceAll(state.countdowns, { type: 'roll', outcome: event.outcome }, rules.chart);
      const fear = gainsFear(event.outcome) ? gainFear(state.fear) : state.fear;
      return logged({ ...state, fear, countdowns }, event, triggered);
    }
    case 'rest': {
      const { countdowns, triggered } = advanceAll(state.countdowns, { type: 'rest' }, rules.chart);
      return logged({ ...state, countdowns }, event, triggered);
    }
    case 'fearSpent': {
      const fear = spendFear(state.fear, event.amount);
      const spent = state.fear.value - fear.value;
      return logged({ ...state, fear, fearSpent: state.fearSpent + spent }, event);
    }
    case 'fearGained':
      return logged({ ...state, fear: gainFear(state.fear, event.amount) }, event);
    case 'fearSet':
      return logged({ ...state, fear: setFear(state.fear, event.value) }, event);
    case 'consequence':
    case 'note':
      return logged(state, event);
    case 'countdownAdded':
      return logged({ ...state, countdowns: [...state.countdowns, ...event.countdowns] }, event);
    case 'countdownTicked': {
      const triggered: string[] = [];
      const countdowns = state.countdowns.map((countdown) => {
        if (countdown.id !== event.id) return countdown;
        if (event.steps < 0) return Array.from({ length: -event.steps }).reduce<Countdown>(windBack, countdown);
        const moved = advance(countdown, event.steps);
        if (moved.triggers > countdown.triggers) triggered.push(countdown.id);
        return moved;
      });
      return logged({ ...state, countdowns }, event, triggered);
    }
    case 'countdownRemoved':
      return logged({ ...state, countdowns: state.countdowns.filter((c) => c.id !== event.id) }, event);
    case 'sceneUpdated':
      return logged({ ...state, scene: { ...state.scene, ...event.changes } }, event);
    case 'npcJoined': {
      const present = state.present ?? [];
      return logged({ ...state, present: present.some((p) => p.id === event.id) ? present : [...present, { id: event.id, name: event.name }] }, event);
    }
    case 'npcLeft':
      return logged({ ...state, present: (state.present ?? []).filter((p) => p.id !== event.id) }, event);
  }
}

export function replay(start: TableState, events: readonly TableEvent[], rules: TableRules = {}): TableState {
  const capped = rules.fearMax === undefined ? start : { ...start, fear: setFear({ ...start.fear, max: rules.fearMax }, start.fear.value) };
  return events.reduce((state, event) => applyEvent(state, event, rules), capped);
}

/** Undo the last event by replaying all but the last one from the scene's start. */
export function undoLast(start: TableState, current: TableState, rules: TableRules = {}): TableState {
  const events = current.log.slice(start.log.length, -1).map((entry) => entry.event);
  return replay(start, events, rules);
}

export function rollCounts(log: readonly LogEntry[]): Readonly<Record<Outcome, number>> {
  const counts = Object.fromEntries(OUTCOMES.map((outcome) => [outcome, 0])) as Record<Outcome, number>;
  for (const { event } of log) if (event.type === 'roll') counts[event.outcome] += 1;
  return counts;
}

/** The GM's own words on an event, if it can carry them: a roll's or Fear's note, or a consequence. */
export function eventText(event: TableEvent): string | undefined {
  if (event.type === 'consequence' || event.type === 'note') return event.text;
  if (event.type === 'roll' || event.type === 'fearSpent' || event.type === 'fearGained') return event.note ?? '';
  return undefined;
}

/** The event with new words. An empty note on a roll is dropped; a consequence or note keeps its text if the new one is empty. */
export function withText(event: TableEvent, text: string): TableEvent {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (eventText(event) === clean) return event;
  if (event.type === 'consequence' || event.type === 'note') return clean ? { ...event, text: clean } : event;
  if (event.type === 'roll' || event.type === 'fearSpent' || event.type === 'fearGained') {
    const { note: _old, ...rest } = event;
    return clean ? { ...rest, note: clean } : rest;
  }
  return event;
}

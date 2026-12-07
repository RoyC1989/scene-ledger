import type { Campaign, PastScene } from '../../campaign/campaign';
import type { Pc } from '../../campaign/party';
import { fearBudgetFor } from '../../core/fear';
import type { LockedData } from '../../core/locked';
import { OUTCOMES, outcomeInfo } from '../../core/outcomes';
import type { LogEntry, TableRules } from '../../core/scene';
import { replay, rollCounts } from '../../core/scene';
import { CONSEQUENCE_LABELS, logLines, sceneSummary, type LogLine } from '../table/model';

/** A scene to recap: a past one from the history, or the one still going on. */
export type SceneRecord = Pick<PastScene, 'session' | 'start' | 'events' | 'party'> & {
  readonly id: string;
  readonly endedAt?: string;
  readonly note?: string;
};

/** What a recap says, before it becomes Markdown or HTML. */
export interface Recap {
  readonly id: string;
  readonly session: number;
  readonly title: string;
  /** e.g. "Traversal · standard scene · tier 2 · 7 rolls · typical stakes" */
  readonly summary: string;
  readonly ongoing: boolean;
  readonly endedAt?: string;
  /** e.g. "2 Success with Hope, 1 Failure with Fear"; empty without rolls. */
  readonly rolls: string;
  readonly fear: { readonly gained: number; readonly spent: number; readonly budget?: readonly [number, number] };
  readonly countdownsDone: readonly string[];
  readonly party: readonly string[];
  /** NPCs who were in the scene at some point, in the order they came in. */
  readonly cast: readonly string[];
  readonly happened: readonly LogLine[];
  readonly note?: string;
}

/** The current scene as a record, so it can be recapped like a past one. */
export function currentRecord(campaign: Campaign): SceneRecord {
  return { id: 'current', session: campaign.session, start: campaign.sceneStart, events: campaign.events, party: campaign.party };
}

function rollsText(log: readonly LogEntry[]): string {
  const counts = rollCounts(log);
  return OUTCOMES.filter((o) => counts[o] > 0)
    .map((o) => `${counts[o]} ${outcomeInfo(o).label}`)
    .join(', ');
}

/** Housekeeping the recap leaves out: scene edits, removed countdowns and ticks that set nothing off. */
function worthTelling({ event, triggered }: LogEntry): boolean {
  if (event.type === 'sceneUpdated' || event.type === 'countdownRemoved') return false;
  return event.type !== 'countdownTicked' || triggered.length > 0;
}

/** "Mira (HP 2/6, Stress 1/6, Hope 3/6; Hidden)" */
export function pcLine(pc: Pc): string {
  const tracks = `HP ${pc.hp.marked}/${pc.hp.max}, Stress ${pc.stress.marked}/${pc.stress.max}, Hope ${pc.hope.marked}/${pc.hope.max}`;
  return `${pc.name} (${tracks}${pc.conditions.length ? `; ${pc.conditions.join(', ')}` : ''})`;
}

/** Everyone who was in the scene: there at the start, or joined later. Each name once. */
function whoWasThere(start: SceneRecord['start'], log: readonly LogEntry[]): readonly string[] {
  const names = new Map((start.present ?? []).map((p) => [p.id, p.name]));
  for (const { event } of log) if (event.type === 'npcJoined' && !names.has(event.id)) names.set(event.id, event.name);
  return [...names.values()];
}

export function recapOf(record: SceneRecord, rules: TableRules = {}, locked?: LockedData): Recap {
  const end = replay(record.start, record.events, rules);
  const log = end.log;
  const rolls = log.filter((e) => e.event.type === 'roll').length;
  const names = new Map([...record.start.countdowns, ...end.countdowns].map((c) => [c.id, c.name]));
  for (const { event } of log) if (event.type === 'countdownAdded') for (const c of event.countdowns) names.set(c.id, c.name);
  const done = [...new Set(log.flatMap((e) => e.triggered))].map((id) => names.get(id) ?? 'A countdown');
  const lines = logLines(log, record.start.countdowns).toReversed();
  const budget = fearBudgetFor(end.scene.sceneType, locked);
  return {
    id: record.id,
    session: record.session,
    title: end.scene.name,
    summary: `${sceneSummary(end.scene, rolls)} · ${CONSEQUENCE_LABELS[end.scene.consequenceLevel].toLowerCase()}`,
    ongoing: !record.endedAt,
    ...(record.endedAt ? { endedAt: record.endedAt } : {}),
    rolls: rollsText(log),
    fear: { gained: end.fear.value - record.start.fear.value + (end.fearSpent - record.start.fearSpent), spent: end.fearSpent - record.start.fearSpent, ...(budget ? { budget } : {}) },
    countdownsDone: done,
    party: record.party.map(pcLine),
    cast: whoWasThere(record.start, log),
    happened: lines.filter((_, i) => worthTelling(log[i]!)),
    ...(record.note ? { note: record.note } : {}),
  };
}

function fearText({ gained, spent, budget }: Recap['fear']): string {
  return `gained ${gained}, spent ${spent}${budget ? ` (budget ${budget[0]}–${budget[1]})` : ''}`;
}

/** Plain text for Markdown: no line breaks, and nothing that turns into formatting by accident. */
const md = (text: string) => text.replace(/\s+/g, ' ').replace(/([\\`*_[\]<>#|])/g, '\\$1').trim();

/** The scene as Markdown, to paste into session notes. `level` is the heading level of its title. */
export function recapMarkdown(recap: Recap, level = 2): string {
  const h = '#'.repeat(level);
  const facts = [
    recap.rolls && `- **Rolls:** ${md(recap.rolls)}`,
    `- **Fear:** ${fearText(recap.fear)}`,
    recap.countdownsDone.length > 0 && `- **Countdowns that reached 0:** ${recap.countdownsDone.map(md).join(', ')}`,
    recap.party.length > 0 && `- **Party ${recap.ongoing ? 'now' : 'at the end'}:** ${recap.party.map(md).join('; ')}`,
    recap.cast.length > 0 && `- **Who was there:** ${recap.cast.map(md).join(', ')}`,
  ].filter(Boolean);
  const happened = recap.happened.map((l) => `- ${md(l.title)}${l.detail ? `: ${md(l.detail)}` : ''}`);
  return [
    `${h} ${md(recap.title)}${recap.ongoing ? ' (still going on)' : ''}`,
    '',
    `*${md(recap.summary)}*`,
    '',
    ...facts,
    ...(recap.note ? ['', `> ${md(recap.note)}`] : []),
    ...(happened.length ? ['', `${h}# What happened`, '', ...happened] : []),
  ].join('\n');
}

/** Every scene of a session, in the order they were played. */
export function sessionMarkdown(campaignName: string, session: number, recaps: readonly Recap[]): string {
  const scenes = recaps.length ? recaps.map((r) => recapMarkdown(r, 2)).join('\n\n') : '*No scenes kept for this session.*';
  return `# ${md(campaignName)}, session ${session}\n\n${scenes}\n`;
}

export interface SessionGroup {
  readonly session: number;
  /** Oldest first, the scene still going on last. */
  readonly scenes: readonly SceneRecord[];
}

/** Past scenes and the current one, grouped by session, newest session first. */
export function sessionsOf(campaign: Campaign): readonly SessionGroup[] {
  const records: SceneRecord[] = [...campaign.scenes];
  if (campaign.events.length > 0) records.push(currentRecord(campaign));
  const bySession = new Map<number, SceneRecord[]>();
  for (const r of records) bySession.set(r.session, [...(bySession.get(r.session) ?? []), r]);
  if (!bySession.has(campaign.session)) bySession.set(campaign.session, []);
  return [...bySession.entries()].sort(([a], [b]) => b - a).map(([session, scenes]) => ({ session, scenes }));
}

import type { RollEffects, Scene, ScenePresence, TableEvent, TableRules, TableState } from '../core/scene';
import { nextScene, replay, startTable, withText } from '../core/scene';
import { outcomeInfo, type Outcome } from '../core/outcomes';
import type { Encounter } from './encounters';
import type { Npc } from './npcs';
import type { Place } from './places';
import { mark, type Pc } from './party';

/**
 * A finished scene, kept for the recap: how it started, everything that happened in it,
 * and the party as it was at the end. Its table state is `replay(start, events)`.
 */
export interface PastScene {
  readonly id: string;
  /** The session it was played in. */
  readonly session: number;
  readonly start: TableState;
  readonly events: readonly TableEvent[];
  /** The party when the scene ended: who was there, and how they were doing. */
  readonly party: readonly Pc[];
  readonly endedAt: string;
  /** The GM's own few lines about the scene. */
  readonly note?: string;
}

/**
 * A campaign: the top-level save, one per group. It holds the current scene (its start
 * state plus the events since, so undo is just dropping the last event), the scenes
 * played before it, and the party.
 * Threads join it in a later step: bump CAMPAIGN_VERSION and extend `upgrade`.
 */
export interface Campaign {
  readonly id: string;
  readonly name: string;
  readonly session: number;
  readonly sceneStart: TableState;
  readonly events: readonly TableEvent[];
  readonly party: readonly Pc[];
  /** The people the party meets (the Cast view), oldest first. */
  readonly npcs: readonly Npc[];
  /** Finished scenes, oldest first. */
  readonly scenes: readonly PastScene[];
  /** Fights put together in the Fights view, oldest first. */
  readonly encounters: readonly Encounter[];
  /** The places the party goes (the Places view), oldest first. */
  readonly places: readonly Place[];
  /** The PC in the spotlight, if any. */
  readonly spotlightId?: string;
  readonly createdAt: string;
  readonly updatedAt: string;
  /** When this campaign was last exported, for the backup reminder. */
  readonly lastExportAt?: string;
  /** The GM closed the first-run checklist. */
  readonly setupHidden?: boolean;
}

export const CAMPAIGN_FORMAT = 'scene-ledger/campaign';
export const CAMPAIGN_VERSION = 6;
/** After this many days without an export, the app suggests one. */
export const BACKUP_AFTER_DAYS = 7;

export const firstScene: Scene = {
  name: 'Opening scene',
  consequenceLevel: 'typical',
  sceneType: 'standard',
  context: 'exploration',
  tier: 1,
};

export function newCampaign(id: string, name: string, now: Date): Campaign {
  const at = now.toISOString();
  return { id, name: name.trim() || 'New campaign', session: 1, sceneStart: startTable(firstScene, { value: 0 }), events: [], party: [], npcs: [], scenes: [], encounters: [], places: [], createdAt: at, updatedAt: at };
}

function touched(campaign: Campaign, now: Date, changes: Partial<Campaign>): Campaign {
  return { ...campaign, ...changes, updatedAt: now.toISOString() };
}

export function currentTable(campaign: Campaign, rules: TableRules = {}): TableState {
  return replay(campaign.sceneStart, campaign.events, rules);
}

export function addEvent(campaign: Campaign, event: TableEvent, now: Date): Campaign {
  return touched(campaign, now, { events: [...campaign.events, event] });
}

/** Drops the last event of the scene. Does nothing at the start of a scene. */
export function undo(campaign: Campaign, now: Date): Campaign {
  if (campaign.events.length === 0) return campaign;
  return touched(withoutEffects(campaign, campaign.events.at(-1)), now, { events: campaign.events.slice(0, -1) });
}

/** The PC in the spotlight, if any. */
export function spotlit(campaign: Campaign): Pc | undefined {
  return campaign.party.find((pc) => pc.id === campaign.spotlightId);
}

/** What a roll does to the PC who made it: a roll with Hope gives a Hope, and a Critical also clears a Stress. */
function rollEffects(pc: Pc, outcome: Outcome): { readonly pc: Pc; readonly effects?: RollEffects } {
  let after = pc;
  if (!outcomeInfo(outcome).withFear) after = mark(after, 'hope', 1);
  if (outcome === 'critical') after = mark(after, 'stress', -1);
  const hope = after.hope.marked - pc.hope.marked;
  const stress = after.stress.marked - pc.stress.marked;
  if (!hope && !stress) return { pc };
  return { pc: after, effects: { pcId: pc.id, ...(hope ? { hope } : {}), ...(stress ? { stress } : {}) } };
}

/**
 * Logs a roll, for the PC in the spotlight if there is one: their name goes on the roll, and
 * the roll's effects on their tracks are applied and remembered (only what really changed).
 */
export function logRoll(campaign: Campaign, outcome: Outcome, note: string, now: Date): Campaign {
  const text = note.trim();
  const pc = spotlit(campaign);
  const done = pc ? rollEffects(pc, outcome) : undefined;
  const event: TableEvent = { type: 'roll', outcome, ...(text ? { note: text } : {}), ...(pc ? { who: pc.name } : {}), ...(done?.effects ? { effects: done.effects } : {}) };
  const played = addEvent(campaign, event, now);
  return done?.effects ? touched(played, now, { party: played.party.map((p) => (p.id === pc!.id ? done.pc : p)) }) : played;
}

/** Takes back what an event did to a PC's tracks, when the event itself is undone or taken out. */
function withoutEffects(campaign: Campaign, event: TableEvent | undefined): Campaign {
  if (event?.type !== 'roll' || !event.effects) return campaign;
  const { pcId, hope = 0, stress = 0 } = event.effects;
  return { ...campaign, party: campaign.party.map((p) => (p.id === pcId ? mark(mark(p, 'hope', -hope), 'stress', -stress) : p)) };
}

/** Changes the words on one event of the current scene (see `withText`). */
export function editEvent(campaign: Campaign, index: number, text: string, now: Date): Campaign {
  const event = campaign.events[index];
  if (!event) return campaign;
  const edited = withText(event, text);
  if (edited === event) return campaign;
  return touched(campaign, now, { events: campaign.events.with(index, edited) });
}

/** Takes one event out of the current scene; the scene is replayed without it. */
export function deleteEvent(campaign: Campaign, index: number, now: Date): Campaign {
  if (!campaign.events[index]) return campaign;
  return touched(withoutEffects(campaign, campaign.events[index]), now, { events: campaign.events.toSpliced(index, 1) });
}

/** The current scene as a finished one, or nothing if nothing happened in it. */
function archived(campaign: Campaign, now: Date): readonly PastScene[] {
  if (campaign.events.length === 0) return campaign.scenes;
  const ids = new Set(campaign.scenes.map((s) => s.id));
  let id = `scene-${now.getTime()}`;
  while (ids.has(id)) id += '+';
  const past: PastScene = { id, session: campaign.session, start: campaign.sceneStart, events: campaign.events, party: campaign.party, endedAt: now.toISOString() };
  return [...campaign.scenes, past];
}

/**
 * Closes the current scene and files it in the history: Fear and long-term countdowns
 * carry over into the new one. A scene where nothing was logged isn't kept.
 */
export function startNextScene(campaign: Campaign, scene: Scene, now: Date, rules: TableRules = {}): Campaign {
  return touched(campaign, now, { sceneStart: nextScene(currentTable(campaign, rules), scene), events: [], scenes: archived(campaign, now) });
}

export function renameCampaign(campaign: Campaign, name: string, now: Date): Campaign {
  return name.trim() ? touched(campaign, now, { name: name.trim() }) : campaign;
}

/**
 * Starts the next session. If the current scene has events, its part so far is filed
 * under the old session and the scene goes on as it was (same countdowns, Fear and
 * budget), so every kept scene belongs to exactly one session.
 */
export function startNextSession(campaign: Campaign, now: Date, rules: TableRules = {}): Campaign {
  if (campaign.events.length === 0) return touched(campaign, now, { session: campaign.session + 1 });
  const goingOn = { ...currentTable(campaign, rules), log: [] };
  return touched(campaign, now, { session: campaign.session + 1, sceneStart: goingOn, events: [], scenes: archived(campaign, now) });
}

/** Changes the GM's note on a past scene; an empty note removes it. */
export function notePastScene(campaign: Campaign, id: string, note: string, now: Date): Campaign {
  const text = note.trim();
  const scenes = campaign.scenes.map((s) => {
    if (s.id !== id) return s;
    const { note: _old, ...rest } = s;
    return text ? { ...rest, note: text } : rest;
  });
  return touched(campaign, now, { scenes });
}

export function deletePastScene(campaign: Campaign, id: string, now: Date): Campaign {
  return touched(campaign, now, { scenes: campaign.scenes.filter((s) => s.id !== id) });
}

export function isBackupDue(campaign: Campaign, now: Date): boolean {
  const since = Date.parse(campaign.lastExportAt ?? campaign.createdAt);
  return now.getTime() - since >= BACKUP_AFTER_DAYS * 24 * 60 * 60 * 1000 && campaign.updatedAt > (campaign.lastExportAt ?? '');
}

/** Party changes: replace the PC with this id (or remove it with `undefined`). */
export function updateParty(campaign: Campaign, id: string, update: (pc: Pc) => Pc | undefined, now: Date): Campaign {
  const party = campaign.party.flatMap((pc) => (pc.id === id ? (update(pc) ?? []) : [pc]));
  const spotlightId = party.some((pc) => pc.id === campaign.spotlightId) ? campaign.spotlightId : undefined;
  const { spotlightId: _old, ...rest } = campaign;
  return touched({ ...rest, ...(spotlightId ? { spotlightId } : {}) } as Campaign, now, { party });
}

export function addPc(campaign: Campaign, pc: Pc, now: Date): Campaign {
  return touched(campaign, now, { party: [...campaign.party, pc] });
}

export function addNpc(campaign: Campaign, npc: Npc, now: Date): Campaign {
  return touched(campaign, now, { npcs: [...campaign.npcs, npc] });
}

/** Cast changes: replace the NPC with this id (or remove it with `undefined`). */
export function updateNpc(campaign: Campaign, id: string, update: (npc: Npc) => Npc | undefined, now: Date): Campaign {
  return touched(campaign, now, { npcs: campaign.npcs.flatMap((npc) => (npc.id === id ? (update(npc) ?? []) : [npc])) });
}

export function addEncounter(campaign: Campaign, encounter: Encounter, now: Date): Campaign {
  return touched(campaign, now, { encounters: [...campaign.encounters, encounter] });
}

/** Changes one fight; an update that returns undefined removes it. */
export function updateEncounter(campaign: Campaign, id: string, update: (e: Encounter) => Encounter | undefined, now: Date): Campaign {
  const encounters = campaign.encounters.flatMap((e) => (e.id === id ? (update(e) ?? []) : [e]));
  return touched(campaign, now, { encounters });
}

export function addPlace(campaign: Campaign, place: Place, now: Date): Campaign {
  return touched(campaign, now, { places: [...campaign.places, place] });
}

/** Changes one place; an update that returns undefined removes it. */
export function updatePlace(campaign: Campaign, id: string, update: (p: Place) => Place | undefined, now: Date): Campaign {
  return touched(campaign, now, { places: campaign.places.flatMap((p) => (p.id === id ? (update(p) ?? []) : [p])) });
}

/** The NPCs in the current scene (by id and the name they joined with). */
export function presentNpcs(campaign: Campaign, rules: TableRules = {}): readonly ScenePresence[] {
  return currentTable(campaign, rules).present ?? [];
}

/** Brings an NPC into the current scene; logged, so undo and the recap know. Does nothing if they're already there. */
export function joinScene(campaign: Campaign, npc: Npc, now: Date): Campaign {
  if (presentNpcs(campaign).some((p) => p.id === npc.id)) return campaign;
  return addEvent(campaign, { type: 'npcJoined', id: npc.id, name: npc.name }, now);
}

export function leaveScene(campaign: Campaign, id: string, now: Date): Campaign {
  const here = presentNpcs(campaign).find((p) => p.id === id);
  return here ? addEvent(campaign, { type: 'npcLeft', id, name: here.name }, now) : campaign;
}

/** Puts a PC in the spotlight, or takes it away if they already have it. */
export function toggleSpotlight(campaign: Campaign, id: string, now: Date): Campaign {
  const { spotlightId, ...rest } = campaign;
  return touched(rest as Campaign, now, spotlightId === id ? {} : { spotlightId: id });
}

/** Brings a campaign saved by an older version up to date. */
export function upgrade(saved: Campaign): Campaign {
  return { ...saved, party: saved.party ?? [], npcs: saved.npcs ?? [], scenes: saved.scenes ?? [], encounters: saved.encounters ?? [], places: saved.places ?? [] };
}

export function markExported(campaign: Campaign, now: Date): Campaign {
  return { ...campaign, lastExportAt: now.toISOString() };
}

/** The export file: the campaign wrapped with a format tag and version, as pretty JSON. */
export function exportCampaign(campaign: Campaign): string {
  return JSON.stringify({ format: CAMPAIGN_FORMAT, version: CAMPAIGN_VERSION, campaign }, null, 2);
}

export function exportFileName(campaign: Campaign, now: Date): string {
  const slug = campaign.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'campaign';
  return `scene-ledger-${slug}-${now.toISOString().slice(0, 10)}.json`;
}

/** Reads an export file. Throws an Error with a message fit to show the GM. */
export function importCampaign(text: string): Campaign {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    throw new Error("This file isn't a Scene Ledger export (it isn't JSON).");
  }
  const { format, version, campaign } = (file ?? {}) as { format?: unknown; version?: unknown; campaign?: Partial<Campaign> };
  if (format !== CAMPAIGN_FORMAT) throw new Error("This file isn't a Scene Ledger campaign export.");
  if (typeof version !== 'number' || version > CAMPAIGN_VERSION) {
    throw new Error('This export comes from a newer version of Scene Ledger. Reload the app and try again.');
  }
  const looksRight =
    campaign &&
    typeof campaign.id === 'string' &&
    typeof campaign.name === 'string' &&
    typeof campaign.session === 'number' &&
    typeof campaign.sceneStart?.scene?.name === 'string' &&
    Array.isArray(campaign.events);
  if (!looksRight) throw new Error('This export is damaged: parts of the campaign are missing.');
  return upgrade(campaign as Campaign);
}

/**
 * What importing a file means next to what's on the device: a campaign the device doesn't have,
 * a newer copy of one it has (it replaces it), or an older copy (the GM should decide).
 */
export function importChoice(onDevice: Campaign | undefined, file: Campaign): 'new' | 'replacesOlder' | 'deviceIsNewer' {
  if (!onDevice) return 'new';
  return onDevice.updatedAt > file.updatedAt ? 'deviceIsNewer' : 'replacesOlder';
}

/** The file's campaign as a separate one, next to the copy already on the device. */
export function asCopy(file: Campaign, id: string, now: Date): Campaign {
  return touched(file, now, { id, name: `${file.name} (from file)` });
}

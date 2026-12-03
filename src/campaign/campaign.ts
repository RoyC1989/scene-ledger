import type { Scene, TableEvent, TableRules, TableState } from '../core/scene';
import { nextScene, replay, startTable } from '../core/scene';

/**
 * A campaign: the top-level save, one per group. For now it holds the current scene
 * (its start state plus the events since), so undo is just dropping the last event.
 * The party, NPCs, places and threads join it in later steps (bump CAMPAIGN_VERSION then).
 */
export interface Campaign {
  readonly id: string;
  readonly name: string;
  readonly session: number;
  readonly sceneStart: TableState;
  readonly events: readonly TableEvent[];
  readonly createdAt: string;
  readonly updatedAt: string;
  /** When this campaign was last exported, for the backup reminder. */
  readonly lastExportAt?: string;
}

export const CAMPAIGN_FORMAT = 'scene-ledger/campaign';
export const CAMPAIGN_VERSION = 1;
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
  return { id, name: name.trim() || 'New campaign', session: 1, sceneStart: startTable(firstScene, { value: 0 }), events: [], createdAt: at, updatedAt: at };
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
  return touched(campaign, now, { events: campaign.events.slice(0, -1) });
}

/** Closes the current scene: Fear and long-term countdowns carry over into the new one. */
export function startNextScene(campaign: Campaign, scene: Scene, now: Date, rules: TableRules = {}): Campaign {
  return touched(campaign, now, { sceneStart: nextScene(currentTable(campaign, rules), scene), events: [] });
}

export function renameCampaign(campaign: Campaign, name: string, now: Date): Campaign {
  return name.trim() ? touched(campaign, now, { name: name.trim() }) : campaign;
}

export function startNextSession(campaign: Campaign, now: Date): Campaign {
  return touched(campaign, now, { session: campaign.session + 1 });
}

export function isBackupDue(campaign: Campaign, now: Date): boolean {
  const since = Date.parse(campaign.lastExportAt ?? campaign.createdAt);
  return now.getTime() - since >= BACKUP_AFTER_DAYS * 24 * 60 * 60 * 1000 && campaign.updatedAt > (campaign.lastExportAt ?? '');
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
  return campaign as Campaign;
}

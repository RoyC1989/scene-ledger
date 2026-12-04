import { currentTable, firstScene, type Campaign } from './campaign';

/** The first steps with a new campaign, for the checklist on the Table view. */
export type SetupStep = 'name' | 'party' | 'scene' | 'unlock';

export interface SetupItem {
  readonly step: SetupStep;
  readonly done: boolean;
}

/** The name a first campaign gets before the GM picks one. */
export const DEFAULT_NAME = 'My campaign';

/**
 * The checklist, or nothing once it's not needed: when every step is done, the GM closed it,
 * or play has clearly started (a scene was filed). Unlocking only counts where there are
 * numbers to unlock.
 */
export function setupChecklist(campaign: Campaign, numbers: 'absent' | 'locked' | 'unlocked'): readonly SetupItem[] {
  if (campaign.setupHidden || campaign.scenes.length > 0) return [];
  const scene = currentTable(campaign).scene;
  const items: SetupItem[] = [
    { step: 'name', done: campaign.name !== DEFAULT_NAME },
    { step: 'party', done: campaign.party.length > 0 },
    { step: 'scene', done: scene.name !== firstScene.name },
    ...(numbers === 'absent' ? [] : [{ step: 'unlock' as const, done: numbers === 'unlocked' }]),
  ];
  return items.every((i) => i.done) ? [] : items;
}

export function hideSetup(campaign: Campaign, now: Date): Campaign {
  return { ...campaign, setupHidden: true, updatedAt: now.toISOString() };
}

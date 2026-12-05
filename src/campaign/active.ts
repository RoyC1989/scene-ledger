import { asCopy, importCampaign, importChoice, newCampaign, upgrade, type Campaign } from './campaign';
import { DEFAULT_NAME } from './setup';
import { store, withTimeout } from './store';

/**
 * The campaign that's open, shared by every view. Views call `change` with a pure update
 * from campaign.ts; it saves to the device and tells the views to redraw.
 */
let current: Campaign | undefined;
const listeners = new Set<() => void>();
/** False when this browser won't let us save (some private modes): the campaign then lives in memory only. */
let saving = true;
/** How long to wait for the device's storage before carrying on without it. */
const STORAGE_WAIT_MS = 3000;

export const savesOnDevice = () => saving;

function notify(): void {
  for (const listener of listeners) listener();
}

async function save(campaign: Campaign): Promise<void> {
  if (!saving) return;
  try {
    await store.putCampaign(campaign);
  } catch (error) {
    console.error(error);
    alert("Scene Ledger couldn't save on this device. Export the campaign to keep a copy.");
  }
}

async function loadFromDevice(): Promise<Campaign> {
  const all = (await store.allCampaigns()).map(upgrade);
  const id = await store.activeId();
  const found = all.find((c) => c.id === id) ?? all[0];
  const opened = found ?? newCampaign(crypto.randomUUID(), DEFAULT_NAME, new Date());
  if (!found) await store.putCampaign(opened);
  await store.setActiveId(opened.id);
  return opened;
}

/** Opens the last campaign, or starts a first one. Without storage, starts one in memory. */
export async function openSession(): Promise<Campaign> {
  try {
    current = await withTimeout(loadFromDevice(), STORAGE_WAIT_MS);
  } catch (error) {
    console.warn('No storage on this device, keeping the campaign in memory:', error);
    saving = false;
    current = newCampaign(crypto.randomUUID(), DEFAULT_NAME, new Date());
  }
  return current;
}

export function campaign(): Campaign {
  if (!current) throw new Error('openSession() first');
  return current;
}

export function onChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** A short message under the page, with a way back for the last big step. Cleared by the next change. */
export interface Notice {
  readonly message: string;
  readonly undo?: () => void | Promise<void>;
}
let notice: Notice | undefined;

export const currentNotice = (): Notice | undefined => notice;

const noticeListeners = new Set<() => void>();

/** Shows a notice, or hides it (the shell's timer calls this). Doesn't redraw the views. */
export function setNotice(next: Notice | undefined): void {
  notice = next;
  for (const listener of noticeListeners) listener();
}

export function onNotice(listener: () => void): void {
  noticeListeners.add(listener);
}

function apply(next: Campaign, withNotice?: Notice): void {
  current = next;
  void save(next);
  notify();
  setNotice(withNotice);
}

export function change(update: (campaign: Campaign, now: Date) => Campaign): void {
  const next = update(campaign(), new Date());
  if (next === current) return;
  apply(next);
}

/** A change big enough to want a way back: the notice offers to put the campaign back as it was. */
export function changeUndoable(message: string, update: (campaign: Campaign, now: Date) => Campaign): void {
  const before = campaign();
  const next = update(before, new Date());
  if (next === before) return;
  apply(next, { message, undo: () => apply(before) });
}

/** Saves without redrawing, for a text field the GM is still in (a redraw would take the cursor away). */
export function changeQuietly(update: (campaign: Campaign, now: Date) => Campaign): void {
  const next = update(campaign(), new Date());
  if (next === current) return;
  current = next;
  void save(next);
}

export const allCampaigns = async (): Promise<Campaign[]> => (saving ? store.allCampaigns() : [campaign()]);

export async function switchTo(id: string): Promise<void> {
  if (!saving) return;
  const found = (await store.allCampaigns()).find((c) => c.id === id);
  if (!found) return;
  current = upgrade(found);
  await store.setActiveId(id);
  notify();
  setNotice(undefined);
}

export async function createCampaign(name: string): Promise<void> {
  const created = newCampaign(crypto.randomUUID(), name, new Date());
  if (!saving) {
    current = created;
    return notify();
  }
  await save(created);
  await switchTo(created.id);
}

/** Deletes a campaign that isn't open, with a way back while the notice shows. */
export async function deleteCampaign(id: string): Promise<void> {
  if (id === current?.id || !saving) return;
  const gone = (await store.allCampaigns()).find((c) => c.id === id);
  if (!gone) return;
  await store.deleteCampaign(id);
  notify();
  setNotice({
    message: `Deleted "${gone.name}".`,
    undo: async () => {
      await store.putCampaign(gone);
      notify();
    },
  });
}

/** Opens a campaign that isn't on the device yet (or replaces its copy there). */
async function openNew(opened: Campaign, withNotice: Notice): Promise<void> {
  if (saving) {
    await store.putCampaign(opened);
    await store.setActiveId(opened.id);
  }
  current = opened;
  notify();
  setNotice(withNotice);
}

/**
 * Imports an export file and opens it. A newer file replaces the device's copy (with Undo);
 * an older one is only kept, as a separate copy, if `keepBoth` says so.
 */
export async function importFile(text: string, keepBoth: (onDevice: Campaign, file: Campaign) => boolean): Promise<void> {
  const file = importCampaign(text);
  const before = current;
  const onDevice = (await allCampaigns()).map(upgrade).find((c) => c.id === file.id);
  const choice = importChoice(onDevice, file);
  if (choice === 'deviceIsNewer') {
    if (!keepBoth(onDevice!, file)) return;
    const copy = asCopy(file, crypto.randomUUID(), new Date());
    return openNew(copy, { message: `Imported "${file.name}" as a separate copy and opened it.` });
  }
  const undo =
    choice === 'replacesOlder'
      ? async () => {
          if (saving) await store.putCampaign(onDevice!);
          if (before && before.id !== onDevice!.id) await switchTo(before.id);
          else await openNew(onDevice!, { message: 'Put the device copy back.' });
        }
      : undefined;
  const message = choice === 'replacesOlder' ? `Replaced "${file.name}" with the newer copy from the file.` : `Imported "${file.name}" and opened it.`;
  await openNew(file, { message, ...(undo ? { undo } : {}) });
}

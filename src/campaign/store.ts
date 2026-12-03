import type { Campaign } from './campaign';

/**
 * The save on this device: campaigns in IndexedDB, plus which one is open.
 * Kept thin on purpose; the logic is in campaign.ts, which is tested.
 */
const DB_NAME = 'scene-ledger';
const CAMPAIGNS = 'campaigns';
const SETTINGS = 'settings';

let opened: Promise<IDBDatabase> | undefined;

function db(): Promise<IDBDatabase> {
  opened ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(CAMPAIGNS, { keyPath: 'id' });
      request.result.createObjectStore(SETTINGS);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return opened;
}

async function run<T>(store: string, mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const tx = (await db()).transaction(store, mode);
  const request = work(tx.objectStore(store));
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(request.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export const store = {
  allCampaigns: () => run<Campaign[]>(CAMPAIGNS, 'readonly', (s) => s.getAll()),
  putCampaign: (campaign: Campaign) => run(CAMPAIGNS, 'readwrite', (s) => s.put(campaign)).then(() => undefined),
  deleteCampaign: (id: string) => run(CAMPAIGNS, 'readwrite', (s) => s.delete(id)),
  activeId: () => run<string | undefined>(SETTINGS, 'readonly', (s) => s.get('activeId')),
  setActiveId: (id: string) => run(SETTINGS, 'readwrite', (s) => s.put(id, 'activeId')).then(() => undefined),
  getSetting: <T>(key: string) => run<T | undefined>(SETTINGS, 'readonly', (s) => s.get(key)),
  setSetting: (key: string, value: unknown) => run(SETTINGS, 'readwrite', (s) => s.put(value, key)).then(() => undefined),
  deleteSetting: (key: string) => run(SETTINGS, 'readwrite', (s) => s.delete(key)).then(() => undefined),
};

/** Gives up on slow storage (or storage that never answers) after `ms`. */
export function withTimeout<T>(work: Promise<T>, ms: number): Promise<T> {
  return Promise.race([work, new Promise<T>((_, reject) => setTimeout(() => reject(new Error('storage timed out')), ms))]);
}

/** Asks the browser not to clear the save when space runs low (once, at start). Returns whether it agreed. */
export async function askToKeepData(): Promise<boolean> {
  try {
    return (await isKept()) || ((await navigator.storage?.persist?.()) ?? false);
  } catch {
    return false;
  }
}

/** Whether the browser has agreed to keep the save. Never prompts. */
export async function isKept(): Promise<boolean> {
  try {
    return (await navigator.storage?.persisted?.()) ?? false;
  } catch {
    return false;
  }
}

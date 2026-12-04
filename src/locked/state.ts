import { savesOnDevice } from '../campaign/active';
import { store, withTimeout } from '../campaign/store';
import type { LockedData } from '../core/locked';
import type { TableRules } from '../core/scene';
import { decryptWithKey, deriveKey, isEncryptedFile, type EncryptedFile } from './crypto';
import { parseLocked } from './validate';

/**
 * The rules numbers on this device. The site may publish `locked.json` (only the main
 * deploy does, never previews). Unlocking derives a key from the passphrase; the key is
 * kept on this device (not extractable, so it can't be read back) and the passphrase is
 * never stored. A new deploy has a new salt, which asks for the passphrase again.
 */
export type LockStatus = 'absent' | 'locked' | 'unlocked';

interface StoredKey {
  readonly salt: string;
  readonly key: CryptoKey;
}

const KEY_SETTING = 'lockedKey';
let file: EncryptedFile | undefined;
let data: LockedData | undefined;
const listeners = new Set<() => void>();

const notify = () => listeners.forEach((listener) => listener());

export const lockStatus = (): LockStatus => (data ? 'unlocked' : file ? 'locked' : 'absent');
export const lockedData = (): LockedData | undefined => data;

/** The table rules that come from the numbers: the countdown chart and the Fear cap. */
export function tableRules(): TableRules {
  return data ? { chart: data.dynamicCountdown, fearMax: data.fear.max } : {};
}

export function onLockChange(listener: () => void): void {
  listeners.add(listener);
}

async function fetchFile(): Promise<EncryptedFile | undefined> {
  try {
    const response = await fetch('locked.json', { cache: 'no-cache' });
    if (!response.ok) return undefined;
    const json: unknown = await response.json();
    return isEncryptedFile(json) ? json : undefined;
  } catch {
    return undefined;
  }
}

async function open(found: EncryptedFile, key: CryptoKey): Promise<LockedData> {
  return parseLocked(await decryptWithKey(found, key));
}

/** At start: find the published file, and open it with a key kept from last time. */
export async function startLocked(): Promise<void> {
  file = await fetchFile();
  if (file && savesOnDevice()) {
    try {
      const stored = await withTimeout(store.getSetting<StoredKey>(KEY_SETTING), 3000);
      if (stored?.salt === file.salt) data = await open(file, stored.key);
    } catch {
      data = undefined; // stale or unreadable key: ask again
    }
  }
  notify();
}

/** Opens the numbers with the passphrase. Throws WrongKeyError with a plain message. */
export async function unlock(passphrase: string): Promise<void> {
  if (!file) throw new Error('This copy of the app has no numbers to unlock.');
  const key = await deriveKey(passphrase, file.salt, file.iterations);
  data = await open(file, key);
  if (savesOnDevice()) {
    try {
      await store.setSetting(KEY_SETTING, { salt: file.salt, key } satisfies StoredKey);
    } catch {
      // Unlocked for this visit only.
    }
  }
  notify();
}

/** Hides the numbers again and forgets the key on this device. */
export async function lockAgain(): Promise<void> {
  data = undefined;
  if (savesOnDevice()) await store.deleteSetting(KEY_SETTING).catch(() => undefined);
  notify();
}

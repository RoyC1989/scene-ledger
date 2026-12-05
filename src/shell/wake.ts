/**
 * "Keep screen on": holds a screen wake lock while the GM wants it, so a tablet doesn't dim
 * in the middle of a scene. The wish is kept per device; the browser drops the lock whenever
 * the page is hidden, so it's taken again when the page comes back (or on the next tap).
 */
const KEY = 'scene-ledger:keep-screen-on';
let lock: WakeLockSentinel | undefined;
let listener: () => void = () => {};

export const canKeepScreenOn = (): boolean => typeof navigator !== 'undefined' && 'wakeLock' in navigator;
export const screenKeptOn = (): boolean => lock !== undefined;

function wanted(): boolean {
  try {
    return localStorage.getItem(KEY) === 'on';
  } catch {
    return false;
  }
}

async function take(): Promise<void> {
  if (lock || document.visibilityState !== 'visible') return;
  try {
    const taken = await navigator.wakeLock.request('screen');
    lock = taken;
    taken.addEventListener('release', () => {
      if (lock === taken) lock = undefined;
      listener();
    });
  } catch {
    lock = undefined; // Refused (battery saver, say): the button shows it's off.
  }
  listener();
}

export async function keepScreenOn(on: boolean): Promise<void> {
  try {
    if (on) localStorage.setItem(KEY, 'on');
    else localStorage.removeItem(KEY);
  } catch {
    // No storage: it still works for this visit.
  }
  if (on) await take();
  else await lock?.release();
}

/** Takes the lock now if the GM asked for it before, and again whenever it was dropped. */
export function startKeepingScreenOn(onChange: () => void): void {
  if (!canKeepScreenOn()) return;
  listener = onChange;
  const again = () => {
    if (wanted()) void take();
  };
  document.addEventListener('visibilitychange', again);
  document.addEventListener('pointerdown', again);
  again();
}

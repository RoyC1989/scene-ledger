/*
 * Kill switch for the service worker, in case it ever misbehaves (a device stuck on an old
 * version, say). To take it off every device:
 *   1. copy this file over public/sw.js;
 *   2. deploy as usual (a PR to main).
 * Each device picks it up on its next online visit: the worker clears what it kept and removes
 * itself, and from then on the app loads straight from the network as before it existed.
 * Later, to stop registering it at all, remove startOffline() from src/main.ts.
 * It deliberately doesn't reload open pages: the app keeps registering sw.js, and a reload here
 * would then loop.
 */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) await caches.delete(key);
      await self.registration.unregister();
    })(),
  ),
);

/*
 * Scene Ledger's service worker: once the app has been opened online, it also opens offline.
 *
 * - The page (index.html) comes from the network when it answers within a few seconds, else
 *   from the device; so a new version arrives with the next online visit, never stuck on an old one.
 * - Each time the page comes in fresh, the files it uses (assets/, named after their content)
 *   are kept and older ones dropped. Those files are then served from the device.
 * - Everything else (rules numbers, icons) comes from the network, and from the device when offline.
 * - Previews (preview/...) are separate copies of the app: this worker leaves them alone.
 *
 * Kill switch: scripts/sw-off.js explains how to take the worker off every device.
 */
const CACHE = 'scene-ledger';
const SCOPE = new URL('./', self.location.href).pathname;
const PAGE = new URL('./', self.location.href).href;
const PAGE_WAIT_MS = 3000;

/** Kept at install too, so they work offline from the first visit (missing ones are skipped). */
const EXTRAS = ['locked.json', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const response = await fetch(PAGE, { cache: 'no-cache' }).catch(() => undefined);
      if (response?.ok) await keepPage(response).catch(() => undefined);
      const cache = await caches.open(CACHE);
      await Promise.all(EXTRAS.map((path) => cache.add(new URL(path, PAGE).href).catch(() => undefined)));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

/** Keeps the page, and exactly the app files it uses. */
async function keepPage(response) {
  const html = await response.clone().text();
  const cache = await caches.open(CACHE);
  await cache.put(PAGE, response);
  const used = [...html.matchAll(/(?:src|href)="(?:\.\/)?(assets\/[^"]+)"/g)].map((m) => new URL(m[1], PAGE).href);
  await Promise.all(used.map(async (url) => (await cache.match(url)) || cache.add(url)));
  for (const request of await cache.keys()) {
    if (new URL(request.url).pathname.startsWith(`${SCOPE}assets/`) && !used.includes(request.url)) await cache.delete(request);
  }
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** The page: fresh if the network is quick, else the kept copy (the fresh one is still kept for next time). */
async function page(event) {
  const fresh = fetch(PAGE, { cache: 'no-cache' }).then(async (response) => {
    if (response.ok) await keepPage(response.clone());
    return response;
  });
  event.waitUntil(fresh.catch(() => undefined));
  const kept = await caches.match(PAGE);
  if (!kept) return fresh;
  return Promise.race([fresh.catch(() => kept), wait(PAGE_WAIT_MS).then(() => kept)]);
}

async function keptFirst(request) {
  const kept = await caches.match(request);
  if (kept) return kept;
  const response = await fetch(request);
  if (response.ok) (await caches.open(CACHE)).put(request, response.clone());
  return response;
}

async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response.ok) (await caches.open(CACHE)).put(request, response.clone());
    return response;
  } catch (error) {
    const kept = await caches.match(request);
    if (kept) return kept;
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(SCOPE)) return;
  const path = url.pathname.slice(SCOPE.length);
  if (path.startsWith('preview/') || path.startsWith('mockups/')) return;
  if (request.mode === 'navigate') {
    if (path === '' || path === 'index.html') event.respondWith(page(event));
    return;
  }
  event.respondWith(path.startsWith('assets/') ? keptFirst(request) : networkFirst(request));
});

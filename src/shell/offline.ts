/**
 * Registers the service worker (public/sw.js) so the app opens offline after one online visit.
 * Only in the real build on the main site: previews are copies under preview/ and the main
 * site's worker leaves them alone, so they don't register one of their own.
 */
export function startOffline(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator) || location.pathname.includes('/preview/')) return;
  navigator.serviceWorker.register('./sw.js').catch((error: unknown) => console.warn('No offline copy:', error));
}

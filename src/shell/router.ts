/** Hash routes like `#/cast/mira`: the first part picks the view, the rest is for the view itself. */
export interface Route {
  readonly id: string;
  readonly rest: readonly string[];
}

/** Reads a location hash. An empty or unknown view falls back to the first (home) view. */
export function parseRoute(hash: string, viewIds: readonly string[]): Route {
  const [first = '', ...rest] = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  const home = viewIds[0];
  if (home === undefined) throw new Error('parseRoute needs at least one view');
  return viewIds.includes(first) ? { id: first, rest } : { id: home, rest: [] };
}

export function hrefFor(id: string, ...rest: string[]): string {
  return '#/' + [id, ...rest].map(encodeURIComponent).join('/');
}

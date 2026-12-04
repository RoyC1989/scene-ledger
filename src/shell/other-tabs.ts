/**
 * Notices other tabs of Scene Ledger in this browser. Each tab keeps its own copy of the open
 * campaign and the last one to save wins, so two open tabs can undo each other's work.
 */
type Message = { readonly kind: 'hello' | 'here' | 'bye'; readonly id: string };

const others = new Set<string>();

export const otherTabs = (): number => others.size;

export function watchOtherTabs(onChange: () => void): void {
  if (typeof BroadcastChannel === 'undefined') return;
  const id = crypto.randomUUID();
  const channel = new BroadcastChannel('scene-ledger-tabs');
  channel.addEventListener('message', ({ data }: MessageEvent<Message>) => {
    if (data.kind === 'bye') others.delete(data.id);
    else others.add(data.id);
    if (data.kind === 'hello') channel.postMessage({ kind: 'here', id } satisfies Message);
    onChange();
  });
  // A tab put away in the back/forward cache says bye, and hello again when it's back.
  window.addEventListener('pagehide', () => channel.postMessage({ kind: 'bye', id } satisfies Message));
  window.addEventListener('pageshow', (event) => event.persisted && channel.postMessage({ kind: 'hello', id } satisfies Message));
  channel.postMessage({ kind: 'hello', id } satisfies Message);
}

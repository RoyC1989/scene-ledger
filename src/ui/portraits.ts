import type { Ancestry } from '../campaign/party';
import { esc } from './html';

/**
 * Placeholder portraits: a silhouette per ancestry, varied by the name.
 * The rules (canvas, layers, colours, how to add an ancestry) are in docs/portraits.md;
 * follow them so every portrait reads as part of one set.
 */

/** A stable number from a name, mixed so similar names still get different colours. */
export function nameHash(text: string): number {
  let h = 2166136261;
  for (const c of text) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return (h ^ (h >>> 13)) >>> 0;
}

const mirror = (d: string) => d.replace(/(-?\d+(\.\d+)?) (-?\d+(\.\d+)?)/g, (_, x: string, _a, y: string) => `${48 - Number(x)} ${y}`);
const pair = (d: string) => d + mirror(d);

/** One hair or headgear option. `back` is drawn behind the head (long hair, a hood), `front` over it. */
export interface Variant {
  readonly back?: string;
  readonly front?: string;
}

/**
 * The layers that make an ancestry, as SVG shapes in the 48 × 48 box (see docs/portraits.md).
 * Each is drawn in its own colour role: body = clothes, head = skin, accent = skin or bone, variants = hair.
 */
export interface Shape {
  /** Shoulders and chest, down to the bottom edge. */
  readonly body: string;
  /** Head (and jaw); no ears or other features. */
  readonly head: string;
  /** What tells the ancestry at a glance (ears, tusks...). Drawn last, over the hair, so it always shows. */
  readonly accent?: { readonly shape: string; readonly colour: 'skin' | 'bone' };
  /** Hair and headgear; the name picks one. At least three, so a party of the same ancestry still differs. */
  readonly variants: readonly Variant[];
}

// Paths are in a 48 × 48 box. The order of the keys doesn't matter; every Ancestry needs an entry.
export const SHAPES: Readonly<Record<Ancestry, Shape>> = {
  human: {
    body: 'M7 48C8 37 15 33 24 33S40 37 41 48Z',
    head: '<circle cx="24" cy="21" r="8"/>',
    variants: [
      { front: '<path d="M15.6 20C15 11 33 11 32.4 20C29 15.5 19 15.5 15.6 20Z"/>' },
      { back: '<path d="M15.5 21C15 10.5 33 10.5 32.5 21L34 33H14Z"/>', front: '<path d="M16 19C16 12 32 12 32 19C29 15.5 19 15.5 16 19Z"/>' },
      { front: '<circle cx="24" cy="11" r="4"/><path d="M16 19C16 12 32 12 32 19Z"/>' },
      { back: '<path d="M13 23C13 6 35 6 35 23L37 36H11Z"/>', front: '<path d="M15.5 20C16 11 32 11 32.5 20C29 14 19 14 15.5 20Z"/>' },
    ],
  },
  elf: {
    body: 'M10 48C11 37 17 32 24 32S37 37 38 48Z',
    head: '<ellipse cx="24" cy="20" rx="6.5" ry="8.5"/>',
    accent: { shape: `<path d="${pair('M18 22.5 5 15 18.2 19Z')}"/>`, colour: 'skin' },
    variants: [
      { back: '<path d="M17.5 18C18 9.5 30 9.5 30.5 18L31.5 36H16.5Z"/>', front: '<path d="M17.6 18C18 10.5 30 10.5 30.4 18C27 13.5 21 13.5 17.6 18Z"/>' },
      { front: '<path d="M17.6 17C18 10 30 10 30.4 17C27 13.5 21 13.5 17.6 17Z"/><path d="M17.6 17 16 25 19 20Z"/>' },
      { back: '<path d="M17.5 18C18 9.5 30 9.5 30.5 18C33 24 33 30 30 33L24 30L18 33C15 30 15 24 17.5 18Z"/>', front: '<path d="M17.6 17C18 10.5 30 10.5 30.4 17C27 14 21 14 17.6 17Z"/>' },
    ],
  },
  dwarf: {
    body: 'M4 48C5 36 13 31 24 31S43 36 44 48Z',
    head: '<circle cx="24" cy="22" r="8.5"/>',
    // The beard is the dwarf's mark, so it lives in the hair variants: every variant has one.
    variants: [
      { front: '<path d="M15.5 23C16 35 20 43 24 45C28 43 32 35 32.5 23Z"/>' },
      {
        front:
          '<path d="M15.5 23C16 33 19 40 21 46L24 40L27 46C29 40 32 33 32.5 23Z"/>' +
          '<path d="M14.6 20C14.6 10 33.4 10 33.4 20Z"/>' +
          `<path d="${pair('M15.5 15 8 6 13.5 17.5Z')}"/>`,
      },
      { front: '<path d="M15.5 23C16 32 20 38 24 39C28 38 32 32 32.5 23Z"/><path d="M15 19C15 11 33 11 33 19L33 21H15Z"/>' },
    ],
  },
  orc: {
    body: 'M3 48C4 35 12 30 24 30S44 35 45 48Z',
    head: '<circle cx="24" cy="21" r="9"/><path d="M16 22H32L31 29C28 31 20 31 17 29Z"/>',
    accent: { shape: `<path d="${pair('M19.5 28 18.5 23 21.5 26.5Z')}"/>`, colour: 'bone' },
    variants: [
      { front: '<path d="M22 13 24 3 26 13Z"/><path d="M21 12 24 6 27 12Z"/>' },
      { front: '<path d="M21.5 13C21 6 27 6 26.5 13Z"/><path d="M23 6 24 1 25 6Z"/>' },
      { front: '<path d="M14.5 18C14.5 9 33.5 9 33.5 18Z"/><path d="M14 18H34V20H14Z"/>' },
    ],
  },
  goblin: {
    body: 'M12 48C12 39 17 36 24 36S36 39 36 48Z',
    head: '<circle cx="24" cy="26" r="7.5"/>',
    accent: { shape: `<path d="${pair('M17.2 27 1 25 17 22.5Z')}"/>`, colour: 'skin' },
    variants: [
      {},
      { back: '<path d="M15 25C15 14 33 14 33 25L34 32H14Z"/>', front: '<path d="M22 15 24 8 26 15Z"/>' },
      { front: '<path d="M17 22C17 16 31 16 31 22Z"/><path d="M23 17 24 13 25 17Z"/>' },
    ],
  },
};

/** How full a track is: marked out of max. */
interface Gauge {
  readonly marked: number;
  readonly max: number;
}

/** The PC's state, so a glance at the portrait tells how they're doing. */
export interface PortraitState {
  readonly hp: Gauge;
  readonly stress: Gauge;
  readonly hope: Gauge;
}

const share = (g: Gauge | undefined) => (g && g.max > 0 ? Math.min(1, Math.max(0, g.marked / g.max)) : 0);
const round = (n: number) => Math.round(n * 10) / 10;

/** Gold sparks above the head, one per Hope (at most six fit). */
function hopeSparks(hope: Gauge | undefined): string {
  const n = Math.min(6, Math.max(0, hope?.marked ?? 0));
  return Array.from({ length: n }, (_, i) => {
    const angle = ((-90 + (i - (n - 1) / 2) * 24) * Math.PI) / 180;
    return `<circle class="spark" cx="${round(24 + 15 * Math.cos(angle))}" cy="${round(20 + 15 * Math.sin(angle))}" r="2" style="animation-delay:${round(i * 0.7)}s"/>`;
  }).join('');
}

/**
 * An SVG portrait for a character. `lit` adds a warm light from the upper left, for the spotlight.
 * With a state: the colour drains as HP is marked (grey when all is marked), Stress shades the
 * edges, and each Hope is a gold spark above the head.
 */
export function portraitSvg(name: string, ancestry: Ancestry, lit = false, state?: PortraitState): string {
  const shape = SHAPES[ancestry] ?? SHAPES.human;
  const h = nameHash(name);
  const hue = h % 360;
  const hue2 = (hue + 40 + ((h >>> 9) % 80)) % 360;
  const variant = shape.variants[(h >>> 20) % shape.variants.length] ?? {};
  const hurt = share(state?.hp);
  const strain = share(state?.stress);
  const down = state !== undefined && state.hp.max > 0 && state.hp.marked >= state.hp.max;
  const id = 'p' + h.toString(36) + (lit ? 'l' : '') + (state ? `h${state.hp.marked}s${state.stress.marked}` : '');
  const clothes = `hsl(${hue2} 25% 13%)`;
  const skin = `hsl(${hue} 16% 24%)`;
  const hair = `hsl(${hue} 30% 7%)`;
  const drain = 1 - 0.75 * hurt;
  const light = lit
    ? `<radialGradient id="${id}s" cx="25%" cy="-10%" r="95%"><stop offset="0" stop-color="#fff3d6" stop-opacity=".95"/><stop offset=".55" stop-color="#f4b860" stop-opacity=".35"/><stop offset="1" stop-color="#f4b860" stop-opacity="0"/></radialGradient>`
    : '';
  const shade =
    strain > 0
      ? `<radialGradient id="${id}v" cx="50%" cy="50%" r="70%"><stop offset=".45" stop-color="#8fa3c7" stop-opacity="0"/><stop offset="1" stop-color="#8fa3c7" stop-opacity="${round(0.2 + 0.55 * strain)}"/></radialGradient>`
      : '';
  const filter = down ? ' style="filter:grayscale(1) brightness(.6)"' : '';
  const accent = shape.accent ? `<g fill="${shape.accent.colour === 'bone' ? `hsl(${hue2} 30% 85%)` : skin}">${shape.accent.shape}</g>` : '';
  // Layers, back to front (docs/portraits.md): backdrop, spotlight, hair behind, body, head, hair in front,
  // ancestry accent, then the state overlays (Stress shade, Hope sparks).
  return `<svg viewBox="0 0 48 48" role="img" aria-label="${esc(name)}, ${ancestry}"${filter}><defs><radialGradient id="${id}" cx="35%" cy="25%" r="85%"><stop offset="0" stop-color="hsl(${hue2} ${Math.round(55 * drain)}% ${Math.round(55 - 20 * hurt)}%)"/><stop offset="1" stop-color="hsl(${hue} ${Math.round(45 * drain)}% ${Math.round(26 - 8 * hurt)}%)"/></radialGradient>${light}${shade}</defs>` +
    `<rect width="48" height="48" fill="url(#${id})"/>${lit ? `<rect width="48" height="48" fill="url(#${id}s)"/>` : ''}` +
    `<g fill="${hair}">${variant.back ?? ''}</g><path fill="${clothes}" d="${shape.body}"/><g fill="${skin}">${shape.head}</g><g fill="${hair}">${variant.front ?? ''}</g>${accent}` +
    `${shade ? `<rect width="48" height="48" fill="url(#${id}v)"/>` : ''}<g fill="#ffe3a8">${hopeSparks(state?.hope)}</g></svg>`;
}

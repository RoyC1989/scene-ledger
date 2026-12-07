import type { Attitude, NpcLook } from '../campaign/npcs';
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
  clank: {
    body: 'M6 48C7 38 13 33 24 33S41 38 42 48Z',
    head: '<rect x="16.5" y="13" width="15" height="16" rx="3"/><path d="M20 28H28V34H20Z"/>',
    // Bolts at the temples: a built body, not a born one.
    accent: { shape: `<path d="${pair('M14 18.5 17 18.5 17 24.5 14 24.5Z')}"/>`, colour: 'bone' },
    variants: [
      {},
      { front: '<path d="M23.2 13V6.5H24.8V13Z"/><circle cx="24" cy="6" r="2.2"/>' },
      { front: '<path d="M16.5 17C16.5 9.5 31.5 9.5 31.5 17Z"/>' },
      { front: '<path d="M18 13.5 19 8.5H21.5L22 13.5ZM26 13.5 26.5 8.5H29L30 13.5Z"/>' },
    ],
  },
  drakona: {
    body: 'M5 48C6 37 13 32 24 32S42 37 43 48Z',
    head: '<path d="M16.5 21C16.5 13.5 31.5 13.5 31.5 21C31.5 27.5 28 31 24 31S16.5 27.5 16.5 21Z"/><path d="M20 29H28V33H20Z"/>',
    // Horns sweeping up and back.
    accent: { shape: `<path d="${pair('M18.5 15.5C15.5 12 13 8 12 3.5C16 6.5 19 10 21 14Z')}"/>`, colour: 'bone' },
    variants: [
      { front: '<path d="M22.5 15 24 9 25.5 15Z"/>' },
      { back: '<path d="M15 25 9 17 15 18 13 11 19 14 24 8 29 14 35 11 33 18 39 17 33 25Z"/>' },
      { back: '<path d="M14 23C14 9.5 34 9.5 34 23L36 34H12Z"/>', front: '<path d="M16.3 19C16.5 12 31.5 12 31.7 19C29 15 19 15 16.3 19Z"/>' },
    ],
  },
  faerie: {
    body: 'M12 48C13 39 18 35 24 35S35 39 36 48Z',
    head: '<circle cx="24" cy="23" r="7"/>',
    // Wings, drawn out to the sides so they never cover the face.
    accent: { shape: `<path d="${pair('M16.5 34C10 31 4 23 4.5 13C8.5 20 13 26 18.5 31ZM13 39C8.5 39 5 42 4 47C8 46 11 44 13.5 41Z')}"/>`, colour: 'bone' },
    variants: [
      { front: '<path d="M16.8 22C16.5 14 31.5 14 31.2 22C28 17.5 20 17.5 16.8 22Z"/>' },
      { back: '<path d="M16.8 22C16.5 13.5 31.5 13.5 31.2 22L32 35H16Z"/>', front: '<path d="M17 21C17 15 31 15 31 21C28 18 20 18 17 21Z"/>' },
      { front: '<path d="M17 21C17 15 31 15 31 21Z"/><circle cx="19" cy="16.5" r="2"/><circle cx="24" cy="14.5" r="2"/><circle cx="29" cy="16.5" r="2"/>' },
    ],
  },
  faun: {
    body: 'M8 48C9 37 15 33 24 33S39 37 40 48Z',
    head: '<ellipse cx="24" cy="21.5" rx="7" ry="8"/>',
    // Ram horns curling down beside the head.
    accent: { shape: `<path d="${pair('M18.5 15C13.5 12.5 9.5 16 11 21C12 24 15.5 24 16 21.5C14.5 21.5 13.5 19.5 14.5 18C15.5 16.5 17.5 17 18.5 18Z')}"/>`, colour: 'bone' },
    variants: [
      { front: '<path d="M17 19C17 12 31 12 31 19C28 16 20 16 17 19Z"/>' },
      { back: '<path d="M16.5 20C16.5 12 31.5 12 31.5 20L33 35H15Z"/>', front: '<path d="M17 19C17 12.5 31 12.5 31 19C28 15.5 20 15.5 17 19Z"/>' },
      { front: '<path d="M17 19 18 12 20.5 15 22 11 24 14.5 26 11 27.5 15 30 12 31 19C28 16.5 20 16.5 17 19Z"/>' },
    ],
  },
  firbolg: {
    body: 'M3 48C4 36 12 31 24 31S44 36 45 48Z',
    head: '<circle cx="24" cy="21" r="8.5"/><path d="M18.5 23H29.5L28.5 30C26 32 22 32 19.5 30Z"/>',
    // Long ears hanging out to the sides.
    accent: { shape: `<path d="${pair('M16.5 18C12 17.5 8 19.5 7 23.5C11 24.5 14.5 23.5 16.5 21.5Z')}"/>`, colour: 'skin' },
    variants: [
      { back: '<path d="M15 21C14.5 10.5 33.5 10.5 33 21L36 34H12Z"/>', front: '<path d="M15.6 19C16 11.5 32 11.5 32.4 19C29 15 19 15 15.6 19Z"/>' },
      { front: '<path d="M15.6 19C16 11.5 32 11.5 32.4 19C29 15 19 15 15.6 19Z"/><path d="M19 29C19 35 21 39 24 41C27 39 29 35 29 29Z"/>' },
      { front: '<path d="M15.5 17H32.5V19.5H15.5Z"/><circle cx="24" cy="11.5" r="3"/>' },
    ],
  },
  fungril: {
    body: 'M10 48C11 38 17 34 24 34S37 38 38 48Z',
    head: '<path d="M18 18H30L29 29C27 32 21 32 19 29Z"/>',
    // The cap is the fungril's mark. With no hair, the variants are gills, threads and sprouts under it.
    accent: { shape: '<path d="M8.5 21C8.5 8 39.5 8 39.5 21C33 18 15 18 8.5 21Z"/>', colour: 'bone' },
    variants: [
      {},
      { back: '<path d="M12 21H36L33 25H15Z"/>' },
      { back: '<path d="M17.5 27 13 40H16L19.5 30ZM30.5 27 35 40H32L28.5 30Z"/>' },
      { front: '<path d="M30 35C30 31 37 31 37 35Z"/><path d="M32.8 35H34.2V38H32.8Z"/>' },
    ],
  },
  galapa: {
    body: 'M5 48C6 37 13 33 24 33S42 37 43 48Z',
    head: '<ellipse cx="24" cy="23" rx="7" ry="7.5"/><path d="M19.5 28H28.5V34H19.5Z"/>',
    // The rim of the shell, standing up behind the shoulders.
    accent: { shape: `<path d="${pair('M4 48C4 36 11 30 19.5 29.5L20 32.5C13.5 33.5 8.5 38.5 8 48Z')}"/>`, colour: 'bone' },
    variants: [
      {},
      { front: '<path d="M16.8 22C16.8 14.5 31.2 14.5 31.2 22Z"/><path d="M16.8 20.5H31.2V22.5H16.8Z"/>' },
      { back: '<path d="M15 25C15 12 33 12 33 25L34 33H14Z"/>', front: '<path d="M16.8 21C17 15 31 15 31.2 21C28 17.5 20 17.5 16.8 21Z"/>' },
    ],
  },
  giant: {
    // Shoulders wider than the circle: the size is the giant's mark.
    body: 'M0 48C0 33 10 28 24 28S48 33 48 48Z',
    head: '<circle cx="24" cy="18" r="7"/><path d="M19 22H29V29H19Z"/>',
    variants: [
      { front: '<path d="M17 17C17 10.5 31 10.5 31 17C28 13.5 20 13.5 17 17Z"/>' },
      { front: '<circle cx="24" cy="9" r="3.5"/><path d="M17 16C17 10.5 31 10.5 31 16Z"/>' },
      { back: '<path d="M17 18C17 9 31 9 31 18L33 30H15Z"/>', front: '<path d="M17 17C17 11 31 11 31 17C28 14 20 14 17 17Z"/>' },
      { front: '<path d="M18 22C18 30 21 34 24 35C27 34 30 30 30 22Z"/>' },
    ],
  },
  halfling: {
    body: 'M12 48C12 40 17 37 24 37S36 40 36 48Z',
    head: '<circle cx="24" cy="27" r="7.5"/>',
    // Curls are the halfling's mark, so every variant has them.
    variants: [
      { front: '<circle cx="18" cy="23" r="3"/><circle cx="21" cy="20.5" r="3.2"/><circle cx="24.5" cy="20" r="3.2"/><circle cx="28" cy="21" r="3"/><circle cx="30" cy="24" r="2.5"/>' },
      {
        back: '<circle cx="16.5" cy="29" r="3"/><circle cx="31.5" cy="29" r="3"/><circle cx="16" cy="33.5" r="2.5"/><circle cx="32" cy="33.5" r="2.5"/>',
        front: '<circle cx="18" cy="23" r="3"/><circle cx="21.5" cy="20.5" r="3.2"/><circle cx="26.5" cy="20.5" r="3.2"/><circle cx="30" cy="23" r="3"/>',
      },
      { front: '<circle cx="17.5" cy="25" r="2.8"/><circle cx="30.5" cy="25" r="2.8"/><path d="M15 22H33V24H15Z"/><path d="M18 22C18 15 30 15 30 22Z"/>' },
    ],
  },
  infernis: {
    body: 'M7 48C8 37 15 33 24 33S40 37 41 48Z',
    head: '<circle cx="24" cy="21" r="8"/>',
    // Horns rising straight from the brow.
    accent: { shape: `<path d="${pair('M19 15C18.5 10.5 17 6.5 15 3.5C19.5 6 21.5 10 21.5 14Z')}"/>`, colour: 'bone' },
    variants: [
      { front: '<path d="M15.6 20C15 11 33 11 32.4 20C29 15.5 19 15.5 15.6 20Z"/>' },
      { back: '<path d="M15.5 21C15 10.5 33 10.5 32.5 21L34 35H14Z"/>', front: '<path d="M16 19C16 12 32 12 32 19C29 15.5 19 15.5 16 19Z"/>' },
      { front: '<path d="M16 19 18 13.5 20 16.5 22 13 24 16 26 13 28 16.5 30 13.5 32 19C29 16 19 16 16 19Z"/>' },
    ],
  },
  katari: {
    body: 'M9 48C10 37 16 33 24 33S38 37 39 48Z',
    head: '<circle cx="24" cy="22" r="7.5"/>',
    // Tall cat ears on top of the head.
    accent: { shape: `<path d="${pair('M17.5 18.5 16 8 22.5 15Z')}"/>`, colour: 'skin' },
    variants: [
      { front: '<path d="M16.7 20C17 14.5 31 14.5 31.3 20C28 17 20 17 16.7 20Z"/>' },
      { back: '<path d="M16.5 22C16.5 14 31.5 14 31.5 22L33 36H15Z"/>', front: '<path d="M16.7 20C17 15 31 15 31.3 20C28 17.5 20 17.5 16.7 20Z"/>' },
      { back: '<path d="M14 22C12 30 13 34 16 36H32C35 34 36 30 34 22C32 18 16 18 14 22Z"/>' },
    ],
  },
  ribbet: {
    body: 'M8 48C9 39 15 35 24 35S39 39 40 48Z',
    head: '<ellipse cx="24" cy="27" rx="11" ry="6.5"/>',
    // Eyes sitting up on top of a wide head.
    accent: { shape: '<ellipse cx="17.5" cy="21.5" rx="4.5" ry="3.8"/><ellipse cx="30.5" cy="21.5" rx="4.5" ry="3.8"/>', colour: 'skin' },
    variants: [
      {},
      { front: '<path d="M13 22H35V24H13Z"/><path d="M19 22C19 15 29 15 29 22Z"/>' },
      { back: '<path d="M12.5 28C11.5 15 36.5 15 35.5 28L37 37H11Z"/>' },
      { front: '<path d="M16 31H32L30 36H18Z"/>' },
    ],
  },
  simiah: {
    body: 'M9 48C10 38 16 34 24 34S38 38 39 48Z',
    head: '<circle cx="24" cy="22" r="7.5"/><ellipse cx="24" cy="26.5" rx="5" ry="4"/>',
    // Round ears out to the sides.
    accent: { shape: '<circle cx="15" cy="21" r="3.5"/><circle cx="33" cy="21" r="3.5"/>', colour: 'skin' },
    variants: [
      { front: '<path d="M17 19C17 13 31 13 31 19C28 16 20 16 17 19Z"/>' },
      { front: '<path d="M21 15.5 22.5 10 24 14 25.5 10 27 15.5Z"/>' },
      { front: '<path d="M16.6 19C16.6 12 31.4 12 31.4 19Z"/><path d="M16 18.5H32V20.5H16Z"/>' },
    ],
  },
};

/**
 * The hooded stranger, for NPCs whose ancestry the GM won't give away: a cloak, a hood, a face in shadow.
 * The face's shadow is part of the hood, so it's drawn in the hair colour.
 */
export const STRANGER: Shape = {
  body: 'M5 48C6 36 13 30 24 30S42 36 43 48Z',
  head: '<circle cx="24" cy="22" r="7.5"/>',
  variants: [
    { back: '<path d="M12.5 25C11.5 8 36.5 8 35.5 25L38 42H10Z"/>', front: '<path d="M15 23C14.5 11 33.5 11 33 23C30 16 18 16 15 23Z"/><ellipse cx="24" cy="24" rx="5.5" ry="4.5"/>' },
    { back: '<path d="M12.5 25C11.5 9 36.5 9 35.5 25L37 40H11Z"/>', front: '<path d="M15 23C14.5 12 33.5 12 33 23C30 17 18 17 15 23Z"/><path d="M18.5 22H29.5V27C27 29 21 29 18.5 27Z"/>' },
    { back: '<path d="M12 26C11 7 37 7 36 26L38 42H10Z"/><path d="M22.5 8 24 2.5 25.5 8Z"/>', front: '<path d="M15 23C14.5 11 33.5 11 33 23C30 16 18 16 15 23Z"/><ellipse cx="24" cy="24" rx="5.5" ry="4.5"/>' },
  ],
};

const shapeOf = (look: NpcLook): Shape => (look === 'stranger' ? STRANGER : (SHAPES[look] ?? SHAPES.human));

/** How many looks (hair and headgear) there are to choose from. */
export const lookCount = (look: NpcLook): number => shapeOf(look).variants.length;

/** The look the portrait shows: the GM's pick, or else the one the name picks. */
export function shownVariant(name: string, look: NpcLook, variant?: number): number {
  const n = lookCount(look);
  return (((variant ?? nameHash(name) >>> 20) % n) + n) % n;
}

/** How full a track is: marked out of max. */
interface Gauge {
  readonly marked: number;
  readonly max: number;
}

/** How the character is doing, so a glance at the portrait tells. NPCs have no Hope. */
export interface PortraitState {
  readonly hp: Gauge;
  readonly stress: Gauge;
  readonly hope?: Gauge;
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

/** The character's own colours, from the name (docs/portraits.md). */
function coloursOf(h: number) {
  const hue = h % 360;
  const hue2 = (hue + 40 + ((h >>> 9) % 80)) % 360;
  return {
    hue,
    hue2,
    clothes: `hsl(${hue2} 25% 13%)`,
    skin: `hsl(${hue} 16% 24%)`,
    hair: `hsl(${hue} 30% 7%)`,
    bone: `hsl(${hue2} 30% 85%)`,
  };
}
type Colours = ReturnType<typeof coloursOf>;

/** Layers 3 to 7: hair behind, body, head, hair in front, ancestry accent. `broad` widens the shoulders. */
function figure(shape: Shape, variant: Variant, c: Colours, broad = false): string {
  const body = `<path${broad ? ' transform="translate(24 0) scale(1.22 1) translate(-24 0)"' : ''} fill="${c.clothes}" d="${shape.body}"/>`;
  const accent = shape.accent ? `<g fill="${shape.accent.colour === 'bone' ? c.bone : c.skin}">${shape.accent.shape}</g>` : '';
  return `<g fill="${c.hair}">${variant.back ?? ''}</g>${body}<g fill="${c.skin}">${shape.head}</g><g fill="${c.hair}">${variant.front ?? ''}</g>${accent}`;
}

/** The backdrop gradient's two stops, given how hurt the character is (0 to 1). */
type Backdrop = (hurt: number) => readonly [string, string];

/**
 * Puts a portrait together, back to front (docs/portraits.md): backdrop, spotlight, the figure(s),
 * then the state overlays (Stress shade, Hope sparks). `key` keeps gradient ids apart between drawings.
 */
function compose(key: string, label: string, backdrop: Backdrop, people: string, lit: boolean, state: PortraitState | undefined): string {
  const hurt = share(state?.hp);
  const strain = share(state?.stress);
  const down = state !== undefined && state.hp.max > 0 && state.hp.marked >= state.hp.max;
  const id = key + (lit ? 'l' : '') + (state ? `h${state.hp.marked}s${state.stress.marked}` : '');
  const [from, to] = backdrop(hurt);
  const light = lit
    ? `<radialGradient id="${id}s" cx="25%" cy="-10%" r="95%"><stop offset="0" stop-color="#fff3d6" stop-opacity=".95"/><stop offset=".55" stop-color="#f4b860" stop-opacity=".35"/><stop offset="1" stop-color="#f4b860" stop-opacity="0"/></radialGradient>`
    : '';
  const shade =
    strain > 0
      ? `<radialGradient id="${id}v" cx="50%" cy="50%" r="70%"><stop offset=".45" stop-color="#8fa3c7" stop-opacity="0"/><stop offset="1" stop-color="#8fa3c7" stop-opacity="${round(0.2 + 0.55 * strain)}"/></radialGradient>`
      : '';
  const filter = down ? ' style="filter:grayscale(1) brightness(.6)"' : '';
  return `<svg viewBox="0 0 48 48" role="img" aria-label="${esc(label)}"${filter}><defs><radialGradient id="${id}" cx="35%" cy="25%" r="85%"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></radialGradient>${light}${shade}</defs>` +
    `<rect width="48" height="48" fill="url(#${id})"/>${lit ? `<rect width="48" height="48" fill="url(#${id}s)"/>` : ''}` +
    people +
    `${shade ? `<rect width="48" height="48" fill="url(#${id}v)"/>` : ''}<g fill="#ffe3a8">${hopeSparks(state?.hope)}</g></svg>`;
}

/**
 * An SVG portrait for a PC. `lit` adds a warm light from the upper left, for the spotlight.
 * With a state: the colour drains as HP is marked (grey when all is marked), Stress shades the
 * edges, and each Hope is a gold spark above the head.
 */
export function portraitSvg(name: string, ancestry: Ancestry, lit = false, state?: PortraitState): string {
  const shape = SHAPES[ancestry] ?? SHAPES.human;
  const h = nameHash(name);
  const c = coloursOf(h);
  const variant = shape.variants[(h >>> 20) % shape.variants.length] ?? {};
  // The PC's backdrop: two hues of their own, losing colour and light as HP is marked.
  const backdrop: Backdrop = (hurt) => {
    const drain = 1 - 0.75 * hurt;
    return [`hsl(${c.hue2} ${Math.round(55 * drain)}% ${Math.round(55 - 20 * hurt)}%)`, `hsl(${c.hue} ${Math.round(45 * drain)}% ${Math.round(26 - 8 * hurt)}%)`];
  };
  return compose('p' + h.toString(36), `${name}, ${ancestry}`, backdrop, figure(shape, variant, c), lit, state);
}

/**
 * Backdrops by attitude: a hue, and saturation and lightness at the light and dark ends.
 * Hostile is the darkest and friendly much lighter, so the two differ without colour vision too.
 */
const ATTITUDE_BACKDROP: Readonly<Record<Attitude, { hue: number; sat: readonly [number, number]; light: readonly [number, number] }>> = {
  hostile: { hue: 4, sat: [62, 50], light: [40, 13] },
  wary: { hue: 36, sat: [70, 50], light: [50, 18] },
  neutral: { hue: 215, sat: [8, 10], light: [52, 20] },
  friendly: { hue: 128, sat: [42, 40], light: [56, 22] },
  devoted: { hue: 188, sat: [58, 48], light: [60, 24] },
};

export interface NpcPortrait {
  readonly name: string;
  readonly look: NpcLook;
  readonly attitude: Attitude;
  /** The GM's pick of hair or headgear; without one, the name picks. */
  readonly variant?: number;
  /** Broad shoulders (a Bruiser), or three figures in one token (a Horde). */
  readonly build?: 'broad' | 'horde';
  readonly state?: PortraitState;
  readonly lit?: boolean;
}

/**
 * An SVG portrait for an NPC or adversary: the same silhouettes and state as a PC's, but the
 * backdrop is their attitude to the party (the name only nudges the hue), so friend and foe
 * show at a glance, and PCs (two bright hues of their own) stand apart from NPCs.
 */
export function npcPortraitSvg(npc: NpcPortrait): string {
  const shape = shapeOf(npc.look);
  const h = nameHash(npc.name);
  const c = coloursOf(h);
  const n = shape.variants.length;
  const pick = (i: number) => shape.variants[((i % n) + n) % n] ?? {};
  const chosen = shownVariant(npc.name, npc.look, npc.variant);
  const a = ATTITUDE_BACKDROP[npc.attitude] ?? ATTITUDE_BACKDROP.neutral;
  const hue = (a.hue + (h % 21) - 10 + 360) % 360;
  const backdrop: Backdrop = (hurt) => {
    const drain = 1 - 0.75 * hurt;
    return [`hsl(${hue} ${Math.round(a.sat[0] * drain)}% ${Math.round(a.light[0] - 18 * hurt)}%)`, `hsl(${hue} ${Math.round(a.sat[1] * drain)}% ${Math.round(a.light[1] - 6 * hurt)}%)`];
  };
  const people =
    npc.build === 'horde'
      ? // Three smaller figures: two behind, one in front with the chosen look.
        `<g transform="translate(-6 7) scale(.8)">${figure(shape, pick(chosen + 1), c)}</g>` +
        `<g transform="translate(15.6 7) scale(.8)">${figure(shape, pick(chosen + 2), c)}</g>` +
        `<g transform="translate(3.8 10) scale(.84)">${figure(shape, pick(chosen), c)}</g>`
      : figure(shape, pick(chosen), c, npc.build === 'broad');
  const key = `n${h.toString(36)}${npc.attitude[0]}${chosen}${npc.build?.[0] ?? ''}`;
  return compose(key, `${npc.name}, ${npc.attitude}`, backdrop, people, npc.lit ?? false, npc.state);
}

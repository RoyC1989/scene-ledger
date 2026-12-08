import type { Terrain } from '../campaign/places';
import { esc } from './html';
import { nameHash } from './portraits';

/**
 * Placeholder pictures for places: a small landscape per terrain, varied by the name.
 * The rules are in docs/portraits.md ("Places"); the tests in place-picture.test.ts check them.
 */

/** One view of a terrain. Shapes are SVG paths in the 96 × 48 box and carry no colours. */
export interface Scenery {
  /** The far layer: hills, a treeline, the sea, a back wall. Drawn hazy, in the sky's light. */
  readonly far: string;
  /** The near layer: what stands in front, darkest, down to the bottom edge. */
  readonly near: string;
  /** Small bright things over the rest: lit windows, snow, waves, a flame. */
  readonly details?: string;
}

export interface TerrainArt {
  /** The colour of the details: warm light (windows, fire) or pale (snow, foam). */
  readonly glow: 'warm' | 'pale';
  /** Under a roof: a lamp-lit wall instead of the sky. */
  readonly inside?: boolean;
  /** The land's hue; the name nudges it a little. */
  readonly hue: number;
  /** At least two views, so two places of the same terrain still differ. */
  readonly views: readonly Scenery[];
}

/** Pines as two stacked triangles each: [x, base, height]. */
const pines = (trees: readonly (readonly [number, number, number])[]) =>
  trees.map(([x, b, h]) => `M${x} ${b - h}L${x + h * 0.3} ${b - h * 0.45}H${x - h * 0.3}ZM${x} ${b - h * 0.6}L${x + h * 0.4} ${b}H${x - h * 0.4}Z`).join('');
/** Round trees: [x, base, height]; a trunk and a crown. */
const oaks = (trees: readonly (readonly [number, number, number])[]) =>
  trees.map(([x, b, h]) => `M${x - 1} ${b}V${b - h * 0.5}H${x + 1}V${b}Z`).join('') +
  trees.map(([x, b, h]) => `<circle cx="${x}" cy="${b - h * 0.62}" r="${h * 0.36}"/>`).join('');
const path = (d: string) => `<path d="${d}"/>`;
const holes = (d: string) => `<path fill-rule="evenodd" d="${d}"/>`;

export const TERRAIN_ART: Readonly<Record<Terrain, TerrainArt>> = {
  town: {
    glow: 'warm',
    hue: 30,
    views: [
      {
        far: path('M0 34Q24 26 48 32T96 30V48H0Z'),
        near: path('M4 48V36L10 31L16 36V48ZM18 48V33L26 26L34 33V48ZM36 48V38L41 34L46 38V48ZM49 48V22L52 16L55 22V48ZM58 48V35L65 29L72 35V48ZM74 48V37L80 33L86 37V48ZM88 48V39L92 36L96 39V48ZM0 44H96V48H0Z'),
        details: path('M25 37h2v3h-2zM64 38h2v3h-2zM9 39h2v2h-2zM51 26h2v3h-2z'),
      },
      {
        far: path('M0 38Q30 30 60 36T96 34V48H0ZM8 36L14 30L20 36ZM40 36V26L46 20L52 26V36ZM70 36L78 28L86 36Z'),
        near: path('M0 48V36H30V30H36V36H60V30H66V36H96V48Z'),
        details: path('M44 48V42A4 4 0 0 1 52 42V48ZM32 33h2v2h-2zM62 33h2v2h-2z'),
      },
    ],
  },
  forest: {
    glow: 'pale',
    hue: 125,
    views: [
      {
        far: path('M0 32Q4 26 8 31Q12 24 17 30Q22 25 26 31Q31 23 36 30Q41 26 45 31Q50 24 55 30Q60 26 64 31Q69 23 74 30Q79 26 83 31Q88 24 92 30Q94 28 96 29V48H0Z'),
        near: path(pines([[6, 46, 24], [18, 47, 30], [30, 46, 20], [68, 47, 26], [82, 46, 32], [93, 47, 22]]) + 'M0 44Q48 40 96 44V48H0Z'),
      },
      {
        far: path('M0 34Q10 28 20 32Q30 26 42 32Q54 27 64 32Q76 26 86 31Q92 29 96 30V48H0Z'),
        near: path('M0 44Q48 41 96 44V48H0Z') + oaks([[10, 45, 26], [28, 45, 20], [74, 45, 24], [90, 45, 18]]),
      },
    ],
  },
  hills: {
    glow: 'pale',
    hue: 95,
    views: [
      {
        far: path('M0 30Q16 20 32 28T64 26T96 28V48H0Z'),
        near: path('M0 40Q20 30 44 38T96 36V48H0ZM68 42V37L72 34L76 37V42Z'),
        details: path('M71 38h2v2h-2z'),
      },
      {
        far: path('M0 32Q24 22 50 30T96 26V48H0Z'),
        near: path('M0 42Q30 28 60 40T96 40V48H0Z') + oaks([[30, 35, 12]]),
      },
    ],
  },
  mountains: {
    glow: 'pale',
    hue: 220,
    views: [
      {
        far: path('M0 34L14 16L24 26L38 8L52 24L62 14L78 28L88 18L96 26V48H0Z'),
        near: path('M0 42L18 30L30 38L46 28L64 40L80 32L96 40V48H0Z'),
        details: path('M38 8L42.4 13L40 12L38 13.5L36 12L34.1 13ZM14 16L18 20L16 19.2L14 20.5L12.5 19.2L10.9 20ZM62 14L66.6 18L64.5 17.2L62 18.6L60 17.2L58 18Z'),
      },
      {
        far: path('M0 36L20 24L30 30L50 6L70 28L82 22L96 32V48H0Z'),
        near: path('M0 44L24 36L40 42L60 34L96 44V48H0Z'),
        details: path('M50 6L56.4 13L53 11.5L50 14L47 11.5L44.2 13Z'),
      },
    ],
  },
  coast: {
    glow: 'pale',
    hue: 200,
    views: [
      {
        far: path('M0 30H96V48H0Z'),
        near: path('M0 26Q10 24 16 30L22 40Q30 44 40 48H0ZM7 25V15H11V25ZM6.5 15L9 11.5L11.5 15Z'),
        details: path('M50 36q3 -1.6 6 0q3 1.6 6 0v1.6q-3 1.6 -6 0q-3 -1.6 -6 0ZM70 41q3 -1.6 6 0q3 1.6 6 0v1.6q-3 1.6 -6 0q-3 -1.6 -6 0ZM8 16h2v3h-2z'),
      },
      {
        far: path('M0 32H96V48H0Z'),
        near: path('M0 42Q40 36 96 44V48H0ZM60 33H76L73 36H63ZM67.2 33V24H68.8V33ZM69.5 25L75 32H69.5Z'),
        details: path('M20 37q3 -1.6 6 0q3 1.6 6 0v1.6q-3 1.6 -6 0q-3 -1.6 -6 0ZM80 36q3 -1.6 6 0q3 1.6 6 0v1.6q-3 1.6 -6 0q-3 -1.6 -6 0Z'),
      },
    ],
  },
  swamp: {
    glow: 'pale',
    hue: 75,
    views: [
      {
        far: path('M0 34Q8 30 14 33Q20 29 28 33Q38 30 46 33Q56 29 64 33Q74 30 82 33Q90 30 96 33V48H0Z'),
        near: path('M0 44Q20 42 30 44T60 44T96 44V48H0ZM14 48V28L10 22L11.5 21L15 26.5V20H17V27L21 23L22.2 24.4L17 30V48ZM72 48V32L68 27L69.4 26L73 30V25H75V31L78 28L79.2 29.4L75 34V48Z'),
        details: path('M30 40h10v1.6h-10zM52 42h14v1.6h-14zM82 39h8v1.6h-8z'),
      },
      {
        far: path('M0 33Q12 29 24 33Q36 30 48 34Q62 29 74 33Q86 30 96 32V48H0Z'),
        near: path('M0 45Q30 42 50 45T96 44V48H0ZM58 30L66 24L74 30V36H58ZM60 36H61.6V45H60ZM70.4 36H72V45H70.4Z' + pines([[16, 45, 14], [86, 45, 12]])),
        details: path('M65 30h2v3h-2zM24 41h12v1.6h-12z'),
      },
    ],
  },
  cave: {
    glow: 'warm',
    hue: 30,
    views: [
      {
        far: holes('M0 0H96V48H0ZM14 48Q12 20 48 12Q84 20 82 48Z'),
        near: path('M20 0L23 8L26 0ZM60 0L62 6L64 0ZM70 0L73 10L76 0ZM0 48Q10 40 24 44Q34 40 44 48ZM70 48Q80 42 96 44V48Z'),
      },
      {
        far: path('M0 30Q24 18 48 24T96 26V48H0Z'),
        near: path('M10 48Q14 26 40 20Q70 16 86 30L90 48Z'),
        details: path('M38 48Q40 34 50 34Q60 34 62 48Z'),
      },
    ],
  },
  ruins: {
    glow: 'pale',
    hue: 45,
    views: [
      {
        far: path('M0 34Q30 26 60 32T96 30V48H0Z'),
        near: path('M0 45H96V48H0ZM10 48V27L12 24.5L14 26.5L16 23V48ZM24 48V34L27 31L30 33V48ZM50 48V24H66L70 27L72 24H76V48H70V34A7 7 0 0 0 56 34V48ZM34 48Q36 44 40 45Q42 43 45 46L46 48Z'),
      },
      {
        far: path('M0 36Q24 30 48 34T96 32V48H0Z'),
        near: path('M40 48V14L44 10L46 13L50 8L54 12V48ZM14 48V38H22V42H30V48ZM62 48V40H70V36H78V48ZM0 46H96V48H0Z'),
        details: path('M45 22h4v6h-4z'),
      },
    ],
  },
  indoors: {
    glow: 'warm',
    inside: true,
    hue: 28,
    views: [
      {
        far: holes('M58 8H82V32H58ZM60 10H69V19H60ZM71 10H80V19H71ZM60 21H69V30H60ZM71 21H80V30H71Z') + path('M0 40H96V48H0Z'),
        near: path('M20 36H52V38.5H49V48H46.5V38.5H25.5V48H23V38.5H20ZM56 48V30H58V38H64V48H62V40H58V48Z'),
        details: path('M35 33Q36.5 30 38 33Q36.5 35 35 33Z'),
      },
      {
        far: path('M8 0H16V40H8ZM80 0H88V40H80ZM0 40H96V48H0Z'),
        near: path('M42 40V20L48 15L54 20V40ZM40 40H56V48H40Z'),
        details: path('M24 4H32V20L28 17L24 20ZM64 4H72V20L68 17L64 20Z'),
      },
    ],
  },
};

/** The light of the sky outdoors, picked by the name: [top, bottom] of the gradient. */
const SKIES = [
  ['hsl(205 55% 62%)', 'hsl(195 45% 84%)'], // day
  ['hsl(270 30% 38%)', 'hsl(28 75% 68%)'], // dusk
  ['hsl(230 40% 16%)', 'hsl(220 35% 34%)'], // night
] as const;

/** How dark the land is under each sky, far and near: [far lightness, near lightness]. */
const LAND = [
  [48, 20],
  [36, 14],
  [24, 9],
] as const;

/**
 * An SVG picture for a place: the sky (or a lamp-lit wall indoors), the far layer, the near layer
 * and the details. The name picks the view, the time of day, a mirror image and a nudge of the hue.
 */
export function placeSvg(name: string, terrain: Terrain): string {
  const art = TERRAIN_ART[terrain] ?? TERRAIN_ART.town;
  const h = nameHash(name);
  const view = art.views[(h >>> 4) % art.views.length]!;
  const time = art.inside ? 1 : (h >>> 8) % SKIES.length;
  const hue = (art.hue + (h % 25) - 12 + 360) % 360;
  const [top, bottom] = art.inside ? [`hsl(${hue} 30% 30%)`, `hsl(${hue} 35% 14%)`] : SKIES[time]!;
  const [farLight, nearLight] = LAND[time]!;
  const glow = art.glow === 'warm' ? '#ffd98f' : time === 2 ? '#c9d6ea' : '#f2f0ea';
  const flip = (h >>> 12) % 2 ? ' transform="matrix(-1 0 0 1 96 0)"' : '';
  const id = `pl${h.toString(36)}${terrain[0]}`;
  return `<svg viewBox="0 0 96 48" role="img" aria-label="${esc(`${name}, ${terrain}`)}" preserveAspectRatio="xMidYMid slice">` +
    `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs>` +
    `<rect width="96" height="48" fill="url(#${id})"/>` +
    `<g${flip}><g fill="hsl(${hue} 22% ${farLight}%)">${view.far}</g><g fill="hsl(${hue} 28% ${nearLight}%)">${view.near}</g>` +
    `<g fill="${glow}">${view.details ?? ''}</g></g></svg>`;
}

/** The terrain's name in the form and on the card. */
export const terrainLabel = (t: Terrain): string => t.charAt(0).toUpperCase() + t.slice(1);

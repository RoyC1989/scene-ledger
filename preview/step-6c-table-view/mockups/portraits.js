// Placeholder portraits: a silhouette per ancestry, varied by the name.
// The ancestry picks the shape (ears, build, beard, tusks); the name picks the colours
// and one of a few variants (hair, helmet, hood...), so two dwarves still look different.
// Mockup code: the app will port this to src/ with tests.

function hash(text) {
  let h = 2166136261;
  for (const c of text) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); // mix, so similar names still get different colours
  return (h ^ (h >>> 13)) >>> 0;
}

const mirror = (d) => d.replace(/(-?\d+(\.\d+)?) (-?\d+(\.\d+)?)/g, (_, x, _a, y) => `${48 - Number(x)} ${y}`);
const pair = (d) => d + mirror(d);

// Paths are in a 48 × 48 box. Every ancestry: body, head, and a list of variants.
const ANCESTRIES = {
  human: {
    body: 'M7 48C8 37 15 33 24 33S40 37 41 48Z',
    head: '<circle cx="24" cy="21" r="8"/>',
    variants: [
      '<path d="M15.6 20C15 11 33 11 32.4 20C29 15.5 19 15.5 15.6 20Z"/>',                 // short hair
      '<path d="M15.5 21C15 10.5 33 10.5 32.5 21L34 33H14Z"/>|<path d="M16 19C16 12 32 12 32 19C29 15.5 19 15.5 16 19Z"/>', // long hair
      '<circle cx="24" cy="11" r="4"/><path d="M16 19C16 12 32 12 32 19Z"/>',                // bun
      '<path d="M13 23C13 6 35 6 35 23L37 36H11Z"/>|<path d="M15.5 20C16 11 32 11 32.5 20C29 14 19 14 15.5 20Z"/>', // hood
    ],
  },
  elf: {
    body: 'M10 48C11 37 17 32 24 32S37 37 38 48Z',
    head: '<ellipse cx="24" cy="20" rx="6.5" ry="8.5"/>' + `<path d="${pair('M18 22.5 5 15 18.2 19Z')}"/>`,
    variants: [
      '<path d="M17.5 18C18 9.5 30 9.5 30.5 18L31.5 36H16.5Z"/>|<path d="M17.6 18C18 10.5 30 10.5 30.4 18C27 13.5 21 13.5 17.6 18Z"/>', // long straight hair
      '<path d="M17.6 17C18 10 30 10 30.4 17C27 13.5 21 13.5 17.6 17Z"/><path d="M17.6 17 16 25 19 20Z"/>', // swept fringe
      '<path d="M17.5 18C18 9.5 30 9.5 30.5 18C33 24 33 30 30 33L24 30L18 33C15 30 15 24 17.5 18Z"/>|<path d="M17.6 17C18 10.5 30 10.5 30.4 17C27 14 21 14 17.6 17Z"/>', // braids
    ],
  },
  dwarf: {
    body: 'M4 48C5 36 13 31 24 31S43 36 44 48Z',
    head: '<circle cx="24" cy="22" r="8.5"/>',
    variants: [
      '<path d="M15.5 23C16 35 20 43 24 45C28 43 32 35 32.5 23Z"/>',                         // full beard
      '<path d="M15.5 23C16 33 19 40 21 46L24 40L27 46C29 40 32 33 32.5 23Z"/>' +            // forked beard
        '<path d="M14.6 20C14.6 10 33.4 10 33.4 20Z"/>' + `<path d="${pair('M15.5 15 8 6 13.5 17.5Z')}"/>`, // + horned helmet
      '<path d="M15.5 23C16 32 20 38 24 39C28 38 32 32 32.5 23Z"/><path d="M15 19C15 11 33 11 33 19L33 21H15Z"/>', // short beard + cap
    ],
  },
  orc: {
    body: 'M3 48C4 35 12 30 24 30S44 35 45 48Z',
    head: '<circle cx="24" cy="21" r="9"/><path d="M16 22H32L31 29C28 31 20 31 17 29Z"/>',
    tusks: `<path d="${pair('M19.5 28 18.5 23 21.5 26.5Z')}"/>`,
    variants: [
      '<path d="M22 13 24 3 26 13Z"/><path d="M21 12 24 6 27 12Z"/>',                        // topknot
      '<path d="M21.5 13C21 6 27 6 26.5 13Z"/><path d="M23 6 24 1 25 6Z"/>',                 // mohawk
      '<path d="M14.5 18C14.5 9 33.5 9 33.5 18Z"/><path d="M14 18H34V20H14Z"/>',             // iron helm
    ],
  },
  goblin: {
    body: 'M12 48C12 39 17 36 24 36S36 39 36 48Z',
    head: '<circle cx="24" cy="26" r="7.5"/>' + `<path d="${pair('M17.2 27 1 25 17 22.5Z')}"/>`,
    variants: [
      '',                                                                                     // bare head
      '<path d="M15 25C15 14 33 14 33 25L34 32H14Z"/><path d="M22 15 24 8 26 15Z"/>|',        // pointed hood
      '<path d="M17 22C17 16 31 16 31 22Z"/><path d="M23 17 24 13 25 17Z"/>',               // little cap
    ],
  },
};

/** Returns an SVG portrait for a character. `lit` adds a top light, for the spotlight. */
function portraitSvg(name, ancestry = 'human', lit = false) {
  const kind = ANCESTRIES[ancestry] ?? ANCESTRIES.human;
  const h = hash(name);
  const hue = h % 360;
  const hue2 = (hue + 40 + ((h >>> 9) % 80)) % 360;
  // A variant is "behind the head|in front of it"; without a | it all goes in front.
  const variant = kind.variants[(h >>> 20) % kind.variants.length];
  const [back, front] = variant.includes('|') ? variant.split('|') : ['', variant];
  const id = 'p' + h.toString(36) + (lit ? 'l' : '');
  const clothes = `hsl(${hue2} 25% 13%)`; // body
  const skin = `hsl(${hue} 16% 24%)`;    // face and ears, a shade lighter so hair and beards read
  const hair = `hsl(${hue} 30% 7%)`;
  const light = lit
    ? `<radialGradient id="${id}s" cx="50%" cy="-10%" r="90%"><stop offset="0" stop-color="#fff3d6" stop-opacity=".95"/><stop offset=".55" stop-color="#f4b860" stop-opacity=".35"/><stop offset="1" stop-color="#f4b860" stop-opacity="0"/></radialGradient>`
    : '';
  return `<svg viewBox="0 0 48 48" role="img" aria-label="${name}, ${ancestry}">
    <defs><radialGradient id="${id}" cx="35%" cy="25%" r="85%">
      <stop offset="0" stop-color="hsl(${hue2} 55% 55%)"/><stop offset="1" stop-color="hsl(${hue} 45% 26%)"/>
    </radialGradient>${light}</defs>
    <rect width="48" height="48" fill="url(#${id})"/>
    ${lit ? `<rect width="48" height="48" fill="url(#${id}s)"/>` : ''}
    <g fill="${hair}">${back}</g><path fill="${clothes}" d="${kind.body}"/><g fill="${skin}">${kind.head}</g><g fill="${hair}">${front}</g>
    ${kind.tusks ? `<g fill="hsl(${hue2} 30% 85%)">${kind.tusks}</g>` : ''}
  </svg>`;
}

/** Fills every element with data-name (and optional data-ancestry, data-lit). */
function drawPortraits(root = document) {
  root.querySelectorAll('[data-name]').forEach((el) => {
    el.innerHTML = portraitSvg(el.dataset.name, el.dataset.ancestry, el.hasAttribute('data-lit'));
  });
}

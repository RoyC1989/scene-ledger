// NPC and adversary portraits, a mockup on top of the app's real shapes (portraits-app.js).
// Same silhouettes and state language as the PCs; what's new:
// - the backdrop colour is the NPC's attitude to the party (the name only nudges the hue);
// - "broad" widens the shoulders (Bruiser), "horde" draws three figures in one token;
// - "stranger" is a hooded figure with no ancestry mark;
// - the GM can pick the look (variant) instead of the name picking it.
// Frames and badges for the threat type are HTML around the SVG, styled in npcs.html.

const ATTITUDES = {
  hostile: { label: 'Hostile', hue: 4, sat: [62, 50], light: [40, 13] },
  wary: { label: 'Wary', hue: 36, sat: [70, 50], light: [50, 18] },
  neutral: { label: 'Neutral', hue: 215, sat: [8, 10], light: [52, 20] },
  friendly: { label: 'Friendly', hue: 128, sat: [42, 40], light: [56, 22] },
  devoted: { label: 'Devoted', hue: 188, sat: [58, 48], light: [60, 24] },
};

const STRANGER = {
  body: 'M5 48C6 36 13 30 24 30S42 36 43 48Z',
  head: '<circle cx="24" cy="22" r="7.5"/>',
  variants: [
    {
      back: '<path d="M12.5 25C11.5 8 36.5 8 35.5 25L38 42H10Z"/>',
      front: '<path d="M15 23C14.5 11 33.5 11 33 23C30 16 18 16 15 23Z"/><ellipse cx="24" cy="24" rx="5.5" ry="4.5"/>',
    },
  ],
};

const share = (g) => (g && g.max > 0 ? Math.min(1, Math.max(0, g.marked / g.max)) : 0);

/** The figure (hair, body, head, hair, accent) in the given colours, optionally widened. */
function figure(shape, variant, colours, broad) {
  const body = broad
    ? `<path transform="translate(24 0) scale(1.22 1) translate(-24 0)" fill="${colours.clothes}" d="${shape.body}"/>`
    : `<path fill="${colours.clothes}" d="${shape.body}"/>`;
  const accent = shape.accent ? `<g fill="${shape.accent.colour === 'bone' ? colours.bone : colours.skin}">${shape.accent.shape}</g>` : '';
  return `<g fill="${colours.hair}">${variant.back ?? ''}</g>${body}<g fill="${colours.skin}">${shape.head}</g><g fill="${colours.hair}">${variant.front ?? ''}</g>${accent}`;
}

let ids = 0;

/**
 * opts: { attitude, look (variant index), build: 'broad' | 'horde', state: {hp, stress, hope?}, lit }
 * ancestry: one of Portraits.SHAPES, or 'stranger'.
 */
function npcSvg(name, ancestry, opts = {}) {
  const shape = ancestry === 'stranger' ? STRANGER : Portraits.SHAPES[ancestry];
  const h = Portraits.nameHash(name);
  const a = ATTITUDES[opts.attitude ?? 'neutral'];
  const hue = (a.hue + ((h % 21) - 10) + 360) % 360; // the name nudges the hue a little
  const ownHue = h % 360;
  const ownHue2 = (ownHue + 40 + ((h >>> 9) % 80)) % 360;
  const variant = shape.variants[(opts.look ?? (h >>> 20)) % shape.variants.length] ?? {};
  const hurt = share(opts.state?.hp);
  const strain = share(opts.state?.stress);
  const down = opts.state && opts.state.hp.max > 0 && opts.state.hp.marked >= opts.state.hp.max;
  const drain = 1 - 0.75 * hurt;
  const id = 'n' + ids++;
  const colours = {
    clothes: `hsl(${ownHue2} 25% 13%)`,
    skin: `hsl(${ownHue} 16% 24%)`,
    hair: `hsl(${ownHue} 30% 7%)`,
    bone: `hsl(${ownHue2} 30% 85%)`,
  };
  const people =
    opts.build === 'horde'
      ? // Three smaller figures: two behind, one in front.
        `<g transform="translate(-6 7) scale(.8)">${figure(shape, variant, colours)}</g>` +
        `<g transform="translate(15.6 7) scale(.8)">${figure(shape, shape.variants[(h >>> 3) % shape.variants.length] ?? {}, colours)}</g>` +
        `<g transform="translate(3.8 10) scale(.84)">${figure(shape, shape.variants[(h >>> 7) % shape.variants.length] ?? {}, colours)}</g>`
      : figure(shape, variant, colours, opts.build === 'broad');
  const light = opts.lit
    ? `<radialGradient id="${id}s" cx="25%" cy="-10%" r="95%"><stop offset="0" stop-color="#fff3d6" stop-opacity=".95"/><stop offset=".55" stop-color="#f4b860" stop-opacity=".35"/><stop offset="1" stop-color="#f4b860" stop-opacity="0"/></radialGradient>`
    : '';
  const shade =
    strain > 0
      ? `<radialGradient id="${id}v" cx="50%" cy="50%" r="70%"><stop offset=".45" stop-color="#8fa3c7" stop-opacity="0"/><stop offset="1" stop-color="#8fa3c7" stop-opacity="${0.2 + 0.55 * strain}"/></radialGradient>`
      : '';
  const filter = down ? ' style="filter:grayscale(1) brightness(.6)"' : '';
  return (
    `<svg viewBox="0 0 48 48" role="img" aria-label="${name}, ${a.label.toLowerCase()}"${filter}><defs>` +
    `<radialGradient id="${id}" cx="35%" cy="25%" r="85%"><stop offset="0" stop-color="hsl(${hue} ${Math.round(a.sat[0] * drain)}% ${Math.round(a.light[0] - 18 * hurt)}%)"/><stop offset="1" stop-color="hsl(${hue} ${Math.round(a.sat[1] * drain)}% ${Math.round(a.light[1] - 6 * hurt)}%)"/></radialGradient>${light}${shade}</defs>` +
    `<rect width="48" height="48" fill="url(#${id})"/>${opts.lit ? `<rect width="48" height="48" fill="url(#${id}s)"/>` : ''}` +
    people +
    `${shade ? `<rect width="48" height="48" fill="url(#${id}v)"/>` : ''}</svg>`
  );
}

// Small glyphs for the corner badge, drawn in a 12 × 12 box.
const BADGES = {
  ranged: '<circle cx="6" cy="6" r="3.6" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M6 0.8V3.4M6 8.6V11.2M0.8 6H3.4M8.6 6H11.2" stroke="currentColor" stroke-width="1.4"/>',
  skulk: '<path d="M1.5 6.5C3.5 9 8.5 9 10.5 6.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M3 8.3 2 10M6 9V11M9 8.3 10 10" stroke="currentColor" stroke-width="1.3"/>',
  support: '<path d="M6 1.5V10.5M1.5 6H10.5" stroke="currentColor" stroke-width="2.2"/>',
  social: '<path d="M2 2.5H10A1 1 0 0 1 11 3.5V7.5A1 1 0 0 1 10 8.5H5.5L3 10.8V8.5H2A1 1 0 0 1 1 7.5V3.5A1 1 0 0 1 2 2.5Z" fill="currentColor"/>',
  solo: '<path d="M6 0.8 7.5 4.3 11.2 4.6 8.4 7 9.3 10.8 6 8.8 2.7 10.8 3.6 7 0.8 4.6 4.5 4.3Z" fill="currentColor"/>',
  leader: '<path d="M1.5 9.5 2.5 3.5 4.8 6 6 2 7.2 6 9.5 3.5 10.5 9.5Z" fill="currentColor"/>',
  bruiser: '<path d="M1.5 2H8.5V6H1.5Z" fill="currentColor"/><path d="M5 6 9.8 11" stroke="currentColor" stroke-width="2"/>',
};

/**
 * A token: the portrait in a frame for its threat type, with an optional badge and count.
 * npc: { name, ancestry, attitude, type?, count?, left?, look?, state?, lit?, size? }
 */
function npcToken(npc) {
  const type = npc.type ?? 'none';
  const build = type === 'bruiser' ? 'broad' : type === 'horde' ? 'horde' : undefined;
  const svg = npcSvg(npc.name, npc.ancestry, { attitude: npc.attitude, look: npc.look, state: npc.state, lit: npc.lit, build });
  const badge = BADGES[type] ? `<span class="badge">${`<svg viewBox="0 0 12 12">${BADGES[type]}</svg>`}</span>` : '';
  const count = npc.count ? `<span class="count">${npc.left !== undefined && npc.left < npc.count ? `${npc.left}/${npc.count}` : `×${npc.count}`}</span>` : '';
  const out = npc.left === 0 ? ' out' : '';
  return `<span class="tok t-${type}${out}" style="${npc.size ? `--s:${npc.size}px` : ''}"><span class="disc">${svg}</span>${badge}${count}</span>`;
}

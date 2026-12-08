# Portraits: the design language

Every PC gets a placeholder portrait drawn in code (`src/ui/portraits.ts`): a silhouette, no face.
Follow these rules when you change a portrait or add an ancestry, so the whole set stays one style.
The tests in `src/ui/portraits.test.ts` check the mechanical ones for every ancestry.

## Canvas
- A 48 × 48 SVG box, shown cropped to a **circle**: 40–52 px in the party strip, 72 px on the card. Design for 40 px.
- The head sits in the middle: centre x = 24, between about y = 11 and y = 30. Shoulders start around y = 30–36, and the body runs off the bottom edge (y = 48).
- Keep the head and body inside the circle. Only an ancestry accent may reach past it on purpose (goblin ears), and it gets cut off by the crop there.
- Leave the band above the head (y ≈ 3–12) mostly clear for tall headgear and the Hope sparks.
- Nothing finer than about 1.5 units: it vanishes at 40 px. Bold, simple shapes.

## Layers (back to front)
| # | Layer | Where it comes from | Colour role |
|---|---|---|---|
| 1 | Backdrop | always | two hues from the name; drained by HP (see State) |
| 2 | Spotlight light | when in the spotlight | warm light from the upper left |
| 3 | Hair behind | the variant's `back` (long hair, hood, cloak) | hair |
| 4 | Body | the ancestry's `body` | clothes |
| 5 | Head | the ancestry's `head` (and jaw), nothing else | skin |
| 6 | Hair in front | the variant's `front` (fringe, helmet, crest, beard) | hair |
| 7 | Ancestry accent | the ancestry's `accent` (ears, tusks...) | skin or bone |
| 8 | Stress shade | state | the Stress colour, from the edges |
| 9 | Hope sparks | state | gold |

- The **accent** is what tells the ancestry at a glance, so it's drawn over the hair and never hidden by a variant. If an ancestry's mark is better as part of the hair (the dwarf's beard), put it in **every** variant instead.
- **Variants** are hair and headgear only. The name picks one, so a party of the same ancestry still differs. At least three per ancestry.
- Shapes carry **no colours** of their own (no `fill`, `stroke` or `style`): the layer decides the colour.

## Colours
All from the name (`nameHash`), so the same name always looks the same:
- backdrop: a hue and a second hue 40–120° away, as a radial gradient lit from the upper left;
- clothes: the second hue, very dark; skin: the first hue, dark and greyish; hair: near black;
- bone (tusks, horns): the second hue, very light.

The silhouette stays dark against a brighter backdrop. Never colour by ancestry: colour belongs to the character.

## State (how the PC is doing)
No faces, so the state shows through light and colour, never expressions:
- **HP marked:** the backdrop loses colour and light. With all HP marked, the whole portrait turns grey and dim.
- **Stress:** the Stress colour creeps in from the edges, stronger with each one.
- **Hope:** one gold spark per Hope in an arc above the head (at most six), twinkling gently.
- **Spotlight:** a warm light from the upper left inside the portrait; the token adds the beam and the gold ring.
Motion respects "reduce motion".

## Adding an ancestry
1. Add its id to `ANCESTRIES` in `src/campaign/party.ts`. TypeScript then demands a `SHAPES` entry.
2. Add the entry in `src/ui/portraits.ts`: `body`, `head`, an `accent` if the ancestry has a clear mark, and at least three `variants`. Reuse a neighbour's body if the build is the same; draw in the 48 box with the anchors above.
3. Run the tests, then look at it at 40 px next to the others, lit and unlit, with and without state.

## NPCs and adversaries
NPCs use the same silhouettes, layers and state (`npcPortraitSvg` in `src/ui/portraits.ts`). What differs:
- **Backdrop = attitude to the party**, not the name: hostile (dark red), wary (amber), neutral (stone grey), friendly (green), devoted (teal). The name only nudges the hue a little, and still picks the clothes, skin and hair colours. Hostile is the darkest and friendly much lighter, so the two differ without colour vision too; the card always shows the word. PCs keep their own two-hue backdrops, so they stand apart.
- **Look:** the GM can pick the hair or headgear variant ("Another look"); without a pick, the name picks as for PCs.
- **Hooded stranger** (`STRANGER`): for NPCs whose ancestry the GM won't give away. It follows the same rules as an ancestry (and the same tests).
- **Build by threat type:** a Bruiser's shoulders are widened; a Horde is three smaller figures in one portrait.
- **No Hope:** NPCs have no Hope sparks.

The token around the portrait (`src/ui/npc-token.ts`, styles under `.npc`) tells the threat type: the bigger and heavier the frame, the more dangerous. Townsfolk get a plain circle like a PC; Minions are small with a thin ring and a count; a Bruiser has a thick ring; a Solo is the largest, with a double ring; the other types get a small badge. The mockup is `docs/mockups/npcs.html`.


## Places
Places get a landscape instead of a portrait (`placeSvg` in `src/ui/place-picture.ts`), in the same spirit: silhouettes, no detail finer than about 1.5 units, colours from the layer, never from the shape.
- **Canvas:** a 96 × 48 box (2 : 1), shown as a rounded rectangle; the card's wider banner crops the top and bottom a little, so keep peaks and roofs below y ≈ 6 and the ground above y ≈ 44.
- **Layers (back to front):** sky (or a lamp-lit wall for `inside` terrains), the far layer (hazy, mid-tone), the near layer (darkest, down to the bottom edge), and the details (small bright things: lit windows, snow, foam, a flame), in warm light or pale.
- **From the name:** which view of the terrain, the time of day (day, dusk or night; always lamp-lit indoors), a mirror image, and a small nudge of the land's hue.
- **Adding a terrain:** add its id to `TERRAINS` in `src/campaign/places.ts`, then a `TERRAIN_ART` entry with a hue, a glow and at least two views. The tests check the views and that shapes carry no colours.

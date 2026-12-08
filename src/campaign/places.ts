import type { Context } from '../core/scene';

/** The kinds of land a place's picture can show. The name varies the colours and the details. */
export const TERRAINS = ['town', 'forest', 'hills', 'mountains', 'coast', 'swamp', 'cave', 'ruins', 'indoors'] as const;
export type Terrain = (typeof TERRAINS)[number];

/**
 * What kind of scene a place usually makes: the scene contexts without combat (a fight can
 * break out anywhere). The Table uses it as the scene's context when the party goes there.
 */
export const PLACE_CONTEXTS = ['exploration', 'social', 'traversal', 'event'] as const satisfies readonly Context[];
export type PlaceContext = (typeof PLACE_CONTEXTS)[number];

/** The written parts of a place card. All optional: a name is enough to get going at the table. */
export const PLACE_TEXT_FIELDS = ['description', 'mood', 'dangers', 'notes', 'secret'] as const;
export type PlaceTextField = (typeof PLACE_TEXT_FIELDS)[number];

/** A place the party goes: a town, a ruin, a pass. The secret is for the GM only. */
export interface Place extends Partial<Readonly<Record<PlaceTextField, string>>> {
  readonly id: string;
  readonly name: string;
  readonly terrain: Terrain;
  /** What kind of scene it usually makes; none means the GM decides each time. */
  readonly context?: PlaceContext;
}

export type NewPlace = Omit<Place, 'id'>;

const isTerrain = (t: unknown): t is Terrain => (TERRAINS as readonly unknown[]).includes(t);
const isPlaceContext = (c: unknown): c is PlaceContext => (PLACE_CONTEXTS as readonly unknown[]).includes(c);

/** Builds a place from the form, or explains what's missing. Texts are trimmed; empty ones are left out. */
export function createPlace(id: string, input: NewPlace): Place | { readonly error: string } {
  const name = input.name.trim().slice(0, 80);
  if (!name) return { error: 'Give the place a name, even a working one ("the old mill").' };
  const texts = Object.fromEntries(PLACE_TEXT_FIELDS.flatMap((f) => (input[f]?.trim() ? [[f, input[f]!.trim()]] : [])));
  return {
    id,
    name,
    terrain: isTerrain(input.terrain) ? input.terrain : 'town',
    ...(isPlaceContext(input.context) ? { context: input.context } : {}),
    ...texts,
  };
}

/** The place with the form's changes. */
export function editPlace(place: Place, input: NewPlace): Place | { readonly error: string } {
  return createPlace(place.id, input);
}

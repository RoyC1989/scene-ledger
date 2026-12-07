import consequences from '../../data/guidance/consequences.json';
import moves from '../../data/guidance/moves.json';
import opportunities from '../../data/guidance/opportunities.json';
import referenceData from '../../data/guidance/reference.json';
import type { ThreatType } from '../campaign/npcs';
import type { Guidance } from '../core/guide';

/**
 * Our own guidance text, bundled with the app. The shape is checked by
 * guidance.test.ts, so the cast here is safe as long as the tests pass.
 */
export const guidance = { consequences, opportunities, ...moves } as unknown as Guidance;

/** An adversary type explained: what it is, how to use it, when not to, and an example. */
export interface TypeCard {
  readonly id: ThreatType;
  readonly name: string;
  readonly gist: string;
  readonly atTable: string;
  readonly notWhen: string;
  readonly example: string;
}

/** Plain-language reference text for the Reference view, also our own words. */
export interface Reference {
  readonly tiers: readonly string[];
  readonly adversaryTypes: readonly TypeCard[];
  readonly conditions: readonly { readonly name: string; readonly text: string }[];
  readonly conditionNote: string;
}

export const reference = referenceData as Reference;

/** The card for a threat type (every type has one; guidance.test.ts checks it). */
export function typeCard(type: ThreatType): TypeCard {
  return reference.adversaryTypes.find((t) => t.id === type)!;
}

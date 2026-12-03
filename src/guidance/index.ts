import consequences from '../../data/guidance/consequences.json';
import moves from '../../data/guidance/moves.json';
import opportunities from '../../data/guidance/opportunities.json';
import referenceData from '../../data/guidance/reference.json';
import type { Guidance } from '../core/guide';

/**
 * Our own guidance text, bundled with the app. The shape is checked by
 * guidance.test.ts, so the cast here is safe as long as the tests pass.
 */
export const guidance = { consequences, opportunities, ...moves } as unknown as Guidance;

/** Plain-language reference text for the Reference view, also our own words. */
export interface Reference {
  readonly tiers: readonly string[];
  readonly adversaryTypes: readonly { readonly name: string; readonly gist: string; readonly atTable: string }[];
  readonly conditions: readonly { readonly name: string; readonly text: string }[];
  readonly conditionNote: string;
}

export const reference: Reference = referenceData;

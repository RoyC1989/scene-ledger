import consequences from '../../data/guidance/consequences.json';
import moves from '../../data/guidance/moves.json';
import opportunities from '../../data/guidance/opportunities.json';
import type { Guidance } from '../core/guide';

/**
 * Our own guidance text, bundled with the app. The shape is checked by
 * guidance.test.ts, so the cast here is safe as long as the tests pass.
 */
export const guidance = { consequences, opportunities, ...moves } as unknown as Guidance;

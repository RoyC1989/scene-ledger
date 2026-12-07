import type { Ancestry } from './party';

/** How an NPC feels about the party, from worst to best. The portrait's backdrop shows it. */
export const ATTITUDES = ['hostile', 'wary', 'neutral', 'friendly', 'devoted'] as const;
export type Attitude = (typeof ATTITUDES)[number];

/**
 * The adversary types, roughly from least to most dangerous, then the ones with a special role.
 * An NPC without a type is townsfolk: not meant to be fought.
 */
export const THREAT_TYPES = ['minion', 'standard', 'bruiser', 'leader', 'solo', 'horde', 'ranged', 'skulk', 'support', 'social'] as const;
export type ThreatType = (typeof THREAT_TYPES)[number];

/** What an NPC looks like: an ancestry's silhouette, or a hooded stranger who gives nothing away. */
export type NpcLook = Ancestry | 'stranger';

export const capitalised = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1);

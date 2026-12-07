import type { ThreatType } from './npcs';

/** A plain question about the foe; "yes" settles its type. */
export interface TypeQuestion {
  readonly ask: string;
  readonly yes: ThreatType;
}

/**
 * "Which type is this?": asked in this order, the first "yes" wins. The rarer, more telling
 * roles come first, so a dragon that also hits hard is a Solo, not a Bruiser.
 * All "no" means a Standard foe.
 */
export const TYPE_QUESTIONS: readonly TypeQuestion[] = [
  { ask: 'Is the challenge talking rather than fighting?', yes: 'social' },
  { ask: 'Does it take on the whole party by itself?', yes: 'solo' },
  { ask: 'Is it a crowd that moves as one: a swarm, a mob, a pack?', yes: 'horde' },
  { ask: 'Are there lots of them, each going down at the first real hit?', yes: 'minion' },
  { ask: 'Does it give orders or call in more foes?', yes: 'leader' },
  { ask: 'Does it hit hard and take a beating?', yes: 'bruiser' },
  { ask: 'Does it strike from a distance?', yes: 'ranged' },
  { ask: 'Does it ambush, hide and slip away?', yes: 'skulk' },
  { ask: 'Does it mostly help its allies or hinder the party?', yes: 'support' },
];

/** After answering question `step`: the next question to ask, or the type it settles on. */
export function afterAnswer(step: number, yes: boolean): { readonly step: number } | { readonly type: ThreatType } {
  const question = TYPE_QUESTIONS[step];
  if (!question) return { type: 'standard' };
  if (yes) return { type: question.yes };
  return step + 1 < TYPE_QUESTIONS.length ? { step: step + 1 } : { type: 'standard' };
}

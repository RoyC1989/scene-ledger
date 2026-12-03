/** The five results of an action roll. */
export const OUTCOMES = ['critical', 'successHope', 'successFear', 'failureHope', 'failureFear'] as const;
export type Outcome = (typeof OUTCOMES)[number];

/** How the GM's move should feel: none (no move needed), soft (gives an opening) or hard (no opening). */
export type MoveFraming = 'none' | 'soft' | 'hard';

/** How big the cost should be: none, minor or major. */
export type ConsequenceWeight = 'none' | 'minor' | 'major';

export interface OutcomeInfo {
  readonly label: string;
  readonly success: boolean;
  readonly withFear: boolean;
  readonly framing: MoveFraming;
  readonly weight: ConsequenceWeight;
}

const INFO: Readonly<Record<Outcome, OutcomeInfo>> = {
  critical: { label: 'Critical', success: true, withFear: false, framing: 'none', weight: 'none' },
  successHope: { label: 'Success with Hope', success: true, withFear: false, framing: 'none', weight: 'none' },
  successFear: { label: 'Success with Fear', success: true, withFear: true, framing: 'hard', weight: 'minor' },
  failureHope: { label: 'Failure with Hope', success: false, withFear: false, framing: 'soft', weight: 'minor' },
  failureFear: { label: 'Failure with Fear', success: false, withFear: true, framing: 'hard', weight: 'major' },
};

export function outcomeInfo(outcome: Outcome): OutcomeInfo {
  return INFO[outcome];
}

/** A roll with Fear gives the GM a Fear. */
export function gainsFear(outcome: Outcome): boolean {
  return INFO[outcome].withFear;
}

/** Whether the GM should introduce a cost (consequence, complication) on this outcome. */
export function callsForConsequence(outcome: Outcome): boolean {
  return INFO[outcome].weight !== 'none';
}

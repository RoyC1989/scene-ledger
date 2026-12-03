import { describe, expect, it } from 'vitest';
import { SEVERITIES } from '../core/damage';
import type { ConsequenceOutcome, OpportunityOutcome } from '../core/guide';
import { COSTS } from '../core/guide';
import { OUTCOMES } from '../core/outcomes';
import { CONTEXTS } from '../core/scene';
import { TIERS } from '../core/locked';
import { guidance, reference } from './index';

const CONSEQUENCE_OUTCOMES: readonly ConsequenceOutcome[] = ['successFear', 'failureHope', 'failureFear'];
const OPPORTUNITY_OUTCOMES: readonly OpportunityOutcome[] = ['critical', 'successHope'];

function allText(): string[] {
  const texts: string[] = [];
  for (const context of CONTEXTS) {
    for (const outcome of CONSEQUENCE_OUTCOMES)
      for (const severity of SEVERITIES) texts.push(...guidance.consequences[context][outcome][severity].map((s) => s.text));
    for (const outcome of OPPORTUNITY_OUTCOMES) texts.push(...guidance.opportunities[context][outcome]);
  }
  for (const outcome of OUTCOMES) texts.push(guidance.outcomes[outcome].headline, guidance.outcomes[outcome].framing);
  for (const cost of COSTS) texts.push(guidance.costs[cost].label, guidance.costs[cost].explain);
  for (const tier of TIERS) texts.push(...guidance.fearSpendByTier[`${tier}`]);
  texts.push(...reference.tiers, reference.conditionNote);
  for (const t of reference.adversaryTypes) texts.push(t.name, t.gist, t.atTable);
  for (const c of reference.conditions) texts.push(c.name, c.text);
  return texts;
}

describe('guidance data', () => {
  it('given every context, outcome and severity, when looked up, then there are at least two suggestions', () => {
    for (const context of CONTEXTS)
      for (const outcome of CONSEQUENCE_OUTCOMES)
        for (const severity of SEVERITIES)
          expect(guidance.consequences[context][outcome][severity].length, `${context}/${outcome}/${severity}`).toBeGreaterThanOrEqual(2);
  });

  it('given every context, when looking up a critical or a success with Hope, then there are at least two openings', () => {
    for (const context of CONTEXTS)
      for (const outcome of OPPORTUNITY_OUTCOMES)
        expect(guidance.opportunities[context][outcome].length, `${context}/${outcome}`).toBeGreaterThanOrEqual(2);
  });

  it('given every suggestion, when its costs are checked, then each is a known cost', () => {
    for (const context of CONTEXTS)
      for (const outcome of CONSEQUENCE_OUTCOMES)
        for (const severity of SEVERITIES)
          for (const { costs } of guidance.consequences[context][outcome][severity])
            for (const cost of costs) expect(COSTS).toContain(cost);
  });

  it('given a minor outcome, when its suggestions are checked, then none uses a major-only cost', () => {
    for (const context of CONTEXTS)
      for (const outcome of ['successFear', 'failureHope'] as const)
        for (const severity of SEVERITIES)
          for (const { text, costs } of guidance.consequences[context][outcome][severity])
            for (const cost of costs) expect(guidance.costs[cost].fits, text).toBe('both');
  });

  it('given every outcome, cost and tier, when looked up, then each has its text', () => {
    for (const outcome of OUTCOMES) expect(guidance.outcomes[outcome].headline).toBeTruthy();
    for (const cost of COSTS) expect(guidance.costs[cost].label).toBeTruthy();
    for (const tier of TIERS) expect(guidance.fearSpendByTier[`${tier}`].length).toBeGreaterThan(0);
  });

  it('given all guidance text, when checked for numbers, then it has no digits (rules numbers stay locked)', () => {
    for (const text of allText()) expect(text, text).not.toMatch(/\d/);
  });
});

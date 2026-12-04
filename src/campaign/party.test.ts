import { describe, expect, it } from 'vitest';
import { createPc, editPc, mark, toggleCondition, type NewPc, type Pc, trackState } from './party';

// Made-up sheet values for tests.
const sheet: NewPc = { name: 'Mira Vell', ancestry: 'elf', hpMax: 5, stressMax: 4, hopeMax: 3, major: 7, severe: 12 };
const mira = () => createPc('m', sheet) as Pc;

describe('createPc', () => {
  it('given a filled-in sheet, when created, then nothing is marked yet', () => {
    expect([mira().hp.marked, mira().stress.marked, mira().conditions]).toEqual([0, 0, []]);
  });

  it('given no name, when created, then it asks for one', () => {
    expect(createPc('m', { ...sheet, name: ' ' })).toEqual({ error: 'Give the character a name.' });
  });

  it('given a missing maximum, when created, then it asks for the sheet value', () => {
    expect('error' in createPc('m', { ...sheet, hpMax: Number.NaN })).toBe(true);
  });

  it('given Severe not above Major, when created, then it is refused', () => {
    expect('error' in createPc('m', { ...sheet, severe: 7 })).toBe(true);
  });
});

describe('mark', () => {
  it('given HP near its max, when more is marked, then it stops at the max', () => {
    expect(mark(mira(), 'hp', 9).hp.marked).toBe(5);
  });

  it('given nothing marked, when cleared, then it stays at 0', () => {
    expect(mark(mira(), 'stress', -1).stress.marked).toBe(0);
  });
});

describe('toggleCondition', () => {
  it('given no conditions, when one is toggled, then the PC has it', () => {
    expect(toggleCondition(mira(), 'Hidden').conditions).toEqual(['Hidden']);
  });

  it('given a condition, when toggled again in other case, then it is removed', () => {
    expect(toggleCondition(toggleCondition(mira(), 'Hidden'), 'hidden').conditions).toEqual([]);
  });
});

describe('editPc', () => {
  it('given marked HP above a lowered max, when edited, then the marks shrink to the new max', () => {
    const edited = editPc(mark(mira(), 'hp', 5), { ...sheet, hpMax: 3 }) as Pc;
    expect(edited.hp).toEqual({ marked: 3, max: 3 });
  });

  it('given conditions, when the sheet is edited, then the conditions stay', () => {
    expect((editPc(toggleCondition(mira(), 'Hidden'), sheet) as Pc).conditions).toEqual(['Hidden']);
  });
});

describe('trackState', () => {
  it('given empty slots to spare, when checked, then it is open', () => {
    expect(trackState({ marked: 2, max: 6 })).toBe('open');
  });

  it('given one empty slot, when checked, then it is the last one', () => {
    expect(trackState({ marked: 5, max: 6 })).toBe('last');
  });

  it('given every slot marked, when checked, then it is full', () => {
    expect(trackState({ marked: 6, max: 6 })).toBe('full');
  });
});

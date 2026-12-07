import { describe, expect, it } from 'vitest';
import { createPlace, editPlace, type NewPlace, type Place } from './places';

const input = (extra: Partial<NewPlace> = {}): NewPlace => ({ name: 'The old mill', terrain: 'hills', ...extra });

describe('createPlace', () => {
  it('given only a name and a terrain, when created, then the place has just those', () => {
    expect(createPlace('p', input())).toEqual({ id: 'p', name: 'The old mill', terrain: 'hills' });
  });

  it('given an empty name, when created, then it asks for one', () => {
    expect(createPlace('p', input({ name: '  ' }))).toHaveProperty('error');
  });

  it('given texts with spaces around them, when created, then they are trimmed', () => {
    expect(createPlace('p', input({ mood: '  hushed  ' }))).toHaveProperty('mood', 'hushed');
  });

  it('given an empty text, when created, then it is left out', () => {
    expect(createPlace('p', input({ dangers: ' ' }))).not.toHaveProperty('dangers');
  });

  it('given a scene type, when created, then the place keeps it', () => {
    expect(createPlace('p', input({ context: 'social' }))).toHaveProperty('context', 'social');
  });

  it('given combat as the scene type, when created, then it is left out', () => {
    expect(createPlace('p', input({ context: 'combat' as never }))).not.toHaveProperty('context');
  });

  it('given an unknown terrain, when created, then it falls back to a town', () => {
    expect(createPlace('p', input({ terrain: 'moon' as never }))).toHaveProperty('terrain', 'town');
  });
});

describe('editPlace', () => {
  const place = createPlace('p', input({ secret: 'the miller is a spy' })) as Place;

  it('given a cleared text, when edited, then it is gone', () => {
    expect(editPlace(place, input())).not.toHaveProperty('secret');
  });

  it('given a change, when edited, then the id stays', () => {
    expect(editPlace(place, input({ name: 'The burnt mill' }))).toMatchObject({ id: 'p', name: 'The burnt mill' });
  });
});

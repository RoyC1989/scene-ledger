import { describe, expect, it } from 'vitest';
import { createNpc, type Npc } from '../../campaign/npcs';
import { createPlace, type NewPlace, type Place } from '../../campaign/places';
import { placesHtml } from './view';

const place = (id: string, name: string, extra: Partial<NewPlace> = {}) => createPlace(id, { name, terrain: 'town', ...extra }) as Place;

describe('placesHtml', () => {
  it('given no places, when drawn, then it explains what Places is for', () => {
    expect(placesHtml([], {})).toContain('No places yet');
  });

  it('given several places, when drawn, then the newest comes first', () => {
    const html = placesHtml([place('a', 'Ashford'), place('b', 'Brightwater')], {});
    expect(html.indexOf('Brightwater')).toBeLessThan(html.indexOf('Ashford'));
  });

  it('given a usual scene, when drawn, then the tile says so', () => {
    expect(placesHtml([place('a', 'The market', { context: 'social' })], {})).toContain('Town · usually social');
  });

  it('given a secret, when the GM opens the card, then it shows, marked as GM only', () => {
    expect(placesHtml([place('a', 'The mill', { secret: 'a smugglers\' den' })], { openId: 'a' })).toContain('Secret (GM only)</dt><dd>a smugglers&#39; den');
  });

  it('given a closed card, when drawn, then the secret is not on the page', () => {
    expect(placesHtml([place('a', 'The mill', { secret: 'smugglers' })], {})).not.toContain('smugglers');
  });

  it('given a place with nothing written, when opened, then the card offers to fill it in', () => {
    expect(placesHtml([place('a', 'The mill')], { openId: 'a' })).toContain('Nothing written yet');
  });

  it('given the edit form, when drawn, then the usual scene is selected', () => {
    expect(placesHtml([place('a', 'The pass', { context: 'traversal' })], { openId: 'a', form: 'edit' })).toContain('<option value="traversal" selected>');
  });

  it('given a name with markup, when drawn, then it is escaped', () => {
    expect(placesHtml([place('a', '<b>Mill</b>')], { openId: 'a' })).not.toContain('<b>Mill');
  });
});

describe("who's there", () => {
  const mill = place('m', 'The mill');
  const inn = place('i', 'The inn');
  const hesk = { ...(createNpc('h', { name: 'Hesk', look: 'dwarf', attitude: 'wary', placeId: 'm' }) as Npc) };
  const ada = { ...(createNpc('a', { name: 'Ada', look: 'human', attitude: 'friendly', placeId: 'i' }) as Npc) };

  it('given someone usually at the place, when its card opens, then their token links to their card', () => {
    expect(placesHtml([mill, inn], { openId: 'm' }, [hesk, ada])).toContain('href="#/cast/h"');
  });

  it('given someone usually elsewhere, when the card opens, then they are offered with where they are now', () => {
    expect(placesHtml([mill, inn], { openId: 'm' }, [hesk, ada])).toContain('Ada (now at The inn)');
  });

  it('given someone already here, when the card opens, then they are not offered again', () => {
    expect(placesHtml([mill, inn], { openId: 'm' }, [hesk, ada])).not.toContain('<option value="h">');
  });

  it('given people at a place, when the list is drawn, then its tile counts them', () => {
    expect(placesHtml([mill], {}, [hesk])).toContain('1 person');
  });
});

import { describe, expect, it } from 'vitest';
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

import * as active from '../../campaign/active';
import { addEncounter, addNpc, currentTable, joinScene, presentNpcs, startNextScene, updateEncounter, type Campaign } from '../../campaign/campaign';
import { adversariesOf, createEncounter, editEncounter, newAdversaries, withAdversary, withoutAdversary, type Encounter } from '../../campaign/encounters';
import { isTier } from '../../core/tiers';
import { lockedData, tableRules } from '../../locked/state';
import { hrefFor } from '../../shell/router';
import { handleCardChange, readFightInput, showFormError } from '../cast/actions';
import type { Module } from '../module';
import { fightsHtml, type FightsContext, type FightsUi } from './view';

const ui: FightsUi = {};

function context(c: Campaign): FightsContext {
  const locked = lockedData();
  return {
    npcs: c.npcs,
    partyCount: c.party.length,
    sceneTier: currentTable(c, tableRules()).scene.tier,
    presentIds: presentNpcs(c, tableRules()).map((p) => p.id),
    ...(locked ? { locked } : {}),
  };
}

function draw(root: HTMLElement): void {
  const c = active.campaign();
  root.innerHTML = fightsHtml(c.encounters, ui, context(c));
  root.querySelector<HTMLElement>('[autofocus]')?.focus();
}

const edit = (id: string, update: (e: Encounter) => Encounter | undefined) => active.change((c, now) => updateEncounter(c, id, update, now));

/** Everyone in the fight who isn't in the scene yet joins it. */
function bringIn(c: Campaign, encounter: Encounter, now: Date): Campaign {
  return adversariesOf(encounter, c.npcs).reduce((next, npc) => joinScene(next, npc, now), c);
}

function onClick(root: HTMLElement, button: HTMLButtonElement): void {
  const { act, openFight, removeAdversary, deleteFight, bring, startScene } = button.dataset;
  const encounter = active.campaign().encounters.find((e) => e.id === (deleteFight ?? bring ?? startScene ?? ui.openId));
  if (act === 'new-fight' || act === 'cancel-fight') {
    ui.adding = act === 'new-fight';
    ui.error = undefined;
    draw(root);
  } else if (openFight) {
    ui.error = undefined;
    location.hash = hrefFor('fights', openFight);
  } else if (removeAdversary && encounter) {
    edit(encounter.id, (e) => withoutAdversary(e, removeAdversary));
  } else if (deleteFight && encounter) {
    location.hash = hrefFor('fights');
    active.changeUndoable(`"${encounter.name}" deleted.`, (c, now) => updateEncounter(c, encounter.id, () => undefined, now));
  } else if (bring && encounter) {
    const count = adversariesOf(encounter, active.campaign().npcs).length;
    location.hash = hrefFor('table');
    active.changeUndoable(`"${encounter.name}": ${count} ${count === 1 ? 'adversary joins' : 'adversaries join'} the scene.`, (c, now) => bringIn(c, encounter, now));
  } else if (startScene && encounter) {
    const scene = { ...currentTable(active.campaign(), tableRules()).scene, name: encounter.name, context: 'combat' as const, tier: encounter.tier };
    location.hash = hrefFor('table');
    active.changeUndoable(`"${encounter.name}" started; the last scene is filed in Recap.`, (c, now) => bringIn(startNextScene(c, scene, now, tableRules()), encounter, now));
  }
}

function onSubmit(root: HTMLElement, form: HTMLFormElement): void {
  const data = new FormData(form);
  const encounter = active.campaign().encounters.find((e) => e.id === ui.openId);
  if (form.dataset.form === 'new-fight') {
    const tier = Number(data.get('tier'));
    const made = createEncounter(crypto.randomUUID(), String(data.get('name') ?? ''), isTier(tier) ? tier : 1);
    if ('error' in made) {
      ui.error = made.error;
      return draw(root);
    }
    ui.adding = false;
    ui.error = undefined;
    location.hash = hrefFor('fights', made.id);
    active.change((c, now) => addEncounter(c, made, now));
  } else if (form.dataset.form === 'add-adversary' && encounter) {
    const id = String(data.get('npc') ?? '');
    if (id) edit(encounter.id, (e) => withAdversary(e, id));
  } else if (form.dataset.form === 'new-adversary' && encounter) {
    const input = readFightInput(form);
    if (!input) return;
    const made = newAdversaries(() => crypto.randomUUID(), String(data.get('name') ?? ''), input);
    if ('error' in made) return showFormError(form, made.error);
    active.change((c, now) =>
      made.reduce((next, npc) => updateEncounter(addNpc(next, npc, now), encounter.id, (e) => withAdversary(e, npc.id), now), c),
    );
  }
}

/** The fight's settings save as soon as they change. */
function onChange(target: HTMLElement, encounter: Encounter | undefined): void {
  if (!encounter) return;
  const input = target as HTMLInputElement;
  const { setting, option } = input.dataset;
  if (option === 'easier' || option === 'harder' || option === 'extraDamage') edit(encounter.id, (e) => editEncounter(e, { [option]: input.checked }));
  else if (setting === 'name') edit(encounter.id, (e) => editEncounter(e, { name: input.value }));
  else if (setting === 'tier' && isTier(Number(input.value))) edit(encounter.id, (e) => editEncounter(e, { tier: Number(input.value) as Encounter['tier'] }));
  else if (setting === 'partySize') edit(encounter.id, (e) => editEncounter(e, { partySize: input.value.trim() ? Number(input.value) : undefined }));
}

export const fights: Module = {
  id: 'fights',
  label: 'Fights',
  render(root, rest) {
    // The open fight is in the route (`#/fights/<id>`), so links and the back button work.
    const exists = active.campaign().encounters.some((e) => e.id === rest[0]);
    ui.openId = exists ? rest[0] : undefined;
    if (ui.openId) ui.adding = false;
    draw(root);

    root.addEventListener('click', (event) => {
      const button = (event.target as HTMLElement).closest('button');
      if (!button || (button.closest('form') && button.type === 'submit')) return;
      onClick(root, button);
    });
    root.addEventListener('submit', (event) => {
      event.preventDefault();
      onSubmit(root, event.target as HTMLFormElement);
    });
    root.addEventListener('change', (event) => {
      handleCardChange(event.target);
      onChange(event.target as HTMLElement, active.campaign().encounters.find((e) => e.id === ui.openId));
    });
  },
};

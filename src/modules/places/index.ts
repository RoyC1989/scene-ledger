import * as active from '../../campaign/active';
import { addPlace, updateNpc, updatePlace } from '../../campaign/campaign';
import { withPlace } from '../../campaign/npcs';
import { createPlace, editPlace } from '../../campaign/places';
import { hrefFor } from '../../shell/router';
import type { Module } from '../module';
import { placesHtml, readPlaceForm, type PlacesUi } from './view';

const ui: PlacesUi = {};
let dialogWasOpen = false;

function closeCard(): void {
  ui.form = undefined;
  ui.error = undefined;
  ui.openId = undefined;
}

/** Shows the card or form as a modal, animated only when it first opens. */
function draw(root: HTMLElement): void {
  const c = active.campaign();
  root.innerHTML = placesHtml(c.places, ui, c.npcs);
  const dialog = root.querySelector<HTMLDialogElement>('dialog.place-dialog');
  if (dialog) {
    if (dialogWasOpen) dialog.classList.add('steady');
    dialog.showModal();
  }
  dialogWasOpen = !!dialog;
}

/** The open place is in the route (`#/places/<id>`), so links and the back button work. */
function open(id: string | undefined): void {
  location.hash = id ? hrefFor('places', id) : hrefFor('places');
}

function submit(root: HTMLElement, form: HTMLFormElement): void {
  if (form.dataset.form === 'place-npc') {
    const npcId = String(new FormData(form).get('npc') ?? '');
    const placeId = ui.openId;
    if (npcId && placeId) active.change((c, now) => updateNpc(c, npcId, (n) => withPlace(n, placeId), now));
    return;
  }
  const input = readPlaceForm(form);
  const editing = form.dataset.mode === 'edit' ? active.campaign().places.find((p) => p.id === ui.openId) : undefined;
  const result = editing ? editPlace(editing, input) : createPlace(crypto.randomUUID(), input);
  if ('error' in result) {
    ui.error = result.error;
    return draw(root);
  }
  ui.form = undefined;
  ui.error = undefined;
  if (!editing) open(result.id);
  active.change((c, now) => (editing ? updatePlace(c, result.id, () => result, now) : addPlace(c, result, now)));
}

function onClick(root: HTMLElement, button: HTMLButtonElement): void {
  const { place, act, removePlace, unplace } = button.dataset;
  if (place) open(place);
  else if (unplace) active.change((c, now) => updateNpc(c, unplace, (n) => withPlace(n, undefined), now));
  else if (act === 'close-place') open(undefined);
  else if (act === 'add-place') {
    ui.form = 'add';
    ui.error = undefined;
    draw(root);
  } else if (act === 'edit-place' || act === 'cancel-place') {
    ui.form = act === 'edit-place' ? 'edit' : undefined;
    ui.error = undefined;
    draw(root);
  } else if (removePlace) {
    const name = active.campaign().places.find((p) => p.id === removePlace)?.name ?? 'The place';
    open(undefined);
    active.changeUndoable(`${name} removed from Places.`, (c, now) => updatePlace(c, removePlace, () => undefined, now));
  }
}

export const places: Module = {
  id: 'places',
  label: 'Places',
  render(root, rest) {
    const id = active.campaign().places.some((p) => p.id === rest[0]) ? rest[0] : undefined;
    // Another place (or none) in the route closes the form that was open.
    if (id !== ui.openId) closeCard();
    ui.openId = id;
    draw(root);

    root.addEventListener('submit', (event) => {
      const form = event.target as HTMLFormElement;
      if (form.dataset.form !== 'place' && form.dataset.form !== 'place-npc') return;
      event.preventDefault();
      submit(root, form);
    });

    // Esc closes the dialog, like a click on the dimmed page around it.
    root.addEventListener(
      'close',
      (event) => {
        const dialog = event.target as HTMLElement;
        // A redraw removes the open dialog too; only a dialog still on the page was really closed.
        if (!dialog.matches('dialog.place-dialog') || !dialog.isConnected) return;
        if (ui.openId) return open(undefined);
        closeCard();
        draw(root);
      },
      true,
    );

    root.addEventListener('click', (event) => {
      const target = event.target as HTMLElement;
      if (target.matches('dialog.place-dialog')) return (target as HTMLDialogElement).close();
      const button = target.closest('button');
      if (!button || (button.closest('form') && button.type === 'submit')) return;
      onClick(root, button);
    });
  },
};

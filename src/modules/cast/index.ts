import * as active from '../../campaign/active';
import { addNpc, updateNpc } from '../../campaign/campaign';
import { ATTITUDES, createNpc, editNpc, withAttitude, withVariant, type Attitude } from '../../campaign/npcs';
import { lookCount, shownVariant } from '../../ui/portraits';
import type { Module } from '../module';
import { castHtml, readNpcForm, type CastUi } from './cards';

const ui: CastUi = {};
/** The button to focus again after the next redraw (every change redraws the view, open dialog included). */
let refocus: string | undefined;
let dialogWasOpen = false;
let watchingRoute = false;

function closeCard(): void {
  ui.openId = undefined;
  ui.form = undefined;
  ui.error = undefined;
}

/** A selector for the same button after a redraw, from its data attributes. */
function selectorFor(button: HTMLElement): string {
  return Object.entries(button.dataset)
    .map(([key, value]) => `[data-${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}="${CSS.escape(value ?? '')}"]`)
    .join('');
}

/** Shows the card or form as a modal, animated only when it first opens. */
function showDialog(root: HTMLElement): void {
  const dialog = root.querySelector<HTMLDialogElement>('dialog.npc-dialog');
  if (!dialog) {
    dialogWasOpen = false;
    return;
  }
  if (dialogWasOpen) dialog.classList.add('steady');
  dialog.showModal();
  dialogWasOpen = true;
  const again = refocus ? dialog.querySelector<HTMLElement>(refocus) : null;
  refocus = undefined;
  if (again && !(again as HTMLButtonElement).disabled) again.focus();
}

function draw(root: HTMLElement): void {
  root.innerHTML = castHtml(active.campaign().npcs, ui);
  showDialog(root);
}

function submit(root: HTMLElement, form: HTMLFormElement): void {
  const input = readNpcForm(form);
  const editing = form.dataset.mode === 'edit' ? active.campaign().npcs.find((n) => n.id === ui.openId) : undefined;
  const result = editing ? editNpc(editing, input) : createNpc(crypto.randomUUID(), input);
  if ('error' in result) {
    ui.error = result.error;
    return draw(root);
  }
  closeCard();
  ui.openId = result.id;
  active.change((c, now) => (editing ? updateNpc(c, result.id, () => result, now) : addNpc(c, result, now)));
}

function onClick(root: HTMLElement, button: HTMLButtonElement): void {
  const { npc, act, id, attitude, removeNpc } = button.dataset;
  if (button.closest('dialog')) refocus = selectorFor(button);
  if (npc) {
    closeCard();
    ui.openId = npc;
    draw(root);
  } else if (act === 'close-npc') {
    closeCard();
    draw(root);
  } else if (act === 'add-npc') {
    closeCard();
    ui.form = 'add';
    draw(root);
  } else if (act === 'edit-npc' || act === 'cancel-npc') {
    ui.form = act === 'edit-npc' ? 'edit' : undefined;
    ui.error = undefined;
    if (act === 'cancel-npc' && !ui.openId) closeCard();
    draw(root);
  } else if (attitude && id && (ATTITUDES as readonly string[]).includes(attitude)) {
    active.change((c, now) => updateNpc(c, id, (n) => withAttitude(n, attitude as Attitude), now));
  } else if (act === 'another-look' && id) {
    active.change((c, now) => updateNpc(c, id, (n) => withVariant(n, (shownVariant(n.name, n.look, n.variant) + 1) % lookCount(n.look)), now));
  } else if (removeNpc) {
    const name = active.campaign().npcs.find((n) => n.id === removeNpc)?.name ?? 'The NPC';
    closeCard();
    active.changeUndoable(`${name} left the cast.`, (c, now) => updateNpc(c, removeNpc, () => undefined, now));
  }
}

export const cast: Module = {
  id: 'cast',
  label: 'Cast',
  render(root) {
    if (!watchingRoute) {
      // Leaving the view closes the open card, so it doesn't pop up again on the way back.
      window.addEventListener('hashchange', closeCard);
      watchingRoute = true;
    }
    draw(root);

    root.addEventListener('submit', (event) => {
      const form = event.target as HTMLFormElement;
      if (form.dataset.form !== 'npc') return;
      event.preventDefault();
      submit(root, form);
    });

    // Esc closes the dialog; so does a click on the dimmed page around it (the click lands on the dialog itself).
    root.addEventListener(
      'close',
      (event) => {
        const dialog = event.target as HTMLElement;
        // A redraw removes the open dialog too; only a dialog still on the page was really closed.
        if (!dialog.matches('dialog.npc-dialog') || !dialog.isConnected) return;
        closeCard();
        draw(root);
      },
      true,
    );

    root.addEventListener('click', (event) => {
      const target = event.target as HTMLElement;
      if (target.matches('dialog.npc-dialog')) return (target as HTMLDialogElement).close();
      const button = target.closest('button');
      if (!button || (button.closest('form') && button.type === 'submit')) return;
      onClick(root, button);
    });
  },
};

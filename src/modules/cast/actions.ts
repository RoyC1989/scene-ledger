import * as active from '../../campaign/active';
import { updateNpc } from '../../campaign/campaign';
import { ATTITUDES, THREAT_TYPES, downMinions, endFight, makeFight, markNpc, withAttitude, withVariant, type Attitude, type ThreatType } from '../../campaign/npcs';
import { afterAnswer } from '../../campaign/type-helper';
import { lookCount, shownVariant } from '../../ui/portraits';

/** Shows one step of the type helper: a question, or the card of the type it settled on. */
function showHelperStep(helper: HTMLElement, next: { readonly step: number } | { readonly type: string }): void {
  const step = 'step' in next ? String(next.step) : undefined;
  const type = 'type' in next ? next.type : undefined;
  for (const el of helper.querySelectorAll<HTMLElement>('[data-helper-step]')) el.hidden = el.dataset.helperStep !== step;
  for (const el of helper.querySelectorAll<HTMLElement>('[data-helper-result]')) el.hidden = el.dataset.helperResult !== type;
  helper.querySelector<HTMLElement>('[data-helper-step]:not([hidden]) button, [data-helper-result]:not([hidden]) button')?.focus();
}

/**
 * Taps in the type helper. They only show and hide parts of the page (nothing is saved),
 * and "Use …" picks that type in the fight form. Returns whether it handled the tap.
 */
function handleHelperTap(button: HTMLElement): boolean {
  const helper = button.closest<HTMLDetailsElement>('details.type-helper');
  if (!helper) return false;
  const { helperAnswer, answerStep, useType } = button.dataset;
  if (helperAnswer) showHelperStep(helper, afterAnswer(Number(answerStep), helperAnswer === 'yes'));
  else if ('helperRestart' in button.dataset) showHelperStep(helper, { step: 0 });
  else if (useType) {
    const select = helper.closest('form')?.querySelector<HTMLSelectElement>('select[name="type"]');
    if (select) select.value = useType;
    helper.open = false;
    showHelperStep(helper, { step: 0 });
    select?.focus();
  }
  return true;
}

/**
 * Taps that work the same on an NPC card wherever it's open (Cast or Table): an attitude chip,
 * or Another look. Returns whether it handled the tap.
 */
export function handleCardTap(button: HTMLElement): boolean {
  if (handleHelperTap(button)) return true;
  const { act, id, attitude } = button.dataset;
  if (attitude && id && (ATTITUDES as readonly string[]).includes(attitude)) {
    active.change((c, now) => updateNpc(c, id, (n) => withAttitude(n, attitude as Attitude), now));
    return true;
  }
  if (act === 'another-look' && id) {
    active.change((c, now) => updateNpc(c, id, (n) => withVariant(n, (shownVariant(n.name, n.look, n.variant) + 1) % lookCount(n.look)), now));
    return true;
  }
  const { npcMark, delta, npcDown, endFight: ending } = button.dataset;
  if (npcMark && id) {
    active.change((c, now) => updateNpc(c, id, (n) => markNpc(n, npcMark === 'stress' ? 'stress' : 'hp', Number(delta)), now));
    return true;
  }
  if (npcDown) {
    active.change((c, now) => updateNpc(c, npcDown, (n) => downMinions(n, Number(delta)), now));
    return true;
  }
  if (ending) {
    const name = active.campaign().npcs.find((n) => n.id === ending)?.name ?? 'The NPC';
    active.changeUndoable(`${name} is out of the fight.`, (c, now) => updateNpc(c, ending, endFight, now));
    return true;
  }
  return false;
}

/**
 * The fight form on an NPC card, wherever it's open. A problem shows in the form itself, so the
 * view doesn't need to remember it. Returns whether the form was the fight form.
 */
export function handleCardSubmit(form: HTMLFormElement): boolean {
  if (form.dataset.form !== 'fight') return false;
  const id = form.dataset.id ?? '';
  const data = new FormData(form);
  const n = (key: string) => (String(data.get(key) ?? '').trim() === '' ? Number.NaN : Number(data.get(key)));
  const type = String(data.get('type')) as ThreatType;
  if (!THREAT_TYPES.includes(type)) return true;
  const difficulty = n('difficulty');
  const input = { type, hpMax: n('hpMax'), stressMax: Number.isNaN(n('stressMax')) ? 0 : n('stressMax'), count: Number.isNaN(n('count')) ? 1 : n('count'), ...(Number.isNaN(difficulty) ? {} : { difficulty }) };
  const npc = active.campaign().npcs.find((x) => x.id === id);
  if (!npc) return true;
  const result = makeFight(npc, input);
  if ('error' in result) {
    const where = form.querySelector<HTMLElement>('[data-fight-error]');
    if (where) {
      where.textContent = result.error;
      where.classList.add('warn-text');
    }
    return true;
  }
  active.change((c, now) => updateNpc(c, id, () => result, now));
  return true;
}

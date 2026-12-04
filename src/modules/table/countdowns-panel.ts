import { COUNTDOWN_KINDS, LOOP_MODES, goesOffNext, isDone, type Countdown, type CountdownKind, type LoopMode } from '../../core/countdowns';
import type { DynamicCountdownChart } from '../../core/locked';
import type { TableState } from '../../core/scene';
import { esc } from '../../ui/html';
import { KIND_LABELS, LOOP_LABELS, describeCountdown, ringFraction, type CountdownForm } from './countdowns-model';

const RING_COLOUR: Readonly<Record<CountdownKind, string>> = {
  standard: 'var(--stress)',
  progress: 'var(--accent)',
  consequence: 'var(--hp)',
  longTerm: 'var(--hope)',
};
const CIRCUMFERENCE = 2 * Math.PI * 12;

function ring(c: Countdown): string {
  const gap = CIRCUMFERENCE * (1 - ringFraction(c));
  return `<svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="12" fill="none" stroke="#ffffff1a" stroke-width="3"/><circle cx="15" cy="15" r="12" fill="none" stroke="${RING_COLOUR[c.kind]}" stroke-width="3" stroke-dasharray="${CIRCUMFERENCE.toFixed(1)}" stroke-dashoffset="${gap.toFixed(1)}" transform="rotate(-90 15 15)" stroke-linecap="round"/><text x="15" y="15">${c.value}</text></svg>`;
}

const SOON: Readonly<Record<NonNullable<ReturnType<typeof goesOffNext>>, string>> = {
  roll: 'Goes off on the next roll',
  someRolls: 'Can go off on the next roll',
  rest: 'Goes off at the next rest',
};

function row(c: Countdown, justWent: boolean, chart: DynamicCountdownChart | undefined): string {
  const id = esc(c.id);
  const soon = justWent ? undefined : goesOffNext(c, chart);
  const tick = isDone(c) ? '<span class="muted small">Done</span>' : `<button data-tick="${id}">Tick</button>`;
  return `<div class="countdown${isDone(c) ? ' done' : ''}${justWent ? ' went' : ''}${soon ? ` soon ${soon}` : ''}">
  ${ring(c)}
  <span>${esc(c.name)}<small>${justWent ? '<b>Reached 0 just now</b> · ' : ''}${soon ? `<b>${SOON[soon]}</b> · ` : ''}${esc(describeCountdown(c, chart !== undefined))}</small></span>
  <span class="row tight">${tick}<button class="ghost" data-back="${id}" title="Wind back one" aria-label="Wind back ${esc(c.name)}"${c.value >= c.start ? ' disabled' : ''}>↺</button><button class="ghost" data-remove="${id}" aria-label="Remove ${esc(c.name)}">×</button></span>
</div>`;
}

function options<T extends string>(values: readonly T[], labels: Readonly<Record<T, string>>, selected?: string): string {
  return values.map((v) => `<option value="${v}"${v === selected ? ' selected' : ''}>${esc(labels[v])}</option>`).join('');
}

/** `chart` is the dynamic countdown chart, there only while the numbers are unlocked. */
export function countdownsHtml(table: TableState, draft: Partial<CountdownForm>, error: string | undefined, chart: DynamicCountdownChart | undefined): string {
  const last = table.log.at(-1);
  const went = new Set(last?.triggered ?? []);
  const rows = table.countdowns.map((c) => row(c, went.has(c.id), chart)).join('');
  const kinds = options([...COUNTDOWN_KINDS, 'pair'] as const, { ...KIND_LABELS, pair: 'A race: progress against consequence' }, draft.kind);
  return `
<section class="glass panel countdowns" aria-label="Countdowns">
  <div class="panel-head"><h2>Countdowns</h2><button class="ghost" data-act="rest" title="Long-term countdowns move on a rest">Rest</button></div>
  ${rows || '<p class="muted small">No countdowns in this scene.</p>'}
  <details class="add-countdown" data-keep="add-countdown"${error ? ' open' : ''}>
    <summary>+ Add a countdown</summary>
    <form data-form="countdown" class="stack-form">
      <label class="field">Name <input name="name" maxlength="80" value="${esc(draft.name ?? '')}" placeholder="The ropes give way"></label>
      <label class="field">Kind <select name="kind">${kinds}</select></label>
      <label class="field">Start <input name="start" size="6" value="${esc(draft.start ?? '4')}" title="A number, or dice like 1d6 for a random start"></label>
      <label class="field">At 0 <select name="loop">${options(LOOP_MODES, LOOP_LABELS, draft.loop)}</select></label>
      <fieldset class="rival">
        <legend class="muted small">The consequence it races</legend>
        <label class="field">Name <input name="rivalName" maxlength="80" value="${esc(draft.rivalName ?? '')}" placeholder="The bridge collapses"></label>
        <label class="field">Start <input name="rivalStart" size="6" value="${esc(draft.rivalStart ?? '4')}"></label>
      </fieldset>
      ${error ? `<p class="warn">${esc(error)}</p>` : ''}
      <p class="row"><button>Add</button><span class="muted small">Start can be dice, like 1d6, for a random start.</span></p>
    </form>
  </details>
</section>`;
}

export function readCountdownForm(form: HTMLFormElement): CountdownForm {
  const data = new FormData(form);
  const text = (key: string) => String(data.get(key) ?? '');
  return {
    name: text('name'),
    kind: text('kind') as CountdownKind | 'pair',
    start: text('start'),
    loop: text('loop') as LoopMode,
    rivalName: text('rivalName'),
    rivalStart: text('rivalStart'),
  };
}

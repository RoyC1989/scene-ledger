import { COUNTDOWN_KINDS, LOOP_MODES } from '../../core/countdowns';
import { COSTS } from '../../core/guide';
import { OUTCOMES, outcomeInfo } from '../../core/outcomes';
import { TIERS, type TierBenchmarks } from '../../core/locked';
import { guidance, reference } from '../../guidance';
import { lockedData } from '../../locked/state';
import { esc } from '../../ui/html';
import { typeCardHtml } from '../../ui/type-card';
import type { Module } from '../module';
import { KIND_LABELS, LOOP_LABELS } from '../table/countdowns-model';

const FRAMING = { none: 'No move needed', soft: 'Soft move', hard: 'Hard move' } as const;

function section(id: string, title: string, body: string): string {
  return `<section class="glass panel ref" id="ref-${id}"><h2>${title}</h2>${body}</section>`;
}

function dl(items: readonly (readonly [string, string])[]): string {
  return `<dl class="ref-list">${items.map(([term, text]) => `<dt>${esc(term)}</dt><dd>${text}</dd>`).join('')}</dl>`;
}

/** The tier benchmarks, only while the numbers are unlocked on this device. */
function tierTable(): string {
  const locked = lockedData();
  if (!locked) return '';
  const { tiers } = locked;
  const cell = (f: (t: TierBenchmarks) => string) => TIERS.map((tier) => `<td>${esc(f(tiers[`${tier}`]))}</td>`).join('');
  const rows: readonly (readonly [string, string])[] = [
    ['Levels', cell((t) => (t.levels[0] === t.levels[1] ? `${t.levels[0]}` : `${t.levels[0]}–${t.levels[1]}`))],
    ['Adversary attack', cell((t) => `+${t.adversary.attackModifier}`)],
    ['Adversary damage', cell((t) => `${t.adversary.damageDice.low} to ${t.adversary.damageDice.high}`)],
    ['Adversary difficulty', cell((t) => `${t.adversary.difficulty}`)],
    ['Adversary thresholds', cell((t) => `${t.adversary.thresholds.major} / ${t.adversary.thresholds.severe}`)],
    ['Environment damage', cell((t) => `${t.environment.damageDice.low} to ${t.environment.damageDice.high}`)],
    ['Environment difficulty', cell((t) => `${t.environment.difficulty}`)],
  ];
  return `<div class="table-wrap"><table class="tier-table"><thead><tr><th></th>${TIERS.map((t) => `<th>Tier ${t}</th>`).join('')}</tr></thead>
<tbody>${rows.map(([label, cells]) => `<tr><th>${label}</th>${cells}</tr>`).join('')}</tbody></table></div>`;
}

function html(): string {
  const outcomes = dl(
    OUTCOMES.map((o) => {
      const info = outcomeInfo(o);
      const text = guidance.outcomes[o];
      return [info.label, `<b>${esc(text.headline)}.</b> ${esc(text.framing)} <span class="muted">(${FRAMING[info.framing]}${info.withFear ? ', the GM gains a Fear' : ''})</span>`];
    }),
  );
  const types = dl(reference.adversaryTypes.map((t) => [t.name, typeCardHtml(t)]));
  const conditions = dl(reference.conditions.map((c) => [c.name, esc(c.text)])) + `<p class="muted small">${esc(reference.conditionNote)}</p>`;
  const costs = dl(COSTS.map((c) => [guidance.costs[c].label, esc(guidance.costs[c].explain) + (guidance.costs[c].fits === 'major' ? ' <span class="muted">(only on a failure with Fear)</span>' : '')]));
  const countdowns =
    dl(COUNTDOWN_KINDS.map((k) => { const [name = '', rest = ''] = KIND_LABELS[k].split(': '); return [name, esc(rest)]; })) +
    `<h3>At zero</h3>` + dl(LOOP_MODES.map((m) => [m === 'none' ? 'Ends' : m === 'loop' ? 'Repeats' : m === 'increasing' ? 'Repeats, slower' : 'Repeats, faster', esc(LOOP_LABELS[m])]));
  const tiers = reference.tiers.map((t) => `<p>${esc(t)}</p>`).join('') + tierTable();
  const toc = [['outcomes', 'Roll results'], ['costs', 'Kinds of cost'], ['types', 'Adversary types'], ['conditions', 'Conditions'], ['countdowns', 'Countdowns'], ['tiers', 'Tiers']]
    .map(([id, label]) => `<a class="click ghost" href="#/reference/${id}">${label}</a>`)
    .join('');
  return `<header class="ref-head"><h1>Reference</h1><nav class="row" aria-label="Sections">${toc}</nav></header>
${section('outcomes', 'Roll results', outcomes)}
${section('costs', 'Kinds of cost', costs)}
${section('types', 'Adversary types', types)}
${section('conditions', 'Conditions', conditions)}
${section('countdowns', 'Countdowns', countdowns)}
${section('tiers', 'Tiers', tiers)}
<p class="muted small">In our own words; compatible with Daggerheart. Rules numbers appear only once they're unlocked on this device.</p>`;
}

export const referenceView: Module = {
  id: 'reference',
  label: 'Reference',
  render(root, rest) {
    root.innerHTML = html();
    const target = rest[0] && root.querySelector(`#ref-${CSS.escape(rest[0])}`);
    if (target) requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
  },
};

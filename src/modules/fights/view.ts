import { adversariesOf, encounterBudget, partySizeOf, type Encounter } from '../../campaign/encounters';
import { capitalised, THREAT_HINTS, THREAT_TYPES, type Npc, type ThreatType } from '../../campaign/npcs';
import type { Budget, Adjustment } from '../../core/encounter';
import { TIERS, type BattlePoints, type LockedData, type Tier } from '../../core/locked';
import { suggestStatBlock } from '../../core/stat-block';
import { hrefFor } from '../../shell/router';
import { esc } from '../../ui/html';
import { fightFieldValues, fightLabel, npcToken, suggestionNote } from '../cast/cards';

/** Screen-only state of the Fights view: the open fight, or the form for a new one. */
export interface FightsUi {
  openId?: string;
  adding?: boolean;
  error?: string;
}

/** What the view needs from outside the campaign's fights. */
export interface FightsContext {
  readonly npcs: readonly Npc[];
  readonly partyCount: number;
  /** The current scene's tier, for a new fight. */
  readonly sceneTier: Tier;
  /** The NPCs in the current scene. */
  readonly presentIds: readonly string[];
  readonly locked?: LockedData;
}

/** Each budget adjustment in plain words; the numbers in them come from the unlocked budget. */
export function adjustmentLabel(key: Adjustment, bp: BattlePoints): string {
  const labels: Record<Adjustment, string> = {
    easier: 'An easier or shorter fight',
    harder: 'A harder or longer fight',
    manySolos: `${bp.adjust.manySolosFrom} or more Solos`,
    extraDamage: `Every adversary deals extra damage (+${bp.adjust.extraDamageDice} or +${bp.adjust.extraDamageFlat})`,
    lowerTier: "Someone below the fight's tier",
    noHeavy: 'No Bruiser, Horde, Leader or Solo',
  };
  return labels[key];
}

const points = (n: number) => `${n} ${Math.abs(n) === 1 ? 'point' : 'points'}`;
const signed = (n: number) => (n > 0 ? `+${n}` : `−${Math.abs(n)}`);

/** One line on how the fight sits against its budget. */
export function budgetSummary(budget: Budget): string {
  if (budget.status === 'on') return 'Right on budget.';
  if (budget.status === 'over') return `${points(-budget.left)} over budget: expect a hard fight, or take someone out.`;
  return `${points(budget.left)} left.`;
}

/** The biggest adversaries that still fit in what's left, so the GM knows what to add. */
export function roomFor(left: number, bp: BattlePoints): string {
  const fits = THREAT_TYPES.filter((t) => (bp.costs[t] ?? Infinity) <= left);
  if (!fits.length) return '';
  const most = Math.max(...fits.map((t) => bp.costs[t]!));
  const top = fits.filter((t) => bp.costs[t] === most).map((t) => (t === 'minion' ? 'a group of Minions' : `a ${capitalised(t)}`));
  const list = top.length > 1 ? `${top.slice(0, -1).join(', ')} or ${top.at(-1)}` : top[0];
  return `Room for ${list}${fits.length > top.length ? ', or cheaper ones' : ''}.`;
}

/** The budget panel: total, what's spent, and why the total is what it is. */
function budgetPanel(encounter: Encounter, ctx: FightsContext): string {
  const bp = ctx.locked?.battlePoints;
  if (!ctx.locked) return `<aside class="panel budget"><h2>Budget</h2><p class="muted small">The budget uses the rules numbers. Unlock them in <a href="${hrefFor('campaigns')}">Campaigns</a>; you can build the fight without them.</p></aside>`;
  if (!bp) return `<aside class="panel budget"><h2>Budget</h2><p class="muted small">The budget numbers aren't on this site yet. You can build the fight without them.</p></aside>`;
  const budget = encounterBudget(encounter, ctx.npcs, ctx.partyCount, bp)!;
  const size = partySizeOf(encounter, ctx.partyCount);
  const lines = [
    `<li><span>${size} ${size === 1 ? 'PC' : 'PCs'}</span><b>${budget.base}</b></li>`,
    ...budget.adjustments.map((a) => `<li><span>${esc(adjustmentLabel(a.key, bp))}</span><b>${signed(a.points)}</b></li>`),
  ].join('');
  return `<aside class="panel budget budget-${budget.status}" aria-live="polite"><h2>Budget</h2>
  <div class="budget-total"><b>${budget.spent}</b><small>/${budget.total}</small></div>
  <p class="budget-status">${esc(budgetSummary(budget))}</p>${budget.left > 0 ? `<p class="muted small">${esc(roomFor(budget.left, bp))}</p>` : ''}
  <ul class="budget-lines">${lines}</ul></aside>`;
}

/** The fight's settings: name, tier, how many PCs, and the choices that change the budget. */
function settings(encounter: Encounter, ctx: FightsContext): string {
  const bp = ctx.locked?.battlePoints;
  const tiers = TIERS.map((t) => `<option value="${t}"${t === encounter.tier ? ' selected' : ''}>Tier ${t}</option>`).join('');
  const option = (key: 'easier' | 'harder' | 'extraDamage', label: string) =>
    `<label class="check"><input type="checkbox" data-option="${key}"${encounter[key] ? ' checked' : ''}> ${label}</label>`;
  return `<div class="fight-settings">
  <label class="field wide">Name <input data-setting="name" maxlength="80" value="${esc(encounter.name)}"></label>
  <label class="field">Tier <select data-setting="tier">${tiers}</select></label>
  <label class="field">PCs <input data-setting="partySize" type="number" min="1" max="12" inputmode="numeric" value="${encounter.partySize ?? ''}" placeholder="${Math.max(1, ctx.partyCount)}"></label>
  <div class="row checks">${option('easier', 'Easier or shorter')}${option('harder', 'Harder or longer')}${option('extraDamage', bp ? `Extra damage (+${bp.adjust.extraDamageDice} or +${bp.adjust.extraDamageFlat})` : 'Extra damage on every adversary')}</div>
</div>`;
}

/** The adversaries in the fight, each with what it costs, a link to its card and a way out. */
function adversaryList(encounter: Encounter, ctx: FightsContext): string {
  const list = adversariesOf(encounter, ctx.npcs);
  if (!list.length) return '<p class="muted">No one yet. Add adversaries from the Cast, or make new ones below.</p>';
  const budget = encounterBudget(encounter, ctx.npcs, ctx.partyCount, ctx.locked?.battlePoints);
  return `<ul class="adversaries">${list
    .map((npc, i) => {
      const f = npc.fight!;
      const what = [fightLabel(npc), f.count ? `${f.count} in the group` : `${f.hp.max} HP`, f.tier && f.tier !== encounter.tier ? `Tier ${f.tier}` : ''].filter(Boolean).join(' · ');
      const cost = budget ? `<span class="cost">${points(budget.costs[i]!)}</span>` : '';
      return `<li class="att-${npc.attitude}">${npcToken(npc)}<a class="who" href="${hrefFor('cast', npc.id)}"><span class="name">${esc(npc.name)}</span><span class="muted small">${esc(what)}</span></a>${cost}
      <button class="ghost" data-remove-adversary="${esc(npc.id)}" aria-label="Take ${esc(npc.name)} out of the fight">×</button></li>`;
    })
    .join('')}</ul>`;
}

/** Add someone from the Cast who has a fight and isn't in this one yet. */
function fromCast(encounter: Encounter, ctx: FightsContext): string {
  const candidates = [...ctx.npcs].reverse().filter((n) => n.fight && !encounter.npcIds.includes(n.id));
  if (!candidates.length) return '<p class="muted small">Cast members show up here once they have a fight ("Make it a fight" on their card).</p>';
  const options = candidates.map((n) => `<option value="${esc(n.id)}">${esc(n.name)} (${esc(fightLabel(n))})</option>`).join('');
  return `<form data-form="add-adversary" class="row"><label class="field">From the Cast <select name="npc">${options}</select></label><button>Add</button></form>`;
}

/** A new adversary straight into the fight (and the Cast): name, type, how many, and its numbers. */
function newAdversary(encounter: Encounter, ctx: FightsContext): string {
  const block = ctx.locked ? suggestStatBlock('standard', encounter.tier, ctx.locked) : undefined;
  const v = fightFieldValues(undefined, block, 'standard');
  const types = THREAT_TYPES.map((t) => `<option value="${t}"${t === 'standard' ? ' selected' : ''}>${capitalised(t)}: ${THREAT_HINTS[t]}</option>`).join('');
  const hidden = ['difficulty', 'attack', 'damage', 'major', 'severe'].map((name) => `<input type="hidden" name="${name}" value="${esc(v[name] ?? '')}">`).join('');
  return `<form data-form="new-adversary" class="fight-form"${ctx.locked ? ' data-suggest' : ''}>
  <input type="hidden" name="tier" value="${encounter.tier}">${hidden}
  <label class="field">Name <input name="name" maxlength="60" placeholder="Bandit" required></label>
  <label class="field wide">Type <select name="type">${types}</select></label>
  <label class="field">How many <input name="count" type="number" min="1" max="20" value="1" inputmode="numeric"></label>
  <label class="field">Max HP <input name="hpMax" type="number" min="1" max="999" inputmode="numeric" value="${esc(v.hpMax ?? '')}"></label>
  <label class="field">Max Stress <input name="stressMax" type="number" min="0" max="999" inputmode="numeric" value="${esc(v.stressMax ?? '')}"></label>
  <p class="row"><button>Add to the fight</button><span class="muted small" data-fight-error role="status">${esc(suggestionNote('standard', encounter.tier, block))} Several of a kind get a number each; Minions are one group.</span></p>
</form>`;
}

/** Taking the fight to the table: bring everyone into the scene, or start it as a scene of its own. */
function handOff(encounter: Encounter, ctx: FightsContext): string {
  const list = adversariesOf(encounter, ctx.npcs);
  if (!list.length) return '';
  const away = list.filter((n) => !ctx.presentIds.includes(n.id)).length;
  return `<div class="row hand-off">
  <button data-bring="${esc(encounter.id)}"${away ? '' : ' disabled'}>${away ? 'Bring into this scene' : 'Everyone is in the scene'}</button>
  <button class="ghost" data-start-scene="${esc(encounter.id)}">Start as the next scene</button>
</div>`;
}

function editor(encounter: Encounter, ctx: FightsContext, error: string | undefined): string {
  return `<section class="glass panel fight-editor" aria-label="${esc(encounter.name)}">
  <div class="row"><a class="click ghost" href="${hrefFor('fights')}" data-act="all-fights">← All fights</a>
  <button class="ghost" data-delete-fight="${esc(encounter.id)}" style="margin-left:auto">Delete fight</button></div>
  <div class="fight-columns">
    <div class="fight-main">
      ${settings(encounter, ctx)}
      <h2>Adversaries</h2>
      ${adversaryList(encounter, ctx)}
      ${fromCast(encounter, ctx)}
      <details class="new-adversary"${encounter.npcIds.length ? '' : ' open'}><summary>New adversary</summary>${newAdversary(encounter, ctx)}</details>
      ${error ? `<p class="warn">${esc(error)}</p>` : ''}
      ${handOff(encounter, ctx)}
    </div>
    ${budgetPanel(encounter, ctx)}
  </div>
</section>`;
}

function tile(encounter: Encounter, ctx: FightsContext): string {
  const count = adversariesOf(encounter, ctx.npcs).length;
  const budget = encounterBudget(encounter, ctx.npcs, ctx.partyCount, ctx.locked?.battlePoints);
  const status = budget ? ` · <span class="budget-${budget.status}">${esc(budgetSummary(budget).split(':')[0]!.replace(/\.$/, ''))}</span>` : '';
  return `<button class="fight-tile" data-open-fight="${esc(encounter.id)}"><span class="name">${esc(encounter.name)}</span>
  <span class="muted small">Tier ${encounter.tier} · ${count} ${count === 1 ? 'adversary' : 'adversaries'}${status}</span></button>`;
}

function newFightForm(ctx: FightsContext, error: string | undefined): string {
  const tiers = TIERS.map((t) => `<option value="${t}"${t === ctx.sceneTier ? ' selected' : ''}>Tier ${t}</option>`).join('');
  return `<form data-form="new-fight" class="row new-fight">
  <label class="field">Name <input name="name" maxlength="80" placeholder="Ambush at the ford" required autofocus></label>
  <label class="field">Tier <select name="tier">${tiers}</select></label>
  <button>Create</button><button type="button" class="ghost" data-act="cancel-fight">Cancel</button>
</form>${error ? `<p class="warn">${esc(error)}</p>` : ''}`;
}

export function fightsHtml(encounters: readonly Encounter[], ui: FightsUi, ctx: FightsContext): string {
  const open = encounters.find((e) => e.id === ui.openId);
  if (open) return editor(open, ctx, ui.error);
  const list = encounters.length
    ? `<div class="fight-grid">${[...encounters].reverse().map((e) => tile(e, ctx)).join('')}</div>`
    : '<p class="muted">No fights yet. Put one together ahead of the session: pick adversaries, see if the fight fits the party, then bring it to the table in one tap.</p>';
  return `<section class="glass panel fights">
  <div class="row cast-head"><h1>Fights</h1><span class="muted small">${encounters.length ? `${encounters.length} ${encounters.length === 1 ? 'fight' : 'fights'}` : ''}</span>
  <button data-act="new-fight"${ui.adding ? ' disabled' : ''}>New fight</button></div>
  ${ui.adding ? newFightForm(ctx, ui.error) : ''}
  ${list}
</section>`;
}

export function isThreatType(value: string): value is ThreatType {
  return (THREAT_TYPES as readonly string[]).includes(value);
}

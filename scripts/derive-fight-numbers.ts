/**
 * The fight builder's numbers, from the local SRD text:
 * - `adversaryTypes`: a typical stat block per tier and adversary type (the middle value of
 *   each number across the SRD's own stat blocks);
 * - `battlePoints`: the encounter budget (points per PC, adjustments, cost per type).
 * Reads the local, git-ignored SRD text and writes a git-ignored file; it prints only how many
 * stat blocks it found and which budget fields it read, never a value.
 *
 *   node scripts/derive-fight-numbers.ts srd/DH_SRD_2_2026_08_25.txt data/fights.local.json
 *
 * The owner then sets it with `gh secret set SCENE_LEDGER_FIGHTS < data/fights.local.json`, and the
 * file is deleted. Nothing from it ever goes into git.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const TYPES = ['minion', 'standard', 'bruiser', 'leader', 'solo', 'horde', 'ranged', 'skulk', 'support', 'social'] as const;
const [source, out] = process.argv.slice(2);
if (!source || !out) {
  console.error('usage: node scripts/derive-fight-numbers.ts <srd.txt> <out.json>');
  process.exit(1);
}

const text = readFileSync(source, 'utf8').replace(/Diffi\s+culty/g, 'Difficulty').replace(/−/g, '-');

// The "adversaries by tier" lists give each stat block's tier (the tier digit on the block itself
// doesn't survive the PDF text). Some are listed as "Group: Name".
const tierOf = new Map<string, number>();
const lists = text.slice(text.indexOf('ADVERSARIES BY TIER'));
let tier = 0;
for (const line of lists.slice(0, lists.indexOf('ENVIRONMENT')).split('\n')) {
  const heading = /^TIER (\d)/.exec(line);
  if (heading) tier = Number(heading[1]);
  else if (line.startsWith('• ') && tier) tierOf.set(line.slice(2).split(':').pop()!.trim().toUpperCase(), tier);
}

interface Sample {
  hp: number;
  stress: number;
  difficulty: number;
  thresholds?: { major: number; severe: number };
  attackModifier: number;
  damage: string;
  meanDamage: number;
}

const samples = new Map<string, Sample[]>();
const block = new RegExp(`\\n([A-Z][A-Z’'\\-, ]+)\\nTier\\s*\\S?\\s*(${TYPES.map((t) => t[0]!.toUpperCase() + t.slice(1)).join('|')})\\b[^\\n]*\\n([\\s\\S]*?)\\nFEATURES`, 'g');
for (const [, rawName, type, body] of text.matchAll(block)) {
  const t = tierOf.get(rawName!.trim());
  const stats = /Difficulty:\s*(\d+)\s*\|\s*Thresholds:\s*(None|(\d+)\/(\d+|None))\s*\|\s*HP:\s*(\d+)(?:\s*\|\s*Stress:\s*(\d+))?/.exec(body!);
  const attack = /ATK:\s*([+-]\d+)[^\n]*?\|\s*(\d+d\d+(?:\s*[+-]\s*\d+)?|\d+)\s*(?:direct\s+)?(?:phy|mag)/.exec(body!);
  if (!t || !stats || !attack) continue; // environments and odd layouts
  const damage = attack[2]!.replace(/\s+/g, '');
  const dice = /^(\d+)d(\d+)([+-]\d+)?$/.exec(damage);
  const meanDamage = dice ? (Number(dice[1]) * (Number(dice[2]) + 1)) / 2 + Number(dice[3] ?? 0) : Number(damage);
  const key = `${t}.${type!.toLowerCase()}`;
  samples.set(key, [
    ...(samples.get(key) ?? []),
    {
      hp: Number(stats[5]),
      stress: Number(stats[6] ?? 0),
      difficulty: Number(stats[1]),
      ...(stats[3] && stats[4] !== 'None' ? { thresholds: { major: Number(stats[3]), severe: Number(stats[4]) } } : {}),
      attackModifier: Number(attack[1]),
      damage,
      meanDamage,
    },
  ]);
}

/** The middle value (the lower of the two middles), so it is always a value a real stat block has. */
const middle = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor((values.length - 1) / 2)]!;

const result: Record<string, Record<string, unknown>> = { '1': {}, '2': {}, '3': {}, '4': {} };
const counts: string[] = [];
for (const type of TYPES) {
  const row: number[] = [];
  for (const t of [1, 2, 3, 4]) {
    const list = samples.get(`${t}.${type}`) ?? [];
    row.push(list.length);
    if (!list.length) continue;
    const withThresholds = list.filter((s) => s.thresholds);
    const byDamage = [...list].sort((a, b) => a.meanDamage - b.meanDamage);
    result[`${t}`]![type] = {
      hp: middle(list.map((s) => s.hp)),
      stress: middle(list.map((s) => s.stress)),
      difficulty: middle(list.map((s) => s.difficulty)),
      ...(withThresholds.length && type !== 'minion'
        ? { thresholds: { major: middle(withThresholds.map((s) => s.thresholds!.major)), severe: middle(withThresholds.map((s) => s.thresholds!.severe)) } }
        : {}),
      attackModifier: middle(list.map((s) => s.attackModifier)),
      damage: byDamage[Math.floor((byDamage.length - 1) / 2)]!.damage,
    };
  }
  counts.push(`${type.padEnd(9)} ${row.join(' ')}`);
}

// The encounter budget, from the "balanced encounters" section. Each pattern is a few words of
// the rule, enough to find its number; a missing one stops the script instead of guessing.
const budget = text.slice(text.indexOf('ENCOUNTERS'), text.indexOf('DEFEATED ADVERSARIES')).replace(/\s+/g, ' ');
const missing: string[] = [];
const find = (name: string, pattern: RegExp, group = 1): number => {
  const m = pattern.exec(budget);
  if (!m) missing.push(name);
  return Number(m?.[group]);
};
const spend = (name: string, words: string) => find(`costs.${name}`, new RegExp(`Spend (\\d+) points? for each ${words}`));
const extra = /([+-]\d+) if you add \+(\d+d\d+) \(or a static \+(\d+)\)/.exec(budget);
if (!extra) missing.push('adjust.extraDamage');
const battlePoints = {
  perPc: find('perPc', /\[\((\d+) x the number of PCs/),
  base: find('base', /PCs in combat\) \+ (\d+)\]/),
  costs: {
    minion: spend('minion', 'group of Minions'),
    social: spend('social', 'Social or Support'),
    support: spend('support', 'Social or Support'),
    horde: spend('horde', 'Horde, Ranged'),
    ranged: spend('ranged', 'Horde, Ranged'),
    skulk: spend('skulk', 'Horde, Ranged'),
    standard: spend('standard', 'Horde, Ranged'),
    leader: spend('leader', 'Leader'),
    bruiser: spend('bruiser', 'Bruiser'),
    solo: spend('solo', 'Solo'),
  },
  adjust: {
    easier: find('adjust.easier', /([+-]\d+) for an easier/),
    harder: find('adjust.harder', /([+-]\d+) for a harder/),
    manySolos: find('adjust.manySolos', /([+-]\d+) if you.re using (\d+) or more Solo/),
    manySolosFrom: find('adjust.manySolosFrom', /([+-]\d+) if you.re using (\d+) or more Solo/, 2),
    extraDamage: Number(extra?.[1]),
    extraDamageDice: extra?.[2] ?? '',
    extraDamageFlat: Number(extra?.[3]),
    lowerTier: find('adjust.lowerTier', /([+-]\d+) if you choose an adversary/),
    noHeavy: find('adjust.noHeavy', /([+-]\d+) if you don.t include any Bruisers/),
  },
};
if (missing.length) {
  console.error(`Couldn't read these budget fields from the SRD text: ${missing.join(', ')}`);
  process.exit(1);
}

writeFileSync(out, `${JSON.stringify({ adversaryTypes: result, battlePoints }, null, 2)}\n`);
console.log(`Stat blocks per tier (1 2 3 4):\n${counts.join('\n')}\nRead the encounter budget (${Object.keys(battlePoints.costs).length} type costs, ${Object.keys(battlePoints.adjust).length} adjustment fields).\nWrote ${out}.`);

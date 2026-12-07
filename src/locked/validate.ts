import { SCENE_TYPES, TIERS, type LockedData } from '../core/locked.ts';
import { OUTCOMES } from '../core/outcomes.ts';

/**
 * Checks the locked numbers file against data/benchmarks.schema.md. The deploy
 * runs this before encrypting, so a broken secret fails the deploy instead of the
 * table. Error messages name the field, never its value.
 */
export function parseLocked(text: string): LockedData {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('The numbers file is not valid JSON.');
  }
  const problems: string[] = [];
  const at = (path: string): unknown => path.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], data);
  const num = (path: string) => {
    const v = at(path);
    if (typeof v !== 'number' || !Number.isFinite(v)) problems.push(`${path} should be a number`);
  };
  const dice = (path: string) => {
    const v = at(path);
    if (typeof v !== 'string' || !/^\d+d\d+([+-]\d+)?$/.test(v)) problems.push(`${path} should be dice like XdY+Z`);
  };
  const pairOf = (path: string) => {
    const v = at(path);
    const ok = Array.isArray(v) && v.length === 2 && typeof v[0] === 'number' && typeof v[1] === 'number' && v[0] <= v[1];
    if (!ok) problems.push(`${path} should be [low, high]`);
  };

  if (typeof at('source') !== 'string') problems.push('source should be text');
  for (const tier of TIERS) {
    const t = `tiers.${tier}`;
    pairOf(`${t}.levels`);
    num(`${t}.adversary.attackModifier`);
    dice(`${t}.adversary.damageDice.low`);
    dice(`${t}.adversary.damageDice.high`);
    num(`${t}.adversary.difficulty`);
    num(`${t}.adversary.thresholds.major`);
    num(`${t}.adversary.thresholds.severe`);
    dice(`${t}.environment.damageDice.low`);
    dice(`${t}.environment.damageDice.high`);
    num(`${t}.environment.difficulty`);
  }
  num('fear.max');
  for (const type of SCENE_TYPES) pairOf(`fear.budgetBySceneType.${type}`);
  for (const kind of ['progress', 'consequence']) for (const outcome of OUTCOMES) num(`dynamicCountdown.${kind}.${outcome}`);
  for (const key of ['belowMajor', 'major', 'severe']) num(`damageToHp.${key}`);

  const types = at('adversaryTypes');
  if (types !== undefined) {
    for (const tier of TIERS) {
      const byType = at(`adversaryTypes.${tier}`);
      if (typeof byType !== 'object' || byType === null) {
        problems.push(`adversaryTypes.${tier} should be an object`);
        continue;
      }
      for (const type of Object.keys(byType)) {
        const t = `adversaryTypes.${tier}.${type}`;
        for (const key of ['hp', 'stress', 'difficulty', 'attackModifier']) num(`${t}.${key}`);
        if (at(`${t}.thresholds`) !== undefined) {
          num(`${t}.thresholds.major`);
          num(`${t}.thresholds.severe`);
        }
        const damage = at(`${t}.damage`);
        if (typeof damage !== 'string' || !/^\d+(d\d+([+-]\d+)?)?$/.test(damage)) problems.push(`${t}.damage should be dice like XdY+Z or a number`);
      }
    }
  }

  if (at('battlePoints') !== undefined) {
    num('battlePoints.perPc');
    num('battlePoints.base');
    const costs = at('battlePoints.costs');
    if (typeof costs !== 'object' || costs === null || !Object.keys(costs).length) problems.push('battlePoints.costs should list a cost per type');
    else for (const type of Object.keys(costs)) num(`battlePoints.costs.${type}`);
    for (const key of ['easier', 'harder', 'manySolos', 'manySolosFrom', 'extraDamage', 'extraDamageFlat', 'lowerTier', 'noHeavy']) num(`battlePoints.adjust.${key}`);
    dice('battlePoints.adjust.extraDamageDice');
  }

  if (problems.length) throw new Error(`The numbers file doesn't match the schema:\n- ${problems.join('\n- ')}`);
  return data as LockedData;
}

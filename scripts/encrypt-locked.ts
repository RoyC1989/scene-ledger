/**
 * Deploy step: encrypts the rules numbers into <out> (dist/locked.json).
 * Reads SCENE_LEDGER_DATA (the JSON) and SCENE_LEDGER_PASSPHRASE from the environment,
 * which the deploy fills from the GitHub secrets. SCENE_LEDGER_TYPES (optional, made by
 * scripts/derive-type-benchmarks.ts) adds the typical stat blocks per type as `adversaryTypes`. Without them it does nothing, so
 * forks, PRs and previews build fine. It never prints the data or the passphrase.
 *
 *   node scripts/encrypt-locked.ts dist/locked.json
 */
import { writeFileSync } from 'node:fs';
import { encryptText } from '../src/locked/crypto.ts';
import { parseLocked } from '../src/locked/validate.ts';

const out = process.argv[2];
const data = process.env.SCENE_LEDGER_DATA ?? '';
const passphrase = process.env.SCENE_LEDGER_PASSPHRASE ?? '';

if (!out) {
  console.error('usage: node scripts/encrypt-locked.ts <out-file>');
  process.exit(1);
}
if (!data.trim() || !passphrase) {
  console.log('No SCENE_LEDGER_DATA / SCENE_LEDGER_PASSPHRASE: the site stays locked.');
  process.exit(0);
}
if (passphrase.length < 12) {
  console.error('SCENE_LEDGER_PASSPHRASE is too short: use at least 12 characters (a few words is best).');
  process.exit(1);
}

const types = process.env.SCENE_LEDGER_TYPES ?? '';
let merged = data;
if (types.trim()) {
  let adversaryTypes: unknown;
  try {
    adversaryTypes = JSON.parse(types);
  } catch {
    console.error('SCENE_LEDGER_TYPES is not valid JSON.');
    process.exit(1);
  }
  merged = JSON.stringify({ ...parseLocked(data), adversaryTypes });
}
parseLocked(merged);
writeFileSync(out, JSON.stringify(await encryptText(merged, passphrase)));
console.log(`Encrypted the rules numbers${types.trim() ? ' and the typical stat blocks' : ''} into ${out}.`);

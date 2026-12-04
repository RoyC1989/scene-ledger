/**
 * Deploy step: encrypts the rules numbers into <out> (dist/locked.json).
 * Reads SCENE_LEDGER_DATA (the JSON) and SCENE_LEDGER_PASSPHRASE from the environment,
 * which the deploy fills from the GitHub secrets. Without them it does nothing, so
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

parseLocked(data);
writeFileSync(out, JSON.stringify(await encryptText(data, passphrase)));
console.log(`Encrypted the rules numbers into ${out}.`);

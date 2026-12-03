import { describe, expect, it } from 'vitest';
import { decryptWithKey, deriveKey, encryptText, isEncryptedFile, WrongKeyError } from './crypto';

// A dummy passphrase and few iterations, to keep the tests fast. Never the real one.
const FAST = 1000;

describe('encrypt and decrypt', () => {
  it('given a text and a passphrase, when encrypted and opened with the same passphrase, then the text comes back', async () => {
    const file = await encryptText('{"hello":"table"}', 'dummy passphrase', FAST);
    expect(await decryptWithKey(file, await deriveKey('dummy passphrase', file.salt, file.iterations))).toBe('{"hello":"table"}');
  });

  it('given the wrong passphrase, when opened, then it fails with a plain message', async () => {
    const file = await encryptText('secret', 'dummy passphrase', FAST);
    await expect(decryptWithKey(file, await deriveKey('not it', file.salt, file.iterations))).rejects.toBeInstanceOf(WrongKeyError);
  });

  it('given the same text twice, when encrypted, then the files differ (fresh salt and iv)', async () => {
    const [a, b] = await Promise.all([encryptText('x', 'p', FAST), encryptText('x', 'p', FAST)]);
    expect([a.salt === b.salt, a.ciphertext === b.ciphertext]).toEqual([false, false]);
  });

  it('given an encrypted file, when read, then the plain text is nowhere in it', async () => {
    const file = await encryptText('benchmark-value-12', 'p', FAST);
    expect(JSON.stringify(file)).not.toContain('benchmark');
  });
});

describe('isEncryptedFile', () => {
  it('given a published file, when checked, then it is recognised', async () => {
    expect(isEncryptedFile(await encryptText('x', 'p', FAST))).toBe(true);
  });

  it('given something else, when checked, then it is not', () => {
    expect(isEncryptedFile({ v: 1 })).toBe(false);
  });
});

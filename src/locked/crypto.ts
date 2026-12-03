/**
 * Encryption for the locked numbers: PBKDF2-SHA256 turns the passphrase into an
 * AES-256-GCM key. Uses only WebCrypto, so the same code runs in the deploy script
 * (Node) and in the browser. No imports: Node runs this file as is.
 */

/** The file published as `locked.json` (see data/benchmarks.schema.md). */
export interface EncryptedFile {
  readonly v: 1;
  readonly kdf: 'PBKDF2-SHA256';
  readonly iterations: number;
  readonly salt: string;
  readonly iv: string;
  readonly ciphertext: string;
}

export const DEFAULT_ITERATIONS = 600_000;

const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const fromBase64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

/** The AES key for a passphrase and salt. Not extractable: it can be stored, never read back. */
export async function deriveKey(passphrase: string, salt: string, iterations: number): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64(salt), iterations },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function encryptText(plaintext: string, passphrase: string, iterations = DEFAULT_ITERATIONS): Promise<EncryptedFile> {
  const salt = toBase64(crypto.getRandomValues(new Uint8Array(16)));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt, iterations);
  const sealed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plaintext));
  return { v: 1, kdf: 'PBKDF2-SHA256', iterations, salt, iv: toBase64(iv), ciphertext: toBase64(new Uint8Array(sealed)) };
}

/** Thrown when the key doesn't open the file: a wrong passphrase, or a file from another deploy. */
export class WrongKeyError extends Error {
  constructor() {
    super("That passphrase doesn't unlock the numbers.");
  }
}

export async function decryptWithKey(file: EncryptedFile, key: CryptoKey): Promise<string> {
  try {
    const opened = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(file.iv) }, key, fromBase64(file.ciphertext));
    return new TextDecoder().decode(opened);
  } catch {
    throw new WrongKeyError();
  }
}

export function isEncryptedFile(value: unknown): value is EncryptedFile {
  const f = value as Partial<EncryptedFile> | null;
  return (
    !!f &&
    f.v === 1 &&
    f.kdf === 'PBKDF2-SHA256' &&
    typeof f.iterations === 'number' &&
    typeof f.salt === 'string' &&
    typeof f.iv === 'string' &&
    typeof f.ciphertext === 'string'
  );
}

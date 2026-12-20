/**
 * Bytes, text and randomness for the vault. Only the platform: `TextEncoder`, `crypto.getRandomValues`
 * and the base64url helpers the passkeys already use.
 */
import { base64UrlToBytes, bytesToBase64Url } from '../webauthn.js';

export { base64UrlToBytes, bytesToBase64Url };

const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });
const RANDOM_CHUNK = 65536;

/** The `crypto` of a scope (the window, a worker, Node 20). */
export const cryptoOf = (scope = globalThis) => scope?.crypto || null;

/** The `SubtleCrypto` of a scope, or null where the page is not a secure context. */
export const subtleOf = (scope = globalThis) => cryptoOf(scope)?.subtle || null;

export const bytesOfText = (text) => encoder.encode(String(text ?? ''));

export const textOfBytes = (bytes) => decoder.decode(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes));

export function concatBytes(...parts) {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const joined = new Uint8Array(total);
  let offset = 0;

  parts.forEach((part) => {
    joined.set(part, offset);
    offset += part.length;
  });

  return joined;
}

/** `length` bytes from the generator of the platform, never from `Math.random`. */
export function randomBytes(length, scope = globalThis) {
  const bytes = new Uint8Array(length);
  const source = cryptoOf(scope);

  for (let offset = 0; offset < length; offset += RANDOM_CHUNK) {
    source.getRandomValues(bytes.subarray(offset, Math.min(length, offset + RANDOM_CHUNK)));
  }

  return bytes;
}

/**
 * A whole number in `[0, max)` with no bias: values of the last, incomplete range are drawn again.
 */
export function randomIndex(max, scope = globalThis) {
  if (!Number.isInteger(max) || max <= 0 || max > 2 ** 32) {
    throw new RangeError('randomIndex needs a whole number between 1 and 2^32');
  }

  const limit = 2 ** 32 - (2 ** 32 % max);
  const word = new Uint32Array(1);

  for (;;) {
    cryptoOf(scope).getRandomValues(word);

    if (word[0] < limit) {
      return word[0] % max;
    }
  }
}

/** Overwrites bytes that held a secret. Strings cannot be wiped in JavaScript; bytes can. */
export function wipe(...buffers) {
  buffers.forEach((buffer) => {
    if (buffer instanceof Uint8Array) {
      buffer.fill(0);
    }
  });
}

export const isAllZero = (bytes) => bytes.every((value) => value === 0);

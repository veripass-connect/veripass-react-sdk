/**
 * The format of every value the vault writes: `{ v, alg, kid, data }` serialized as a JSON string.
 *   - `v`: version of the format (`VAULT_FORMAT_VERSION`).
 *   - `alg`: an identifier of the closed list `VAULT_ALGORITHMS`.
 *   - `kid`: the version of the key that wrapped it (a vault key version, `phrase`, `recovery`, ...).
 *   - `data`: base64url.
 * The server stores the string as it is. The header goes into the additional data of AES-GCM, so a
 * value whose header was changed, or that was copied into another purpose, does not open.
 */
import { VAULT_FORMAT_VERSION, isKnownAlgorithm } from './algorithms.js';
import { VaultCryptoError, VAULT_CRYPTO_ERRORS } from './vault-crypto-error.js';
import { base64UrlToBytes, bytesOfText, bytesToBase64Url } from './encoding.js';

const AAD_PREFIX = 'veripass-vault';
const BASE64URL = /^[A-Za-z0-9_-]+$/;

/** What each value is for. Part of the additional data: a value of one purpose never opens as another. */
export const VAULT_PURPOSES = Object.freeze({
  publicKey: 'public-key',
  privateKey: 'private-key',
  envelope: 'envelope',
  itemKey: 'item-key',
  item: 'item',
});

export function writeValue({ alg, kid, data }) {
  return JSON.stringify({ v: VAULT_FORMAT_VERSION, alg, kid: String(kid), data: bytesToBase64Url(data) });
}

/** Reads a value of the vault. Throws `malformed` or `unsupported_algorithm`; answers `data` as bytes. */
export function readValue(text) {
  let value;

  try {
    value = typeof text === 'string' ? JSON.parse(text) : text;
  } catch (error) {
    throw new VaultCryptoError(VAULT_CRYPTO_ERRORS.malformed);
  }

  if (!value || typeof value !== 'object' || typeof value.data !== 'string' || !BASE64URL.test(value.data)) {
    throw new VaultCryptoError(VAULT_CRYPTO_ERRORS.malformed);
  }

  if (value.v !== VAULT_FORMAT_VERSION) {
    throw new VaultCryptoError(VAULT_CRYPTO_ERRORS.unsupportedAlgorithm, `Unknown format version ${value.v}`);
  }

  if (!isKnownAlgorithm(value.alg)) {
    throw new VaultCryptoError(VAULT_CRYPTO_ERRORS.unsupportedAlgorithm, `Unknown algorithm ${value.alg}`);
  }

  return { v: value.v, alg: value.alg, kid: String(value.kid ?? ''), data: base64UrlToBytes(value.data) };
}

/** The additional data of a value: its purpose, its context (vault, person) and its header. */
export function additionalDataOf({ purpose, context = [], alg, kid }) {
  return bytesOfText([AAD_PREFIX, purpose, ...context.map(String), `v${VAULT_FORMAT_VERSION}`, alg, String(kid)].join('|'));
}

/** The version of the key that wrapped a value, without opening it: what the server may read as `key_version`. */
export const keyVersionOf = (text) => readValue(text).kid;

/**
 * Codes of 6 digits (RFC 6238 over RFC 4226) with the HMAC of WebCrypto. The seed is read from the
 * base32 key a site shows or from its `otpauth://totp/...` address.
 */
import { subtleOf } from './encoding.js';

export const TOTP_DEFAULTS = Object.freeze({ digits: 6, period: 30, algorithm: 'SHA1' });

const HASHES = Object.freeze({ SHA1: 'SHA-1', SHA256: 'SHA-256', SHA512: 'SHA-512' });
const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const MIN_SEED_BYTES = 10;

/** The bytes of a base32 key, ignoring spaces, dashes, case and padding; null when it is not one. */
export function base32ToBytes(text) {
  const clean = String(text ?? '')
    .toUpperCase()
    .replace(/[\s=-]+/g, '');

  if (!clean || [...clean].some((character) => !BASE32.includes(character))) {
    return null;
  }

  const bytes = [];
  let buffer = 0;
  let bits = 0;

  [...clean].forEach((character) => {
    buffer = (buffer << 5) | BASE32.indexOf(character);
    bits += 5;

    if (bits >= 8) {
      bytes.push((buffer >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  });

  return new Uint8Array(bytes);
}

export function bytesToBase32(bytes) {
  let output = '';
  let buffer = 0;
  let bits = 0;

  bytes.forEach((value) => {
    buffer = (buffer << 8) | value;
    bits += 8;

    while (bits >= 5) {
      output += BASE32[(buffer >>> (bits - 5)) & 31];
      bits -= 5;
    }
  });

  return bits > 0 ? output + BASE32[(buffer << (5 - bits)) & 31] : output;
}

const normalizeAlgorithm = (value) => {
  const name = String(value || TOTP_DEFAULTS.algorithm)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');

  return HASHES[name] ? name : '';
};

/**
 * A seed from what a person pastes or scans: a base32 key or an `otpauth://totp/` address.
 * Answers `{ secret, digits, period, algorithm, issuer, account }` or null.
 */
export function readTotpSeed(text) {
  const value = String(text ?? '').trim();

  if (!value) {
    return null;
  }

  if (!/^otpauth:\/\//i.test(value)) {
    const bytes = base32ToBytes(value);

    return bytes && bytes.length >= MIN_SEED_BYTES
      ? { ...TOTP_DEFAULTS, secret: bytesToBase32(bytes), issuer: '', account: '' }
      : null;
  }

  let address;

  try {
    address = new URL(value);
  } catch (error) {
    return null;
  }

  if (address.host.toLowerCase() !== 'totp') {
    return null;
  }

  const bytes = base32ToBytes(address.searchParams.get('secret'));
  const algorithm = normalizeAlgorithm(address.searchParams.get('algorithm'));
  const digits = Number(address.searchParams.get('digits') || TOTP_DEFAULTS.digits);
  const period = Number(address.searchParams.get('period') || TOTP_DEFAULTS.period);

  if (!bytes || bytes.length < MIN_SEED_BYTES || !algorithm || ![6, 7, 8].includes(digits) || !(period >= 10 && period <= 120)) {
    return null;
  }

  const label = decodeURIComponent(address.pathname.replace(/^\/+/, ''));
  const [labelIssuer, ...accountParts] = label.includes(':') ? label.split(':') : ['', label];

  return {
    secret: bytesToBase32(bytes),
    digits,
    period,
    algorithm,
    issuer: address.searchParams.get('issuer') || labelIssuer.trim(),
    account: accountParts.join(':').trim(),
  };
}

const counterBytesOf = (counter) => {
  const bytes = new Uint8Array(8);
  let value = BigInt(counter);

  for (let index = 7; index >= 0; index -= 1) {
    bytes[index] = Number(value & 0xffn);
    value >>= 8n;
  }

  return bytes;
};

/** The HOTP code (RFC 4226) of a counter. */
export async function hotpOf({ secret, counter, digits = TOTP_DEFAULTS.digits, algorithm = TOTP_DEFAULTS.algorithm }) {
  const keyBytes = secret instanceof Uint8Array ? secret : base32ToBytes(secret);
  const hash = HASHES[normalizeAlgorithm(algorithm)];

  if (!keyBytes || !hash) {
    return '';
  }

  const key = await subtleOf().importKey('raw', keyBytes, { name: 'HMAC', hash }, false, ['sign']);
  const digest = new Uint8Array(await subtleOf().sign('HMAC', key, counterBytesOf(counter)));
  const offset = digest[digest.length - 1] & 0x0f;
  const binary = ((digest[offset] & 0x7f) << 24) | (digest[offset + 1] << 16) | (digest[offset + 2] << 8) | digest[offset + 3];

  return String(binary % 10 ** digits).padStart(digits, '0');
}

/**
 * The code at a moment and the seconds it has left. `at` is in milliseconds.
 * @returns {Promise<{ code: string, remaining: number, period: number }>}
 */
export async function totpOf({ secret, at = Date.now(), digits, period = TOTP_DEFAULTS.period, algorithm }) {
  const seconds = Math.floor(at / 1000);
  const code = await hotpOf({ secret, counter: Math.floor(seconds / period), digits, algorithm });

  return { code, remaining: period - (seconds % period), period };
}

/** A code split in two halves for reading, as the boards show it: `482 913`. */
export const groupedCodeOf = (code) => {
  const half = Math.ceil(String(code).length / 2);

  return code ? `${code.slice(0, half)} ${code.slice(half)}` : '';
};

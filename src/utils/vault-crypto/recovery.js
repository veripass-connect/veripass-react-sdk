/**
 * The recovery key of the kit: 24 characters of an alphabet of 32 (120 bits), in six groups of four,
 * such as `K7QM-2XRT-9FHD-W4PN-T6ZB-3LCE`. The alphabet leaves out 0, 1, I and O, which are read as
 * one another. High entropy is what lets it be derived with HKDF and no slow function.
 */
import { randomBytes } from './encoding.js';

export const RECOVERY_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export const RECOVERY_GROUPS = 6;
export const RECOVERY_GROUP_LENGTH = 4;
const RECOVERY_LENGTH = RECOVERY_GROUPS * RECOVERY_GROUP_LENGTH;
const ALPHABET_MASK = RECOVERY_ALPHABET.length - 1;
const QR_PREFIX = 'veripass-vault-recovery:';

/** A new recovery key. 256 is a multiple of 32, so masking a byte draws each character without bias. */
export function newRecoveryKey() {
  const characters = Array.from(randomBytes(RECOVERY_LENGTH), (value) => RECOVERY_ALPHABET[value & ALPHABET_MASK]);

  return groupRecoveryKey(characters.join(''));
}

const groupRecoveryKey = (characters) =>
  Array.from({ length: RECOVERY_GROUPS }, (unused, index) =>
    characters.slice(index * RECOVERY_GROUP_LENGTH, (index + 1) * RECOVERY_GROUP_LENGTH),
  ).join('-');

/** The 24 characters of a typed key, upper case, without spaces or dashes; empty when it is not one. */
export function normalizeRecoveryKey(text) {
  const characters = String(text ?? '')
    .toUpperCase()
    .replace(/[\s-]+/g, '');

  if (characters.length !== RECOVERY_LENGTH || [...characters].some((character) => !RECOVERY_ALPHABET.includes(character))) {
    return '';
  }

  return characters;
}

export const isRecoveryKey = (text) => Boolean(normalizeRecoveryKey(text));

/** The key in its six groups, from however it was typed. */
export const formatRecoveryKey = (text) => {
  const normalized = normalizeRecoveryKey(text);

  return normalized ? groupRecoveryKey(normalized) : '';
};

/** The last group, the one asked back to prove the kit was kept. */
export const lastGroupOf = (key) =>
  String(key || '')
    .split('-')
    .pop() || '';

/** The key with its last group hidden, as the confirmation step shows it. */
export const maskedRecoveryKeyOf = (key, mask = '●') =>
  String(key || '')
    .split('-')
    .map((group, index, groups) => (index === groups.length - 1 ? mask.repeat(group.length) : group))
    .join('-');

/** What the QR code of the kit holds, and how a scanned text is read back. */
export const recoveryQrTextOf = (key) => `${QR_PREFIX}${formatRecoveryKey(key)}`;

export function readRecoveryQr(text) {
  const value = String(text ?? '').trim();

  return value.toLowerCase().startsWith(QR_PREFIX) ? formatRecoveryKey(value.slice(QR_PREFIX.length)) : formatRecoveryKey(value);
}

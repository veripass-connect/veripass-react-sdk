/**
 * An estimate of how hard a phrase or a password is to guess, written here (no zxcvbn) and computed
 * only on the device. It counts bits the way an attacker spends guesses: a known word costs the
 * length of the list, a run or a sequence costs little, a common password costs almost nothing, and a
 * piece of the email or the name is not secret at all.
 *
 * It is one entry of `STRENGTH_ESTIMATORS`, so a better estimator can replace it without touching the
 * screens: they only read `{ level, bits, words, length, rules }`.
 */
import { VAULT_WORDS } from './wordlist.js';

export const STRENGTH_LEVELS = Object.freeze({ empty: 0, weak: 1, fair: 2, strong: 3, veryStrong: 4 });

/** The rules the phrase step shows: long enough, nothing personal, not common. */
export const PHRASE_RULES = Object.freeze({ long: 'long', personal: 'personal', common: 'common' });

export const PHRASE_MIN_LENGTH = 16;
export const PHRASE_MIN_WORDS = 4;

const LEVEL_BITS = [
  { level: STRENGTH_LEVELS.veryStrong, bits: 56 },
  { level: STRENGTH_LEVELS.strong, bits: 36 },
  { level: STRENGTH_LEVELS.fair, bits: 28 },
];
const WORD_BITS = Math.log2(Math.min(VAULT_WORDS.en.length, VAULT_WORDS.es.length));
const UNKNOWN_WORD_BITS_PER_LETTER = 2.2;
const COMMON_BITS = 8;
const PERSONAL_CAP_BITS = 20;
const MIN_PERSONAL_PIECE = 3;
const WORD_SPLIT = /[\s\-_.,;:+]+/;

const COMMON = new Set(
  [
    '123456',
    '1234567',
    '12345678',
    '123456789',
    '1234567890',
    '111111',
    '000000',
    '121212',
    '654321',
    'password',
    'password1',
    'passw0rd',
    'qwerty',
    'qwertyuiop',
    'asdfgh',
    'asdfghjkl',
    'zxcvbnm',
    'abc123',
    'letmein',
    'welcome',
    'iloveyou',
    'admin',
    'administrator',
    'monkey',
    'dragon',
    'football',
    'baseball',
    'sunshine',
    'princess',
    'master',
    'shadow',
    'superman',
    'trustno1',
    'whatever',
    'starwars',
    'login',
    'secret',
    'changeme',
    'contraseña',
    'contrasena',
    'clave',
    'teamo',
    'tequiero',
    'hola',
    'holamundo',
    'futbol',
    'america',
    'colombia',
    'mexico',
    'argentina',
    'veripass',
    'correct horse battery staple',
    'the quick brown fox jumps over the lazy dog',
    'to be or not to be',
    'en un lugar de la mancha',
    'la vida es bella',
    'mi casa es tu casa',
    'el que busca encuentra',
    'hello world',
    'open sesame',
    'ábrete sésamo',
    'abrete sesamo',
  ].map((text) => text.normalize('NFC')),
);

const KEYBOARD_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm', '1234567890', 'abcdefghijklmnopqrstuvwxyz'];

const knownWords = new Set([...VAULT_WORDS.en, ...VAULT_WORDS.es]);

const normalize = (text) => String(text ?? '').normalize('NFC');

const levelOf = (bits) => LEVEL_BITS.find((entry) => bits >= entry.bits)?.level ?? STRENGTH_LEVELS.weak;

const isSequence = (text) => {
  const lowered = text.toLowerCase();

  return KEYBOARD_ROWS.some((row) => row.includes(lowered) || [...row].reverse().join('').includes(lowered));
};

/** The pieces of an email or a name that a phrase must not contain. */
export function personalPiecesOf(values = []) {
  return values
    .flatMap((value) =>
      normalize(value)
        .toLowerCase()
        .split(/[@\s._+\-]+/),
    )
    .filter(
      (piece) =>
        piece.length >= MIN_PERSONAL_PIECE && !['com', 'net', 'org', 'gmail', 'hotmail', 'outlook', 'yahoo'].includes(piece),
    );
}

const poolOf = (text) =>
  [/[a-z]/, /[A-Z]/, /[0-9]/, /[^a-zA-Z0-9]/].reduce(
    (size, pattern, index) => size + (pattern.test(text) ? [26, 26, 10, 33][index] : 0),
    0,
  ) || 1;

/** The bits of a piece with no words: its length in the pool of its characters, minus repeats and sequences. */
function characterBitsOf(text) {
  const perCharacter = Math.log2(poolOf(text));
  let bits = 0;
  let index = 0;

  while (index < text.length) {
    let end = index + 1;

    while (end < text.length && text[end] === text[index]) {
      end += 1;
    }

    if (end - index >= 3) {
      bits += perCharacter + Math.log2(end - index);
      index = end;
      continue;
    }

    let run = index + 3;

    while (run <= text.length && isSequence(text.slice(index, run))) {
      run += 1;
    }

    if (run - 1 - index >= 3) {
      bits += perCharacter + Math.log2(run - 1 - index);
      index = run - 1;
      continue;
    }

    bits += perCharacter;
    index += 1;
  }

  return bits;
}

const LEET = Object.freeze({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' });
const YEAR = /^(19|20)\d\d$/;
const YEAR_BITS = 7;
const RUNS = /\p{L}+|\d+|[^\p{L}\d]+/gu;
const MIXED_LETTER_BITS = Math.log2(52);

/** The bits of a run of letters: a known word is one draw of the list; a word-like run a few bits per letter. */
function letterBitsOf(run) {
  const lowered = run.toLowerCase();
  const capital = run !== lowered && run[0] !== lowered[0] && run.slice(1) === lowered.slice(1) ? 1 : 0;

  if (knownWords.has(lowered)) {
    return WORD_BITS + capital;
  }

  if (run === lowered || capital) {
    return Math.min(UNKNOWN_WORD_BITS_PER_LETTER * run.length + capital, characterBitsOf(run));
  }

  return MIXED_LETTER_BITS * run.length;
}

const runBitsOf = (run) => {
  if (/^\p{L}+$/u.test(run)) {
    return letterBitsOf(run);
  }

  return YEAR.test(run) ? YEAR_BITS : characterBitsOf(run);
};

/** The bits of a piece: its runs of letters, digits and symbols, read as written and with leetspeak undone. */
function pieceBitsOf(piece) {
  const bitsAsWritten = (text) => {
    const runs = text.match(RUNS) || [];

    return runs.reduce((sum, run) => sum + runBitsOf(run), 0) + Math.max(0, runs.length - 1);
  };
  const substitutions = [...piece].filter((character) => LEET[character] && /\p{L}/u.test(piece)).length;
  const decoded = [...piece].map((character) => LEET[character] || character).join('');

  return substitutions ? Math.min(bitsAsWritten(piece), bitsAsWritten(decoded) + substitutions) : bitsAsWritten(piece);
}

/**
 * @param {string} text The phrase or the password.
 * @param {Object} [options]
 * @param {string[]} [options.personal] The email and the names of the person.
 * @returns {{ level: number, bits: number, words: number, length: number, rules: Object<string, boolean> }}
 */
export function estimateStrength(text, { personal = [] } = {}) {
  const value = normalize(text);
  const length = [...value].length;

  if (!length) {
    return { level: STRENGTH_LEVELS.empty, bits: 0, words: 0, length: 0, rules: { long: false, personal: true, common: true } };
  }

  const lowered = value.toLowerCase();
  const pieces = value.split(WORD_SPLIT).filter(Boolean);
  const words = pieces.filter((piece) => /\p{L}{2,}/u.test(piece)).length;
  const isCommon = COMMON.has(lowered) || COMMON.has(lowered.replace(/[\d!.?]+$/, '')) || isSequence(value);
  const isPersonal = personalPiecesOf(personal).some((piece) => lowered.includes(piece));
  const separators = Math.max(0, pieces.length - 1);
  const rawBits = pieces.reduce((sum, piece) => sum + pieceBitsOf(piece), 0) + (separators ? 1 : 0);
  const bits = isCommon ? Math.min(rawBits, COMMON_BITS) : isPersonal ? Math.min(rawBits, PERSONAL_CAP_BITS) : rawBits;

  return {
    level: levelOf(bits),
    bits: Math.round(bits),
    words,
    length,
    rules: {
      [PHRASE_RULES.long]: length >= PHRASE_MIN_LENGTH || words >= PHRASE_MIN_WORDS,
      [PHRASE_RULES.personal]: !isPersonal,
      [PHRASE_RULES.common]: !isCommon,
    },
  };
}

/** Whether a master phrase may be used: strong, and every rule met. */
export const isPhraseAccepted = (estimate) =>
  estimate.level >= STRENGTH_LEVELS.strong && Object.values(estimate.rules).every(Boolean);

/** Whether a stored password should be changed: fair or weaker. */
export const isWeakPassword = (password) => estimateStrength(password).level <= STRENGTH_LEVELS.fair;

/** The swappable estimators. The screens use `STRENGTH_ESTIMATORS.default`. */
export const STRENGTH_ESTIMATORS = Object.freeze({ default: estimateStrength });

/**
 * Passwords and phrases made on the device with `crypto.getRandomValues`, drawn without bias.
 */
import { randomIndex } from './encoding.js';
import { wordsOf } from './wordlist.js';

export const GENERATOR_MODES = Object.freeze({ characters: 'characters', words: 'words' });

export const CHARACTER_LIMITS = Object.freeze({ min: 8, max: 64, initial: 20 });
export const WORD_LIMITS = Object.freeze({ min: 3, max: 10, initial: 5 });
export const SUGGESTED_PHRASE_WORDS = 4;

const LOWERCASE = 'abcdefghijklmnopqrstuvwxyz';
const UPPERCASE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const DIGITS = '0123456789';
const SYMBOLS = '!#$%&*+-=?@^_~';
const LOOKALIKES = /[l1IO0o|]/g;
const WORD_SEPARATOR = '-';
const MAX_ATTEMPTS = 64;

const pick = (text) => text[randomIndex(text.length)];

const withoutLookalikes = (text, avoidLookalikes) => (avoidLookalikes ? text.replace(LOOKALIKES, '') : text);

/** The sets of characters a password draws from, each one appears at least once. */
export function characterSetsOf({ uppercase = true, digits = true, symbols = true, avoidLookalikes = false } = {}) {
  return [LOWERCASE, ...(uppercase ? [UPPERCASE] : []), ...(digits ? [DIGITS] : []), ...(symbols ? [SYMBOLS] : [])].map((set) =>
    withoutLookalikes(set, avoidLookalikes),
  );
}

const clamp = (value, { min, max }) => Math.min(max, Math.max(min, Math.round(Number(value) || min)));

/**
 * A password of `length` characters with at least one of each chosen set. A draw that misses a set is
 * drawn again, so every position stays uniform.
 */
export function generatePassword({ length = CHARACTER_LIMITS.initial, ...options } = {}) {
  const size = clamp(length, CHARACTER_LIMITS);
  const sets = characterSetsOf(options);
  const pool = sets.join('');

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const password = Array.from({ length: size }, () => pick(pool)).join('');

    if (sets.every((set) => [...password].some((character) => set.includes(character)))) {
      return password;
    }
  }

  return Array.from({ length: size }, () => pick(pool)).join('');
}

/**
 * A phrase of `count` words of the list of `locale`. `uppercase` capitalizes each word, `digits` adds
 * a digit to one word and `symbols` joins the words with a symbol instead of a dash.
 */
export function generatePhrase({
  count = WORD_LIMITS.initial,
  locale = 'en',
  uppercase = false,
  digits = false,
  symbols = false,
} = {}) {
  const size = clamp(count, WORD_LIMITS);
  const words = wordsOf(locale);
  const chosen = Array.from({ length: size }, () => words[randomIndex(words.length)]);
  const shaped = uppercase ? chosen.map((word) => word[0].toUpperCase() + word.slice(1)) : chosen;

  if (digits) {
    const index = randomIndex(shaped.length);

    shaped[index] = `${shaped[index]}${pick(DIGITS)}`;
  }

  return shaped.join(symbols ? pick(SYMBOLS) : WORD_SEPARATOR);
}

/** The phrase of «Sugerirme una frase»: four words separated by spaces, easy to say and to type. */
export function suggestPhrase({ locale = 'en', count = SUGGESTED_PHRASE_WORDS } = {}) {
  const words = wordsOf(locale);

  return Array.from({ length: count }, () => words[randomIndex(words.length)]).join(' ');
}

/** The bits of a password drawn from these options, or of a phrase of these many words. */
export function generatedBitsOf({ mode = GENERATOR_MODES.characters, length, count, locale = 'en', ...options } = {}) {
  if (mode === GENERATOR_MODES.words) {
    return clamp(count ?? WORD_LIMITS.initial, WORD_LIMITS) * Math.log2(wordsOf(locale).length);
  }

  return clamp(length ?? CHARACTER_LIMITS.initial, CHARACTER_LIMITS) * Math.log2(characterSetsOf(options).join('').length);
}

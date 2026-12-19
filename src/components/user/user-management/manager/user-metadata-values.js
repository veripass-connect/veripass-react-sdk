/**
 * Metadata of an account as rows a person can read and write: a name and a value. A value typed as
 * a number, true or false, or a list between brackets is stored with that type; anything else as
 * text. What rows cannot express (an object, a list of lists) is shown as it is and saved untouched.
 */

export const METADATA_BAGS = Object.freeze({
  public: 'public_metadata',
  private: 'private_metadata',
  unsafe: 'unsafe_metadata',
});
export const METADATA_ERRORS = Object.freeze({ nameRequired: 'nameRequired', nameRepeated: 'nameRepeated' });

const TRUE_WORDS = Object.freeze(['true', 'verdadero']);
const FALSE_WORDS = Object.freeze(['false', 'falso']);
const NUMBER_PATTERN = /^-?(0|[1-9]\d*)(\.\d+)?$/;
const LIST_PATTERN = /^\[(.*)\]$/s;

const isScalar = (value) => ['string', 'number', 'boolean'].includes(typeof value);
const isPlainObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const unquoted = (text) => text.replace(/^(["'])(.*)\1$/s, '$2');

function parseScalar(text) {
  const trimmed = text.trim();
  const lowered = trimmed.toLowerCase();

  if (TRUE_WORDS.includes(lowered)) {
    return true;
  }

  if (FALSE_WORDS.includes(lowered)) {
    return false;
  }

  // "00417" is a code, not a number: only what a number writes back the same way is one.
  if (NUMBER_PATTERN.test(trimmed) && Number.isFinite(Number(trimmed))) {
    return Number(trimmed);
  }

  return text;
}

/** The value a typed text stands for: a number, a boolean, a list of those and texts, or the text itself. */
export function parseValue(text) {
  const typed = String(text ?? '');
  const list = LIST_PATTERN.exec(typed.trim());

  if (!list) {
    return parseScalar(typed);
  }

  const inner = list[1].trim();

  if (!inner) {
    return [];
  }

  return inner.split(',').map((item) => {
    const parsed = parseScalar(item.trim());

    return typeof parsed === 'string' ? unquoted(parsed.trim()) : parsed;
  });
}

/** Whether a row can show a value and take it back: a text, a number, a boolean or a flat list of those. */
export const isExpressible = (value) => isScalar(value) || (Array.isArray(value) && value.every(isScalar));

/** A value as its row shows it. What rows cannot express is written compactly, to be read only. */
export function textOfValue(value) {
  if (Array.isArray(value) && value.every(isScalar)) {
    return `[${value.map(String).join(', ')}]`;
  }

  return isScalar(value) ? String(value) : JSON.stringify(value);
}

/** The data of a bag that exist: a removed datum stays in the service as null and is not shown. */
export const entriesOfBag = (bag) =>
  isPlainObject(bag) ? Object.entries(bag).filter(([, value]) => value !== null && value !== undefined) : [];

/**
 * The rows of a bag. A row remembers the value it came from, so a datum nobody touched is saved
 * exactly as it was: a text that looks like a number stays a text.
 */
export function rowsOfBag(bag) {
  return entriesOfBag(bag).map(([name, value], index) => ({
    id: `row-${index}`,
    name,
    text: textOfValue(value),
    initialName: name,
    initialText: textOfValue(value),
    original: value,
    isLocked: !isExpressible(value),
  }));
}

export const emptyRow = (id) => ({
  id,
  name: '',
  text: '',
  initialName: '',
  initialText: '',
  original: undefined,
  isLocked: false,
});

const isBlank = (row) => !row.name.trim() && !row.text.trim();
const isUntouched = (row) => row.original !== undefined && row.text === row.initialText;

/** What is wrong with the rows, by row id. A row left empty is ignored, not an error. */
export function validateRows(rows = []) {
  const kept = rows.filter((row) => !isBlank(row));
  const names = kept.map((row) => row.name.trim());

  return Object.fromEntries(
    kept
      .map((row) => {
        const name = row.name.trim();

        if (!name) {
          return [row.id, METADATA_ERRORS.nameRequired];
        }

        return names.filter((other) => other === name).length > 1 ? [row.id, METADATA_ERRORS.nameRepeated] : null;
      })
      .filter(Boolean),
  );
}

/** The bag the rows stand for. */
export function bagOfRows(rows = []) {
  return Object.fromEntries(
    rows.filter((row) => !isBlank(row)).map((row) => [row.name.trim(), isUntouched(row) ? row.original : parseValue(row.text)]),
  );
}

/**
 * What is sent to save a bag. The service joins a bag key by key and never drops one, so a datum
 * that was removed is sent as null: it stops being shown and its key stays empty.
 */
export function patchOfRows(rows = [], previousBag = {}) {
  const next = bagOfRows(rows);
  const removed = entriesOfBag(previousBag)
    .map(([name]) => name)
    .filter((name) => !(name in next));

  return { ...next, ...Object.fromEntries(removed.map((name) => [name, null])) };
}

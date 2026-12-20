/**
 * Reading what other password managers export, on the device. Each importer answers the items as
 * `newItemContent` values; nothing is sent until the vault encrypts them.
 *
 * Sources: Bitwarden (unencrypted .json or .csv), KeePass and KeePassXC (.xml or .csv), LastPass
 * (.csv) and a generic CSV (name, site, user, password, notes, in English or Spanish).
 */
import { readCsvRecords } from './csv.js';
import { readTotpSeed } from './totp.js';
import { ITEM_KINDS, newItemContent, sameItemKeyOf } from './vault-items.js';

export const IMPORT_SOURCES = Object.freeze({ bitwarden: 'bitwarden', keepass: 'keepass', lastpass: 'lastpass', csv: 'csv' });

export const IMPORT_ERRORS = Object.freeze({
  empty: 'empty',
  unreadable: 'unreadable',
  encrypted: 'encrypted',
  missingColumns: 'missing_columns',
  noItems: 'no_items',
});

/** The columns each CSV source must have, as the error message names them. */
export const REQUIRED_COLUMNS = Object.freeze({
  [IMPORT_SOURCES.bitwarden]: ['name', 'login_uri', 'login_username', 'login_password'],
  [IMPORT_SOURCES.keepass]: ['title', 'username', 'password', 'url'],
  [IMPORT_SOURCES.lastpass]: ['url', 'username', 'password', 'name'],
  [IMPORT_SOURCES.csv]: ['name', 'url', 'username', 'password'],
});

const LASTPASS_NOTE_URL = 'http://sn';

export class VaultImportError extends Error {
  constructor(code, { source = '', columns = [] } = {}) {
    super(code);
    this.name = 'VaultImportError';
    this.code = code;
    this.source = source;
    this.columns = columns;
  }
}

const text = (value) => String(value ?? '').trim();

const totpOf = (value) => {
  const seed = readTotpSeed(text(value));

  return seed ? { secret: seed.secret, digits: seed.digits, period: seed.period, algorithm: seed.algorithm } : null;
};

const itemOf = ({ name, username, password, sites = [], notes, totp }) => {
  const seed = totpOf(totp);
  const hasLogin = Boolean(text(username) || text(password));
  const kind = hasLogin ? ITEM_KINDS.password : seed ? ITEM_KINDS.code : ITEM_KINDS.note;
  const cleanSites = sites.map(text).filter(Boolean);

  return newItemContent(kind, {
    name: text(name) || cleanSites[0] || text(username) || '',
    username: text(username),
    password: String(password ?? ''),
    sites: cleanSites,
    notes: kind === ITEM_KINDS.note ? '' : String(notes ?? '').trim(),
    text: kind === ITEM_KINDS.note ? String(notes ?? '').trim() : '',
    totp: seed,
  });
};

const requireColumns = (columns, source, accepted = REQUIRED_COLUMNS[source]) => {
  const missing = accepted.filter((column) => !columns.includes(column));

  if (missing.length) {
    throw new VaultImportError(IMPORT_ERRORS.missingColumns, { source, columns: REQUIRED_COLUMNS[source] });
  }
};

function readBitwardenJson(content) {
  let data;

  try {
    data = JSON.parse(content);
  } catch (error) {
    throw new VaultImportError(IMPORT_ERRORS.unreadable, { source: IMPORT_SOURCES.bitwarden });
  }

  if (data?.encrypted) {
    throw new VaultImportError(IMPORT_ERRORS.encrypted, { source: IMPORT_SOURCES.bitwarden });
  }

  if (!Array.isArray(data?.items)) {
    throw new VaultImportError(IMPORT_ERRORS.unreadable, { source: IMPORT_SOURCES.bitwarden });
  }

  return data.items
    .filter((entry) => entry && (entry.type === 1 || entry.type === 2))
    .map((entry) =>
      itemOf({
        name: entry.name,
        username: entry.login?.username,
        password: entry.login?.password,
        sites: (entry.login?.uris || []).map((uri) => uri?.uri),
        notes: entry.notes,
        totp: entry.login?.totp,
      }),
    );
}

function readBitwardenCsv(content) {
  const { columns, records } = readCsvRecords(content);

  requireColumns(columns, IMPORT_SOURCES.bitwarden);

  return records
    .filter((record) => ['login', 'note', ''].includes(text(record.type).toLowerCase()))
    .map((record) =>
      itemOf({
        name: record.name,
        username: record.login_username,
        password: record.login_password,
        sites: text(record.login_uri).split(','),
        notes: record.notes,
        totp: record.login_totp,
      }),
    );
}

function readKeepassCsv(content) {
  const { columns, records } = readCsvRecords(content);
  const isKeepass2 = ['account', 'login name', 'password', 'web site'].every((column) => columns.includes(column));

  if (isKeepass2) {
    return records.map((record) =>
      itemOf({
        name: record.account,
        username: record['login name'],
        password: record.password,
        sites: [record['web site']],
        notes: record.comments,
      }),
    );
  }

  requireColumns(columns, IMPORT_SOURCES.keepass);

  return records.map((record) =>
    itemOf({
      name: record.title,
      username: record.username,
      password: record.password,
      sites: [record.url],
      notes: record.notes,
      totp: record.totp,
    }),
  );
}

const XML_ENTITIES = Object.freeze({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" });

const decodeXml = (value) =>
  String(value ?? '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, name) => {
      if (name[0] === '#') {
        const code = name[1].toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);

        return Number.isFinite(code) ? String.fromCodePoint(code) : whole;
      }

      return XML_ENTITIES[name.toLowerCase()] ?? whole;
    });

/** KeePass 2 XML: each `<Entry>` outside `<History>` and outside the recycle bin, by its `<String>` keys. */
function readKeepassXml(content) {
  if (!/<KeePassFile[\s>]/.test(content)) {
    throw new VaultImportError(IMPORT_ERRORS.unreadable, { source: IMPORT_SOURCES.keepass });
  }

  const recycleBin = (content.match(/<RecycleBinUUID>([^<]*)<\/RecycleBinUUID>/) || [])[1] || '';
  const withoutHistory = content.replace(/<History>[\s\S]*?<\/History>/g, '');
  const withoutBin = recycleBin
    ? withoutHistory.replace(
        new RegExp(`<Group>\\s*<UUID>${recycleBin.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}</UUID>[\\s\\S]*?</Group>`, 'g'),
        '',
      )
    : withoutHistory;
  const entries = withoutBin.match(/<Entry>[\s\S]*?<\/Entry>/g) || [];

  return entries.map((entry) => {
    const fields = {};

    (entry.match(/<String>[\s\S]*?<\/String>/g) || []).forEach((field) => {
      const key = decodeXml((field.match(/<Key>([\s\S]*?)<\/Key>/) || [])[1]);
      const value = decodeXml((field.match(/<Value[^>]*>([\s\S]*?)<\/Value>/) || [])[1]);

      fields[key] = value;
    });

    return itemOf({
      name: fields.Title,
      username: fields.UserName,
      password: fields.Password,
      sites: [fields.URL],
      notes: fields.Notes,
      totp: fields.otp || fields['TimeOtp-Secret-Base32'],
    });
  });
}

function readLastpassCsv(content) {
  const { columns, records } = readCsvRecords(content);

  requireColumns(columns, IMPORT_SOURCES.lastpass);

  return records.map((record) => {
    const isNote = text(record.url).toLowerCase() === LASTPASS_NOTE_URL;

    return itemOf({
      name: record.name,
      username: isNote ? '' : record.username,
      password: isNote ? '' : record.password,
      sites: isNote ? [] : [record.url],
      notes: record.extra,
      totp: record.totp,
    });
  });
}

const GENERIC_COLUMNS = Object.freeze({
  name: ['name', 'nombre', 'title', 'título', 'titulo'],
  url: ['url', 'site', 'sitio', 'website', 'web', 'login_uri'],
  username: ['username', 'user', 'usuario', 'login', 'email', 'correo'],
  password: ['password', 'contraseña', 'contrasena', 'clave'],
  notes: ['notes', 'notas', 'note', 'nota', 'extra', 'comments'],
  totp: ['totp', 'otp', 'código', 'codigo'],
});

function readGenericCsv(content) {
  const { columns, records } = readCsvRecords(content);
  const columnOf = (field) => GENERIC_COLUMNS[field].find((name) => columns.includes(name));
  const found = Object.fromEntries(Object.keys(GENERIC_COLUMNS).map((field) => [field, columnOf(field)]));

  if (!found.password || (!found.name && !found.url)) {
    throw new VaultImportError(IMPORT_ERRORS.missingColumns, { source: IMPORT_SOURCES.csv, columns: REQUIRED_COLUMNS.csv });
  }

  return records.map((record) =>
    itemOf({
      name: record[found.name],
      username: record[found.username],
      password: record[found.password],
      sites: [record[found.url]],
      notes: record[found.notes],
      totp: record[found.totp],
    }),
  );
}

const looksLikeXml = (content) => /^\s*</.test(content);
const looksLikeJson = (content) => /^\s*[{[]/.test(content);

/**
 * Reads an exported file.
 * @param {Object} args
 * @param {string} args.source One of `IMPORT_SOURCES`.
 * @param {string} args.content The text of the file.
 * @returns {Array} The items, as `newItemContent` values. Throws `VaultImportError`.
 */
export function readExport({ source, content }) {
  const value = String(content ?? '').replace(/^\ufeff/, '');

  if (!value.trim()) {
    throw new VaultImportError(IMPORT_ERRORS.empty, { source });
  }

  const readers = {
    [IMPORT_SOURCES.bitwarden]: () => (looksLikeJson(value) ? readBitwardenJson(value) : readBitwardenCsv(value)),
    [IMPORT_SOURCES.keepass]: () => (looksLikeXml(value) ? readKeepassXml(value) : readKeepassCsv(value)),
    [IMPORT_SOURCES.lastpass]: () => readLastpassCsv(value),
    [IMPORT_SOURCES.csv]: () => readGenericCsv(value),
  };
  const read = readers[source];

  if (!read) {
    throw new VaultImportError(IMPORT_ERRORS.unreadable, { source });
  }

  const items = read().filter((item) => item.name || item.username || item.password || item.text);

  if (!items.length) {
    throw new VaultImportError(IMPORT_ERRORS.noItems, { source });
  }

  return items;
}

/**
 * What the review step shows: how many of each kind, which are already in the vault (they are not
 * imported again) and how many have no site.
 */
export function summarizeImport({ items, existing = [] }) {
  const known = new Set(existing.map(sameItemKeyOf));
  const fresh = [];
  const seen = new Set();
  let duplicates = 0;

  items.forEach((item) => {
    const key = sameItemKeyOf(item);

    if (known.has(key) || seen.has(key)) {
      duplicates += 1;
      return;
    }

    seen.add(key);
    fresh.push(item);
  });

  return {
    items: fresh,
    total: items.length,
    passwords: fresh.filter((item) => item.kind === ITEM_KINDS.password).length,
    notes: fresh.filter((item) => item.kind === ITEM_KINDS.note).length,
    codes: fresh.filter((item) => Boolean(item.totp)).length,
    duplicates,
    withoutSite: fresh.filter((item) => item.kind !== ITEM_KINDS.note && !item.sites.length).length,
  };
}

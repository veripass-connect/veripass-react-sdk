/** CSV (RFC 4180): quoted fields, doubled quotes, line breaks inside quotes, a byte order mark, `\r\n` or `\n`. */

const BOM = '﻿';

export function parseCsv(text) {
  const source = String(text ?? '').replace(new RegExp(`^${BOM}`), '');
  const rows = [];
  let row = [];
  let field = '';
  let isQuoted = false;

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];

    if (isQuoted) {
      if (character === '"' && source[index + 1] === '"') {
        field += '"';
        index += 1;
        continue;
      }

      if (character === '"') {
        isQuoted = false;
        continue;
      }

      field += character;
      continue;
    }

    if (character === '"' && !field) {
      isQuoted = true;
      continue;
    }

    if (character === ',') {
      row.push(field);
      field = '';
      continue;
    }

    if (character === '\n' || character === '\r') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';

      if (character === '\r' && source[index + 1] === '\n') {
        index += 1;
      }
      continue;
    }

    field += character;
  }

  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((cells) => cells.some((cell) => cell.trim()));
}

/** The rows of a CSV as objects keyed by the header, lower case and trimmed. */
export function readCsvRecords(text) {
  const [header = [], ...rows] = parseCsv(text);
  const keys = header.map((name) => name.trim().toLowerCase());

  return { columns: keys, records: rows.map((cells) => Object.fromEntries(keys.map((key, index) => [key, cells[index] ?? '']))) };
}

const quoted = (value) => {
  const text = String(value ?? '');

  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export const writeCsv = (rows) => `${rows.map((cells) => cells.map(quoted).join(',')).join('\r\n')}\r\n`;

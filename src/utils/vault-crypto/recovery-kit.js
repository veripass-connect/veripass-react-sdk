/**
 * The recovery kit: a PDF of one page made on the device, with the recovery key, its QR code and the
 * steps to use it. Written by hand (PDF 1.4, the standard Helvetica and Courier fonts, the QR as
 * filled squares) so the key never passes through a library or a server.
 */
import { qrCodeOf } from '../qr-code.js';
import { recoveryQrTextOf } from './recovery.js';

const PAGE_WIDTH = 595;
const PAGE_HEIGHT = 842;
const MARGIN = 60;
const TEXT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const AVERAGE_GLYPH = 0.5;
const QR_SIDE = 150;

const WIN_ANSI = Object.freeze({
  0x20ac: 0x80,
  0x2026: 0x85,
  0x2018: 0x91,
  0x2019: 0x92,
  0x201c: 0x93,
  0x201d: 0x94,
  0x2022: 0x95,
  0x2013: 0x96,
  0x2014: 0x97,
});

/** A text as a PDF string in WinAnsi: Latin letters with accents, ñ, ¿ and ¡ are kept; anything else is a question mark. */
const pdfStringOf = (text) =>
  [...String(text ?? '')]
    .map((character) => {
      const code = character.codePointAt(0);
      const byte = WIN_ANSI[code] ?? ((code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff) ? code : 0x3f);
      const glyph = String.fromCharCode(byte);

      return glyph === '\\' || glyph === '(' || glyph === ')' ? `\\${glyph}` : glyph;
    })
    .join('');

function linesOf(text, size, width = TEXT_WIDTH) {
  const limit = Math.max(10, Math.floor(width / (size * AVERAGE_GLYPH)));
  const lines = [];
  let line = '';

  String(text ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .forEach((word) => {
      const next = line ? `${line} ${word}` : word;

      if (next.length > limit && line) {
        lines.push(line);
        line = word;
        return;
      }

      line = next;
    });

  if (line) {
    lines.push(line);
  }

  return lines;
}

/**
 * @param {Object} args
 * @param {string} args.recoveryKey The key, in its groups.
 * @param {{ title: string, created: string, intro: string, keyLabel: string, qrLabel: string, steps: string[], warning: string, footer: string }} args.texts
 * @returns {Uint8Array} The bytes of the PDF.
 */
export function recoveryKitPdfOf({ recoveryKey, texts }) {
  const commands = [];
  let cursor = PAGE_HEIGHT - MARGIN;

  const write = ({ text, font = 'F1', size = 11, x = MARGIN, width = TEXT_WIDTH, gap = 4 }) => {
    linesOf(text, size, width).forEach((line) => {
      cursor -= size + gap;
      commands.push(`BT /${font} ${size} Tf ${x} ${cursor.toFixed(1)} Td (${pdfStringOf(line)}) Tj ET`);
    });
  };

  write({ text: texts.title, font: 'F2', size: 20 });
  write({ text: texts.created, size: 11, gap: 8 });
  cursor -= 10;
  write({ text: texts.intro, size: 11 });
  cursor -= 18;
  write({ text: texts.keyLabel, size: 10 });
  write({ text: recoveryKey, font: 'F3', size: 18, gap: 8 });
  cursor -= 16;

  const code = qrCodeOf(recoveryQrTextOf(recoveryKey));

  if (code) {
    const cell = QR_SIDE / code.size;
    const top = cursor;

    commands.push('0.12 0.16 0.23 rg');
    code.modules.forEach((row, rowIndex) =>
      row.forEach((isDark, columnIndex) => {
        if (isDark) {
          const x = MARGIN + columnIndex * cell;
          const y = top - (rowIndex + 1) * cell;

          commands.push(`${x.toFixed(2)} ${y.toFixed(2)} ${cell.toFixed(2)} ${cell.toFixed(2)} re f`);
        }
      }),
    );
    commands.push('0 0 0 rg');

    const besideX = MARGIN + QR_SIDE + 24;
    const saved = cursor;

    cursor = top - 4;
    write({ text: texts.qrLabel, size: 11, x: besideX, width: TEXT_WIDTH - QR_SIDE - 24 });
    cursor = Math.min(saved - QR_SIDE, cursor) - 18;
  }

  texts.steps.forEach((step, index) => write({ text: `${index + 1}. ${step}`, size: 11 }));
  cursor -= 14;
  write({ text: texts.warning, font: 'F2', size: 11 });
  cursor = MARGIN;
  write({ text: texts.footer, size: 9 });

  const content = commands.join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R >> >> /Contents 7 0 R >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold /Encoding /WinAnsiEncoding >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];
  let body = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
  const offsets = [];

  objects.forEach((object, index) => {
    offsets.push(body.length);
    body += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });

  const startXref = body.length;

  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  body += offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('');
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${startXref}\n%%EOF\n`;

  return Uint8Array.from(body, (character) => character.charCodeAt(0));
}

export const RECOVERY_KIT_FILE_NAME = 'veripass-vault-recovery-kit.pdf';

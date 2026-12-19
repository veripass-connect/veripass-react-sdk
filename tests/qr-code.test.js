import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

import { qrCodeOf } from '../src/utils/qr-code.js';

// Digests of the modules, taken once from a reference encoder (the qrcodegen that `qrcode.react`
// bundles): 96 of 96 inputs across versions 1 to 20 matched module by module on 2026-12-18.
const digestOf = (code) =>
  createHash('sha256')
    .update(code.modules.map((row) => row.map((isDark) => (isDark ? '1' : '0')).join('')).join('\n'))
    .digest('hex')
    .slice(0, 16);

const OTPAUTH = 'otpauth://totp/Veripass:laura.gomez%40acme.co?secret=JBSWY3DPEHPK3PXPK4YTQMJSGE2DGNBV&issuer=Veripass';

test('a short text is a version 1 code, the same the reference draws', () => {
  const code = qrCodeOf('Veripass');

  assert.equal(code.version, 1);
  assert.equal(code.size, 21);
  assert.equal(code.mask, 6);
  assert.equal(digestOf(code), 'f3f31555020f3234');
});

test('the address of an authenticator is drawn as the reference draws it', () => {
  const code = qrCodeOf(OTPAUTH);

  assert.equal(code.version, 6);
  assert.equal(code.size, 41);
  assert.equal(code.mask, 6);
  assert.equal(digestOf(code), 'da165a4570a574ab');
});

test('a long text reaches the large versions', () => {
  const code = qrCodeOf('x'.repeat(600));

  assert.equal(code.version, 19);
  assert.equal(code.size, 93);
  assert.equal(code.mask, 0);
  assert.equal(digestOf(code), 'ab96c562b62eec11');
});

test('the modules are a square of booleans', () => {
  const code = qrCodeOf(OTPAUTH);

  assert.equal(code.modules.length, code.size);
  assert.ok(code.modules.every((row) => row.length === code.size && row.every((cell) => typeof cell === 'boolean')));
});

test('nothing to draw, or too much, answers null', () => {
  assert.equal(qrCodeOf(''), null);
  assert.equal(qrCodeOf('x'.repeat(700)), null);
});

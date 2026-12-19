import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import {
  __resetVeripassTransportForTesting,
  clearVeripassTransport,
  readVeripassDeviceToken,
  readVeripassRefreshToken,
  readVeripassTicket,
  saveVeripassDeviceToken,
  saveVeripassRefreshToken,
  saveVeripassTicket,
} from '../src/config/veripass-transport-store.js';

const fakeStorage = () => {
  const values = new Map();

  return {
    values,
    getItem: (key) => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
};

beforeEach(() => {
  __resetVeripassTransportForTesting();
  delete globalThis.sessionStorage;
  delete globalThis.localStorage;
});

test('without a browser storage the transport remembers in memory', () => {
  saveVeripassTicket('vat_1');

  assert.equal(readVeripassTicket(), 'vat_1');
});

test('the ticket and the refresh token stay in the tab; the device token outlives it', () => {
  globalThis.sessionStorage = fakeStorage();
  globalThis.localStorage = fakeStorage();

  saveVeripassTicket('vat_1');
  saveVeripassRefreshToken('vrt_1');
  saveVeripassDeviceToken('vdv_1');

  assert.deepEqual([...globalThis.sessionStorage.values.keys()].sort(), ['veripass::auth::refresh', 'veripass::auth::ticket']);
  assert.deepEqual([...globalThis.localStorage.values.keys()], ['veripass::auth::device']);
  assert.equal(JSON.stringify([...globalThis.localStorage.values.values()]).includes('vrt_'), false);
});

test('an empty value never replaces what is kept', () => {
  saveVeripassTicket('vat_1');
  saveVeripassTicket(null);
  saveVeripassTicket('');

  assert.equal(readVeripassTicket(), 'vat_1');
});

test('closing a session forgets the ticket and the refresh token, not the browser', () => {
  globalThis.sessionStorage = fakeStorage();
  globalThis.localStorage = fakeStorage();
  saveVeripassTicket('vat_1');
  saveVeripassRefreshToken('vrt_1');
  saveVeripassDeviceToken('vdv_1');

  clearVeripassTransport();

  assert.equal(readVeripassTicket(), null);
  assert.equal(readVeripassRefreshToken(), null);
  assert.equal(readVeripassDeviceToken(), 'vdv_1');
});

test('a storage that refuses does not break a request', () => {
  globalThis.sessionStorage = {
    getItem: () => {
      throw new Error('denied');
    },
    setItem: () => {
      throw new Error('denied');
    },
    removeItem: () => {
      throw new Error('denied');
    },
  };

  saveVeripassTicket('vat_1');

  assert.equal(readVeripassTicket(), 'vat_1');
  clearVeripassTransport();
  assert.equal(readVeripassTicket(), null);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { consumeReturnTo, forgetReturnTo, rememberReturnTo, sameSitePathOf } from '../src/hooks/return-to.js';

const KEY = 'veripass::auth::return-to';
const PAGE = '/client/memory-store/connections?connection=con-1#memories';
const HOUR = 60 * 60 * 1000;

const createStore = () => {
  const kept = new Map();

  return {
    getItem: (key) => kept.get(key) ?? null,
    setItem: (key, value) => kept.set(key, value),
    removeItem: (key) => kept.delete(key),
  };
};

test('the page asked for comes back whole, and only once', () => {
  const store = createStore();

  rememberReturnTo(PAGE, { store });

  assert.equal(consumeReturnTo({ store }), PAGE);
  assert.equal(consumeReturnTo({ store }), '');
});

test('nothing kept, or something unreadable, answers nothing', () => {
  const store = createStore();

  assert.equal(consumeReturnTo({ store }), '');

  store.setItem(KEY, 'not json');
  assert.equal(consumeReturnTo({ store }), '');
  assert.equal(store.getItem(KEY), null);
});

test('an address that leaves the site is not one', () => {
  const elsewhere = [
    'https://evil.example/client',
    'javascript:alert(1)',
    '//evil.example',
    '/\\evil.example',
    '/\t/evil.example',
    '/.//evil.example',
    '/client/..//evil.example',
    'client/home',
    '',
    null,
    { toString: () => '/client' },
  ];

  elsewhere.forEach((address) => assert.equal(sameSitePathOf(address), '', String(address)));
  assert.equal(sameSitePathOf('/client?next=https://evil.example'), '/client?next=https://evil.example');
});

test('an address written in the storage by something else is checked again when it is read', () => {
  const store = createStore();

  store.setItem(KEY, JSON.stringify({ path: '//evil.example', at: Date.now() }));

  assert.equal(consumeReturnTo({ store }), '');
});

test('it is forgotten after an hour, and when the person signs out', () => {
  const store = createStore();

  rememberReturnTo(PAGE, { store, now: 0 });
  assert.equal(consumeReturnTo({ store, now: HOUR }), PAGE);

  rememberReturnTo(PAGE, { store, now: 0 });
  assert.equal(consumeReturnTo({ store, now: HOUR + 1 }), '');

  rememberReturnTo(PAGE, { store });
  forgetReturnTo({ store });
  assert.equal(consumeReturnTo({ store }), '');
});

test('a browser that refuses its storage signs in as before', () => {
  const refuse = () => {
    throw new Error('denied');
  };
  const store = { getItem: refuse, setItem: refuse, removeItem: refuse };

  assert.doesNotThrow(() => rememberReturnTo(PAGE, { store }));
  assert.equal(consumeReturnTo({ store }), '');
});

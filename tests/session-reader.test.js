import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./support/source-resolver.js', import.meta.url);

const { readVeripassSessionPerson, hasVeripassSession, signOutVeripass } =
  await import('../src/config/veripass-session-reader.js');

const SESSION_KEY = 'veripass::auth::user-data';

const browserWith = (stored) => {
  const values = new Map(stored === undefined ? [] : [[SESSION_KEY, JSON.stringify(stored)]]);
  const events = [];

  globalThis.window = {
    localStorage: {
      getItem: (key) => (values.has(key) ? values.get(key) : null),
      setItem: (key, value) => values.set(key, value),
      removeItem: (key) => values.delete(key),
    },
    dispatchEvent: (event) => events.push(event.type),
  };

  return { values, events };
};

beforeEach(() => {
  delete globalThis.window;
});

test('a page outside the provider reads who is signed in, never the token (KI-80)', () => {
  browserWith({ token: 'secret-token', refresh_token: 'refresh', identity: 'idt-1', payload: { profile: { username: 'ana' } } });

  const person = readVeripassSessionPerson();

  assert.equal(person.identity, 'idt-1');
  assert.equal(person.payload.profile.username, 'ana');
  assert.equal('token' in person, false);
  assert.equal('refresh_token' in person, false);
  assert.equal(hasVeripassSession(), true);
});

test('a protected session keeps the person without a token, and still counts as open', () => {
  browserWith({ identity: 'idt-1', has_session: true });

  assert.equal(hasVeripassSession(), true);
});

test('nobody, or a corrupt copy, is no session', () => {
  browserWith();
  assert.equal(readVeripassSessionPerson(), null);
  assert.equal(hasVeripassSession(), false);

  globalThis.window.localStorage.setItem(SESSION_KEY, '{not json');
  assert.equal(hasVeripassSession(), false);
});

test('signing out forgets the session on this browser and tells the open pages', async () => {
  const { values, events } = browserWith({ identity: 'idt-1', has_session: false });

  await signOutVeripass();

  assert.equal(values.has(SESSION_KEY), false);
  assert.deepEqual(events, ['veripass::logout']);
});

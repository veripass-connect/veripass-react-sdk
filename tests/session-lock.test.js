import { test } from 'node:test';
import assert from 'node:assert/strict';

import { guardTargetOf, lockUrlOf, personOfSession } from '../src/hooks/session-lock.js';

const LOCK = '/auth/lock-screen';
const LOGIN = '/auth/login';
const PERSON = { name: 'Amara Diallo', email: 'amara@acme.co' };
const SESSION = { token: 'access', payload: { profile: { display_name: 'Amara Diallo', primary_email_address: 'amara@acme.co' } } };

test('the person of a session is the name and e-mail the lock screen asks with, or nobody without an e-mail', () => {
  assert.deepEqual(personOfSession(SESSION), PERSON);
  assert.deepEqual(personOfSession({ profile: { primary_email_address: 'amara@acme.co' } }), { name: '', email: 'amara@acme.co' });
  assert.equal(personOfSession({ payload: { profile: { display_name: 'No mail' } } }), null);
  assert.equal(personOfSession(null), null);
});

test('a locked session goes back to the lock screen from any page that is not public, the back button included', () => {
  const locked = { lockUrl: LOCK, lockedPerson: PERSON, user: null, loginUrl: LOGIN };

  assert.equal(guardTargetOf({ ...locked, pathname: '/client/overview', isPublic: false }), LOCK);
  assert.equal(guardTargetOf({ ...locked, pathname: LOCK, isPublic: false }), null);
  assert.equal(guardTargetOf({ ...locked, pathname: LOGIN, isPublic: true }), null);
});

test('an unlocked session opens its pages, and nobody signed in is sent to sign in', () => {
  assert.equal(guardTargetOf({ pathname: '/client/overview', isPublic: false, lockUrl: LOCK, user: SESSION, loginUrl: LOGIN }), null);
  assert.equal(guardTargetOf({ pathname: '/client/overview', isPublic: false, lockUrl: LOCK, user: null, loginUrl: LOGIN }), LOGIN);
});

test('without a lock screen nothing locks: the host keeps signing out as before', () => {
  assert.equal(
    guardTargetOf({ pathname: '/client/overview', isPublic: false, lockedPerson: PERSON, user: null, loginUrl: LOGIN }),
    LOGIN,
  );
});

test('a session locked by its lock screen stays locked in a host that never named the path', () => {
  const lockedPerson = { ...PERSON, lockUrl: LOCK };
  const lockUrl = lockUrlOf({ lockedPerson });

  assert.equal(lockUrl, LOCK);
  assert.equal(guardTargetOf({ pathname: '/client/overview', isPublic: false, lockUrl, lockedPerson, user: null, loginUrl: LOGIN }), LOCK);
  assert.equal(guardTargetOf({ pathname: LOCK, isPublic: false, lockUrl, lockedPerson, user: null, loginUrl: LOGIN }), null);
});

test('the path the host named wins, and a path kept in the browser never leads to another site', () => {
  assert.equal(lockUrlOf({ lockUrl: '/lock', lockedPerson: { ...PERSON, lockUrl: LOCK } }), '/lock');
  assert.equal(lockUrlOf({ lockedPerson: { ...PERSON, lockUrl: 'https://evil.example/lock' } }), '');
  assert.equal(lockUrlOf({ lockedPerson: { ...PERSON, lockUrl: '//evil.example' } }), '');
  assert.equal(lockUrlOf({ lockedPerson: PERSON }), '');
  assert.equal(lockUrlOf(), '');
});

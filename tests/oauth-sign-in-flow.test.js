import test from 'node:test';
import assert from 'node:assert/strict';

import { CONSENT_PROBLEMS } from '../src/components/auth/consent/shared/consent-flow.js';
import {
  oauthSignInCopyOf,
  readCompleted,
  readDescribed,
  ticketOf,
} from '../src/components/auth/oauth-sign-in/oauth-sign-in-flow.js';

test('reads the ticket the provider put after #', () => {
  assert.equal(ticketOf('#ticket=abc%2Bdef'), 'abc+def');
  assert.equal(ticketOf(''), '');
});

test('names the application that asks, or the problem that stops the page', () => {
  assert.deepEqual(readDescribed({ success: true, result: { application: 'Claude' } }), { application: 'Claude' });
  assert.deepEqual(readDescribed({ success: false, status: 410, message: 'expired' }), { problem: CONSENT_PROBLEMS.expired });
  assert.deepEqual(readDescribed({ success: true, result: {} }), { problem: CONSENT_PROBLEMS.unavailable });
  assert.deepEqual(readDescribed(null), { problem: CONSENT_PROBLEMS.unavailable });
});

test('follows only a safe address of the provider, and a refused session is a flow to start again', () => {
  const back = 'https://id.veripass.test/oauth/interaction/flow-1/signed-in?token=t';

  assert.deepEqual(readCompleted({ success: true, result: { return_to: back } }), { returnTo: back });
  assert.deepEqual(readCompleted({ success: true, result: { return_to: 'javascript:alert(1)' } }), {
    problem: CONSENT_PROBLEMS.unavailable,
  });
  assert.deepEqual(readCompleted({ success: false, status: 401, message: 'credentials' }), { problem: CONSENT_PROBLEMS.expired });
  assert.deepEqual(readCompleted({ success: false, status: 503, message: 'unavailable' }), {
    problem: CONSENT_PROBLEMS.unavailable,
  });
});

test('says in the language of the person who asks them to sign in', () => {
  assert.equal(oauthSignInCopyOf({ locale: 'es', application: 'Claude' }).title, 'Inicia sesión para continuar en Claude');
  assert.equal(oauthSignInCopyOf({ application: 'Claude' }).returning, 'Going back to Claude');
});

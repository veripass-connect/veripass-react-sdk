import { test } from 'node:test';
import assert from 'node:assert/strict';

import { CONSENT_COPY } from '../src/components/auth/consent/shared/consent.copy.js';
import { CONSENT_PROBLEMS } from '../src/components/auth/consent/shared/consent-flow.js';
import {
  outcomeOfDecision,
  problemOfAnswer,
  returnAddressOf,
  ticketOf,
} from '../src/components/auth/consent/request/consent-request-flow.js';

test('reads the ticket the provider put after #, and nothing else', () => {
  assert.equal(ticketOf('#ticket=abc-123_x'), 'abc-123_x');
  assert.equal(ticketOf('#ticket=a%2Bb'), 'a+b');
  assert.equal(ticketOf('ticket=plain'), 'plain');
  assert.equal(ticketOf('#other=1'), '');
  assert.equal(ticketOf(''), '');
  assert.equal(ticketOf(undefined), '');
});

test('goes back only to an absolute https address of the provider, or http on this computer', () => {
  assert.equal(returnAddressOf('https://id.veripass.test/oauth/authorize/f1'), 'https://id.veripass.test/oauth/authorize/f1');
  assert.equal(returnAddressOf('http://localhost:3600/oauth/authorize/f1'), 'http://localhost:3600/oauth/authorize/f1');
  assert.equal(returnAddressOf('http://id.veripass.test/oauth/authorize/f1'), '');
  assert.equal(returnAddressOf('javascript:alert(1)'), '');
  assert.equal(returnAddressOf('/oauth/authorize/f1'), '');
  assert.equal(returnAddressOf('//evil.test/x'), '');
  assert.equal(returnAddressOf('https://user:pass@id.veripass.test/'), '');
  assert.equal(returnAddressOf(null), '');
});

test('names the problem of a failed answer, or unavailable for one the SDK does not know', () => {
  assert.equal(problemOfAnswer({ success: false, message: 'expired' }), CONSENT_PROBLEMS.expired);
  assert.equal(problemOfAnswer({ success: false, message: 'Internal server error' }), CONSENT_PROBLEMS.unavailable);
  assert.equal(problemOfAnswer({ success: false, isNetworkError: true }), CONSENT_PROBLEMS.unavailable);
  assert.equal(problemOfAnswer({ success: true }), '');
});

test('after a decision: back to the provider, choose again with the new ticket, or stop', () => {
  assert.deepEqual(outcomeOfDecision({ success: true, result: { return_to: 'https://id.veripass.test/oauth/authorize/f1' } }), {
    returnTo: 'https://id.veripass.test/oauth/authorize/f1',
  });
  assert.deepEqual(outcomeOfDecision({ success: true, result: { problem: 'nothing_to_give', ticket: 't2' } }), {
    problem: CONSENT_PROBLEMS.nothingToGive,
    ticket: 't2',
    again: true,
  });
  assert.deepEqual(outcomeOfDecision({ success: true, result: { return_to: 'javascript:void(0)' } }), {
    problem: CONSENT_PROBLEMS.unavailable,
  });
  assert.deepEqual(outcomeOfDecision({ success: false, message: 'expired' }), { problem: CONSENT_PROBLEMS.expired });
  assert.deepEqual(outcomeOfDecision(null), { problem: CONSENT_PROBLEMS.unavailable });
});

test('says the waiting and the access rule that refuses in both languages', () => {
  for (const locale of ['en', 'es']) {
    assert.ok(CONSENT_COPY[locale].loading.title && CONSENT_COPY[locale].loading.lead && CONSENT_COPY[locale].loading.label);
    assert.ok(CONSENT_COPY[locale].problems.refused);
  }
});

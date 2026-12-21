import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  bearerTokenOf,
  buildContractHeaders,
  carriesThePerson,
  describeFailure,
  readRetryAfterSeconds,
  readStepUpChallenge,
  readTransportState,
} from '../src/services/base/transport-headers.js';

test('without an opt-in a request carries no contract header', () => {
  assert.deepEqual(buildContractHeaders(), {});
  assert.deepEqual(buildContractHeaders({ config: {}, ticket: 'vat_1', deviceToken: 'vdv_1' }), {});
});

test('each contract adds its own header and nothing else', () => {
  assert.deepEqual(buildContractHeaders({ config: { authContract: 'v2' } }), { 'x-veripass-auth-contract': 'v2' });
  assert.deepEqual(buildContractHeaders({ config: { tokenContract: 2 } }), { 'x-veripass-token-contract': '2' });
  assert.deepEqual(buildContractHeaders({ config: { tokenContract: '2' } }), { 'x-veripass-token-contract': '2' });
  assert.deepEqual(buildContractHeaders({ config: { authContract: 'v9', tokenContract: 7 } }), {});
});

test('a browser asks to be remembered once and then presents its token', () => {
  assert.deepEqual(buildContractHeaders({ config: { rememberDevice: true } }), { 'x-veripass-device': 'new' });
  assert.deepEqual(buildContractHeaders({ config: { locale: 'es-CO' } }), { 'x-veripass-locale': 'es' });
  assert.deepEqual(buildContractHeaders({ config: { locale: ' EN ' } }), { 'x-veripass-locale': 'en' });
  assert.deepEqual(buildContractHeaders({ config: { locale: '1\n2' } }), {});
  assert.deepEqual(buildContractHeaders({ config: { locale: { code: 'es' } } }), {});
  assert.deepEqual(buildContractHeaders({ config: { rememberDevice: true }, deviceToken: 'vdv_abc' }), {
    'x-veripass-device': 'vdv_abc',
  });
  assert.deepEqual(buildContractHeaders({ config: {}, deviceToken: 'vdv_abc' }), {});
});

test('the ticket travels only when the request acts for a person who has no session yet', () => {
  assert.deepEqual(buildContractHeaders({ ticket: 'vat_1' }), {});
  assert.deepEqual(buildContractHeaders({ ticket: 'vat_1', wantsTicket: true }), { 'x-veripass-ticket': 'vat_1' });
  assert.deepEqual(buildContractHeaders({ ticket: 'vat_1', wantsTicket: true, isSession: true }), {});
});

test('a call carries the person when it asks to, and always under the auth contract v2 unless it refuses', () => {
  assert.equal(carriesThePerson(), false);
  assert.equal(carriesThePerson({ session: true }), true);
  assert.equal(carriesThePerson({ config: { authContract: 'v2' } }), true);
  assert.equal(carriesThePerson({ session: false, config: { authContract: 'v2' } }), false);
});

test('the next ticket comes from the header before the body', () => {
  const fromHeader = readTransportState({
    headers: { 'X-Veripass-Ticket': 'vat_next' },
    data: { result: { ticket: 'vat_body' } },
  });
  const fromBody = readTransportState({ headers: {}, data: { result: { token: null, ticket: 'vat_body' } } });
  const fromAxios = readTransportState({ headers: { get: (name) => (name === 'x-veripass-ticket' ? 'vat_axios' : null) } });

  assert.equal(fromHeader.ticket, 'vat_next');
  assert.equal(fromBody.ticket, 'vat_body');
  assert.equal(fromAxios.ticket, 'vat_axios');
});

test('the ticket of a second step is not taken for an access ticket', () => {
  const state = readTransportState({ data: { result: null, second_factor: { ticket: 'sft_1', methods: [] } } });

  assert.equal(state.ticket, null);
});

test('only a device token of the service is kept', () => {
  assert.equal(readTransportState({ data: { result: { device_token: 'vdv_abc' } } }).deviceToken, 'vdv_abc');
  assert.equal(readTransportState({ data: { result: { device_token: 'something-else' } } }).deviceToken, null);
  assert.equal(readTransportState({ data: { result: { refresh_token: 'vrt_1' } } }).refreshToken, 'vrt_1');
  assert.deepEqual(readTransportState({ data: 'not an envelope' }), { ticket: null, deviceToken: null, refreshToken: null });
});

test('the wait is read in seconds or as a date', () => {
  const now = Date.parse('2026-12-18T10:00:00Z');

  assert.equal(readRetryAfterSeconds({ 'Retry-After': '41' }), 41);
  assert.equal(readRetryAfterSeconds({ 'retry-after': 'Fri, 18 Dec 2026 10:00:30 GMT' }, now), 30);
  assert.equal(readRetryAfterSeconds({ 'retry-after': 'soon' }), null);
  assert.equal(readRetryAfterSeconds({}), null);
  assert.equal(readRetryAfterSeconds(null), null);
});

test('a 401 that asks to prove it again is told apart from an expired session', () => {
  const header = 'Bearer error="insufficient_user_authentication", max_age="300"';

  assert.deepEqual(readStepUpChallenge({ status: 401, headers: { 'WWW-Authenticate': header } }), { maxAgeSeconds: 300 });
  assert.equal(readStepUpChallenge({ status: 401, headers: { 'www-authenticate': 'Bearer error="invalid_token"' } }), null);
  assert.equal(readStepUpChallenge({ status: 403, headers: { 'www-authenticate': header } }), null);
  assert.equal(readStepUpChallenge({ status: 401, headers: {} }), null);
});

test('a failed request answers the envelope of the service with a transport note', () => {
  const failure = describeFailure({
    response: {
      status: 429,
      headers: { 'retry-after': '12' },
      data: { status: 429, success: false, message: 'Too many attempts. Try again later.', result: null },
    },
  });

  assert.equal(failure.success, false);
  assert.equal(failure.message, 'Too many attempts. Try again later.');
  assert.deepEqual(failure.transport, { status: 429, retryAfterSeconds: 12, stepUp: null });
});

test('a second step keeps its methods beside the result', () => {
  const failure = describeFailure({
    response: {
      status: 468,
      headers: {},
      data: {
        status: 468,
        success: false,
        result: null,
        second_factor: { ticket: 'sft_1', methods: [{ method: 'authenticator' }] },
      },
    },
  });

  assert.equal(failure.status, 468);
  assert.equal(failure.second_factor.methods[0].method, 'authenticator');
});

test('a timeout and an unreachable service are told apart from an answer', () => {
  assert.equal(describeFailure({ code: 'ECONNABORTED', message: 'timeout of 31000ms exceeded' }).isTimeout, true);
  assert.deepEqual(describeFailure({ message: 'Network Error' }), {
    success: false,
    isNetworkError: true,
    message: 'The service could not be reached.',
    result: null,
  });
  assert.equal(describeFailure({ response: { status: 502, headers: {}, data: '<html>' } }).status, 502);
});

test('bearerTokenOf reads the access token a request carries, so its key proof names it', () => {
  assert.equal(bearerTokenOf({ Authorization: 'Bearer abc.def' }), 'abc.def');
  assert.equal(bearerTokenOf({ authorization: 'bearer abc.def' }), 'abc.def');
  assert.equal(bearerTokenOf({ get: (name) => (name === 'Authorization' ? 'Bearer abc.def' : undefined) }), 'abc.def');
  assert.equal(bearerTokenOf({ Authorization: 'Basic abc' }), null);
  assert.equal(bearerTokenOf({}), null);
  assert.equal(bearerTokenOf(undefined), null);
});

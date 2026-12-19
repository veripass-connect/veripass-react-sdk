import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';

import { __resetVeripassConfigForTesting, configureVeripass } from '../src/config/veripass-config.js';
import {
  __memoryVaultStorageForTesting,
  __resetVeripassSessionVaultForTesting,
  clearVeripassSessionVault,
  createVeripassKeyProof,
  holdVeripassAccessToken,
  isSessionProtected,
  onVeripassAccessToken,
  readVeripassAccessToken,
  readVeripassRefreshToken,
  rememberVeripassRefreshToken,
} from '../src/config/veripass-session-vault.js';
import { RENEWAL, renewWith } from '../src/services/security/token/session-renewal.js';
import { withoutRefreshSecrets, withoutSessionSecrets } from '../src/hooks/session-persistence.js';

const REFRESH_ADDRESS = 'https://veripass.test/security/token/refresh';
const decode = (segment) => JSON.parse(Buffer.from(segment, 'base64url').toString('utf8'));
const digestOf = async (value) =>
  Buffer.from(await webcrypto.subtle.digest('SHA-256', new TextEncoder().encode(value))).toString('base64url');

const verify = async (proof) => {
  const [header, claims, signature] = proof.split('.');
  const key = await webcrypto.subtle.importKey('jwk', decode(header).jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, [
    'verify',
  ]);

  return webcrypto.subtle.verify(
    { name: 'ECDSA', hash: 'SHA-256' },
    key,
    Buffer.from(signature, 'base64url'),
    new TextEncoder().encode(`${header}.${claims}`),
  );
};

let storage;
const silence = console.warn;

beforeEach(() => {
  storage = __memoryVaultStorageForTesting();
  __resetVeripassSessionVaultForTesting({ storage });
  __resetVeripassConfigForTesting();
  console.warn = silence;
});

test('a host is protected only when it asks for it', () => {
  assert.equal(isSessionProtected(), false);

  configureVeripass({ protectedSession: true });

  assert.equal(isSessionProtected(), true);
});

test('the access token lives in memory and whoever listens hears it change', () => {
  const heard = [];
  const stop = onVeripassAccessToken((token) => heard.push(token));

  holdVeripassAccessToken('access-1');
  holdVeripassAccessToken('');
  stop();
  holdVeripassAccessToken('access-2');

  assert.deepEqual(heard, ['access-1', null]);
  assert.equal(readVeripassAccessToken(), 'access-2');
});

test('a proof is signed by a key the browser cannot export, for the method and the address', async () => {
  const proof = await createVeripassKeyProof({ method: 'post', url: `${REFRESH_ADDRESS}?x=1#y` });
  const [header, claims] = proof.split('.').map((segment, index) => (index < 2 ? decode(segment) : segment));
  const stored = await storage.get('device-key');

  assert.equal(await verify(proof), true);
  assert.deepEqual({ alg: header.alg, typ: header.typ }, { alg: 'ES256', typ: 'dpop+jwt' });
  assert.deepEqual(Object.keys(header.jwk).sort(), ['crv', 'kty', 'x', 'y']);
  assert.equal(claims.htm, 'POST');
  assert.equal(claims.htu, REFRESH_ADDRESS);
  assert.equal(claims.jti.length >= 16, true);
  assert.equal('ath' in claims, false);
  assert.equal(stored.privateKey.extractable, false);
  await assert.rejects(webcrypto.subtle.exportKey('jwk', stored.privateKey));
});

test('every proof of a browser is signed with the same key, and names the token it renews', async () => {
  const first = await createVeripassKeyProof({ method: 'POST', url: REFRESH_ADDRESS, token: 'vrt_one' });
  const second = await createVeripassKeyProof({ method: 'POST', url: REFRESH_ADDRESS, token: 'vrt_two' });
  const [firstHeader, firstClaims] = first.split('.').slice(0, 2).map(decode);
  const [secondHeader, secondClaims] = second.split('.').slice(0, 2).map(decode);

  assert.deepEqual(firstHeader.jwk, secondHeader.jwk);
  assert.equal(firstClaims.ath, await digestOf('vrt_one'));
  assert.equal(secondClaims.ath, await digestOf('vrt_two'));
  assert.notEqual(firstClaims.jti, secondClaims.jti);
});

test('signing out forgets the tokens and the key: the next session gets a new key', async () => {
  const before = decode((await createVeripassKeyProof({ method: 'POST', url: REFRESH_ADDRESS })).split('.')[0]).jwk;

  holdVeripassAccessToken('access-1');
  await rememberVeripassRefreshToken('vrt_one');
  await clearVeripassSessionVault();

  const after = decode((await createVeripassKeyProof({ method: 'POST', url: REFRESH_ADDRESS })).split('.')[0]).jwk;

  assert.equal(readVeripassAccessToken(), null);
  assert.equal(await readVeripassRefreshToken(), null);
  assert.notDeepEqual(before, after);
});

test('a renewal keeps the new refresh token and holds the new access token', async () => {
  await rememberVeripassRefreshToken('vrt_one');

  const sent = [];
  const renewal = await renewWith({
    send: async (refreshToken) => {
      sent.push(refreshToken);

      return { success: true, result: { token: 'access-2', refresh_token: 'vrt_two' } };
    },
  });

  assert.deepEqual(sent, ['vrt_one']);
  assert.deepEqual(renewal, { status: RENEWAL.renewed, token: 'access-2' });
  assert.equal(readVeripassAccessToken(), 'access-2');
  assert.equal(await readVeripassRefreshToken(), 'vrt_two');
});

test('two renewals asked at once are one request', async () => {
  await rememberVeripassRefreshToken('vrt_one');

  let requests = 0;
  const send = async () => {
    requests += 1;

    return { success: true, result: { token: 'access-2', refresh_token: 'vrt_two' } };
  };
  const [first, second] = await Promise.all([renewWith({ send }), renewWith({ send })]);

  assert.equal(requests, 1);
  assert.deepEqual(first, second);
});

test('with nothing to renew no request is made', async () => {
  let requests = 0;
  const renewal = await renewWith({ send: async () => (requests += 1) });

  assert.equal(requests, 0);
  assert.equal(renewal.status, RENEWAL.none);
});

test('a refused renewal ends the session of this browser', async () => {
  holdVeripassAccessToken('access-1');
  await rememberVeripassRefreshToken('vrt_one');

  const renewal = await renewWith({ send: async () => ({ success: false, status: 401, transport: { status: 401 } }) });

  assert.equal(renewal.status, RENEWAL.refused);
  assert.equal(readVeripassAccessToken(), null);
  assert.equal(await readVeripassRefreshToken(), null);
});

test('an unreachable service keeps the session to try later', async () => {
  holdVeripassAccessToken('access-1');
  await rememberVeripassRefreshToken('vrt_one');

  const offline = await renewWith({ send: async () => ({ success: false, isNetworkError: true }) });
  const broken = await renewWith({
    send: async () => {
      throw new Error('boom');
    },
  });

  assert.equal(offline.status, RENEWAL.unreachable);
  assert.equal(broken.status, RENEWAL.unreachable);
  assert.equal(readVeripassAccessToken(), 'access-1');
  assert.equal(await readVeripassRefreshToken(), 'vrt_one');
});

test('when another tab renewed a moment ago, its refresh token is used', async () => {
  await rememberVeripassRefreshToken('vrt_one');

  const sent = [];
  const renewal = await renewWith({
    send: async (refreshToken) => {
      sent.push(refreshToken);

      if (refreshToken === 'vrt_one') {
        // The other tab stored its pair while this one was waiting.
        await storage.set('refresh-token', 'vrt_other_tab');

        return { success: false, status: 409 };
      }

      return { success: true, result: { token: 'access-3', refresh_token: 'vrt_three' } };
    },
  });

  assert.deepEqual(sent, ['vrt_one', 'vrt_other_tab']);
  assert.equal(renewal.status, RENEWAL.renewed);
  assert.equal(await readVeripassRefreshToken(), 'vrt_three');
});

test('what a protected host persists carries the person and never a token', () => {
  const persisted = withoutSessionSecrets({
    identity: 'usr-1',
    token: 'access-1',
    access_token: 'access-1',
    refresh_token: 'vrt_one',
    refresh_expires_in: 100,
    session_id: 'ses1',
    payload: { profile: { display_name: 'Laura' } },
  });

  assert.deepEqual(persisted, {
    identity: 'usr-1',
    session_id: 'ses1',
    payload: { profile: { display_name: 'Laura' } },
    has_session: true,
  });
  assert.equal(withoutSessionSecrets(persisted).has_session, true);
  assert.equal(withoutSessionSecrets({ identity: 'usr-2', ticket: 'vat_1' }).has_session, false);
  assert.equal(withoutSessionSecrets(null), null);
});

test('what a host without protection persists keeps the access token and never the refresh token', () => {
  const persisted = withoutRefreshSecrets({
    identity: 'usr-1',
    token: 'access-1',
    refresh_token: 'vrt_one',
    refresh_expires_in: 100,
    session_id: 'ses1',
  });

  assert.deepEqual(persisted, { identity: 'usr-1', token: 'access-1', session_id: 'ses1' });
  assert.equal(withoutRefreshSecrets(null), null);
});

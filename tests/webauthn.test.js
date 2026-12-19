import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  PASSKEY_ERRORS,
  base64UrlToBytes,
  bytesToBase64Url,
  createPasskey,
  credentialToJSON,
  getPasskey,
  isPasskeySupported,
  toCreationOptions,
  toRequestOptions,
} from '../src/utils/webauthn.js';

const bytes = (...values) => new Uint8Array(values);

test('base64url goes to bytes and back without padding or unsafe characters', () => {
  const source = bytes(251, 255, 254, 0, 1, 2, 3);
  const text = bytesToBase64Url(source);

  assert.equal(/[+/=]/.test(text), false);
  assert.deepEqual(base64UrlToBytes(text), source);
  assert.deepEqual(base64UrlToBytes(bytesToBase64Url(source.buffer)), source);
});

test('the options of the service become what the browser takes', () => {
  const challenge = bytesToBase64Url(bytes(1, 2, 3));
  const creation = toCreationOptions({
    challenge,
    rp: { id: 'veripass.example', name: 'Veripass' },
    user: { id: bytesToBase64Url(bytes(9, 9)), name: 'ana@acme.com', displayName: 'Ana' },
    excludeCredentials: [{ id: bytesToBase64Url(bytes(7)), type: 'public-key' }],
  });
  const request = toRequestOptions({ challenge, rpId: 'veripass.example' });

  assert.deepEqual(creation.challenge, bytes(1, 2, 3));
  assert.deepEqual(creation.user.id, bytes(9, 9));
  assert.deepEqual(creation.excludeCredentials[0].id, bytes(7));
  assert.equal(creation.rp.id, 'veripass.example');
  assert.deepEqual(request.allowCredentials, []);
});

test('what the browser answers becomes JSON for both ceremonies', () => {
  const registered = credentialToJSON({
    id: 'cred-1',
    rawId: bytes(1).buffer,
    type: 'public-key',
    authenticatorAttachment: 'platform',
    response: { clientDataJSON: bytes(2).buffer, attestationObject: bytes(3).buffer, getTransports: () => ['internal'] },
    getClientExtensionResults: () => ({ credProps: { rk: true } }),
  });
  const signed = credentialToJSON({
    id: 'cred-1',
    rawId: bytes(1).buffer,
    type: 'public-key',
    response: {
      clientDataJSON: bytes(2).buffer,
      authenticatorData: bytes(4).buffer,
      signature: bytes(5).buffer,
      userHandle: null,
    },
  });

  assert.deepEqual(registered.response, {
    clientDataJSON: bytesToBase64Url(bytes(2)),
    attestationObject: bytesToBase64Url(bytes(3)),
    transports: ['internal'],
  });
  assert.deepEqual(registered.clientExtensionResults, { credProps: { rk: true } });
  assert.equal(signed.response.signature, bytesToBase64Url(bytes(5)));
  assert.equal(signed.response.userHandle, undefined);
  assert.equal(JSON.parse(JSON.stringify(signed)).rawId, bytesToBase64Url(bytes(1)));
});

test('a browser without passkeys answers so instead of throwing', async () => {
  assert.equal(isPasskeySupported({}), false);
  assert.deepEqual(await getPasskey({ challenge: 'AQID' }, {}), {
    success: false,
    reason: PASSKEY_ERRORS.unsupported,
    response: null,
  });
});

test('a person who closes the prompt is not an error of the service', async () => {
  const scope = (failure) => ({
    PublicKeyCredential: class {},
    navigator: {
      credentials: {
        create: async () => {
          throw Object.assign(new Error('refused'), { name: failure });
        },
        get: async () => null,
      },
    },
  });
  const options = { challenge: 'AQID', user: { id: 'CQk' } };

  assert.equal((await createPasskey(options, scope('NotAllowedError'))).reason, PASSKEY_ERRORS.cancelled);
  assert.equal((await createPasskey(options, scope('InvalidStateError'))).reason, PASSKEY_ERRORS.alreadyRegistered);
  assert.equal((await createPasskey(options, scope('SecurityError'))).reason, PASSKEY_ERRORS.wrongSite);
  assert.equal((await getPasskey(options, scope('NotAllowedError'))).reason, PASSKEY_ERRORS.cancelled);
});

test('a passkey the device holds comes back as JSON', async () => {
  const scope = {
    PublicKeyCredential: class {},
    navigator: {
      credentials: {
        create: async () => null,
        get: async ({ publicKey }) => ({
          id: 'cred-1',
          rawId: bytes(1).buffer,
          type: 'public-key',
          response: {
            clientDataJSON: publicKey.challenge.buffer,
            authenticatorData: bytes(4).buffer,
            signature: bytes(5).buffer,
          },
        }),
      },
    },
  };
  const answer = await getPasskey({ challenge: 'AQID' }, scope);

  assert.equal(answer.success, true);
  assert.equal(answer.response.response.clientDataJSON, 'AQID');
});

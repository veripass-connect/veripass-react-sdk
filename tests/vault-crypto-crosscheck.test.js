/**
 * Cross-checks of the two libraries the vault depends on (neither is independently audited) against
 * the native implementations of Node and against published vectors. The native APIs exist only from
 * Node 24.7: on an older Node those tests are skipped, not failed. Run them with a recent Node too.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as nodeCrypto from 'node:crypto';
import { argon2id } from 'hash-wasm';
import { ml_kem768 } from '@noble/post-quantum/ml-kem.js';

import { ARGON2ID_PARAMS, PHRASE_DERIVATIONS, VAULT_ALGORITHMS } from '../src/utils/vault-crypto/algorithms.js';

const hasNativeArgon2 = typeof nodeCrypto.argon2Sync === 'function';
const hasNativeMlKem = typeof nodeCrypto.encapsulate === 'function' && typeof nodeCrypto.decapsulate === 'function';
const hexOf = (bytes) => Buffer.from(bytes).toString('hex');
const ML_KEM_768_PUBLIC_BYTES = 1184;

test('Argon2id of hash-wasm gives the reference vector of the Argon2 authors (argon2id, v=19, t=2, m=64 MiB, p=1)', async () => {
  const tag = await argon2id({
    password: 'password',
    salt: 'somesalt',
    iterations: 2,
    memorySize: 65536,
    parallelism: 1,
    hashLength: 32,
    outputType: 'hex',
  });

  assert.equal(tag, '09316115d5cf24ed5a15a31a3ba326e5cf32edc24702987c02b6566f61913cf7');
});

test(
  'Argon2id of Node gives the test vector of RFC 9106, section 5.3',
  { skip: !hasNativeArgon2 && 'Node has no native Argon2 (24.7+)' },
  () => {
    const tag = nodeCrypto.argon2Sync('argon2id', {
      message: Buffer.alloc(32, 0x01),
      nonce: Buffer.alloc(16, 0x02),
      secret: Buffer.alloc(8, 0x03),
      associatedData: Buffer.alloc(12, 0x04),
      passes: 3,
      memory: 32,
      parallelism: 4,
      tagLength: 32,
    });

    assert.equal(hexOf(tag), '0d640df58d78766c08c037a34a8b53c9d01ef0452d75b65eb52520e96b01e659');
  },
);

test(
  'Argon2id of hash-wasm equals the native Argon2id of Node on the same inputs',
  { skip: !hasNativeArgon2 && 'Node has no native Argon2 (24.7+)' },
  async () => {
    const cases = [
      {
        password: Buffer.alloc(32, 0x01),
        salt: Buffer.alloc(16, 0x02),
        secret: Buffer.alloc(8, 0x03),
        iterations: 3,
        memory: 32,
        parallelism: 4,
      },
      {
        password: Buffer.from('picaflor faro claridad telar'),
        salt: nodeCrypto.randomBytes(16),
        iterations: 1,
        memory: 8192,
        parallelism: 1,
      },
      {
        password: Buffer.from('Ñandú cóndor 2026'.normalize('NFC')),
        salt: nodeCrypto.randomBytes(16),
        iterations: 2,
        memory: 19456,
        parallelism: 2,
      },
    ];

    for (const entry of cases) {
      const fromLibrary = await argon2id({
        password: entry.password,
        salt: entry.salt,
        secret: entry.secret,
        iterations: entry.iterations,
        memorySize: entry.memory,
        parallelism: entry.parallelism,
        hashLength: 32,
        outputType: 'hex',
      });
      const fromNode = nodeCrypto.argon2Sync('argon2id', {
        message: entry.password,
        nonce: entry.salt,
        ...(entry.secret ? { secret: entry.secret } : {}),
        passes: entry.iterations,
        memory: entry.memory,
        parallelism: entry.parallelism,
        tagLength: 32,
      });

      assert.equal(fromLibrary, hexOf(fromNode));
    }
  },
);

test(
  'the phrase derivation of the vault is Argon2id with its stored parameters, byte for byte',
  { skip: !hasNativeArgon2 && 'Node has no native Argon2 (24.7+)' },
  async () => {
    const phrase = 'picaflor faro claridad telar';
    const salt = nodeCrypto.randomBytes(16);
    const derived = await PHRASE_DERIVATIONS[VAULT_ALGORITHMS.argon2id].derive({
      phrase,
      params: { alg: VAULT_ALGORITHMS.argon2id, salt, ...ARGON2ID_PARAMS },
    });
    const native = nodeCrypto.argon2Sync('argon2id', {
      message: Buffer.from(phrase),
      nonce: salt,
      passes: ARGON2ID_PARAMS.iterations,
      memory: ARGON2ID_PARAMS.memory,
      parallelism: ARGON2ID_PARAMS.parallelism,
      tagLength: 32,
    });

    assert.equal(hexOf(derived), hexOf(native));
  },
);

test('ML-KEM-768 of the library matches its own deterministic keys and round trip', () => {
  const seed = new Uint8Array(64).map((unused, index) => index);
  const first = ml_kem768.keygen(seed);
  const second = ml_kem768.keygen(seed);

  assert.equal(first.publicKey.length, ML_KEM_768_PUBLIC_BYTES);
  assert.equal(hexOf(first.publicKey), hexOf(second.publicKey));

  const { cipherText, sharedSecret } = ml_kem768.encapsulate(first.publicKey);

  assert.equal(cipherText.length, 1088);
  assert.equal(hexOf(ml_kem768.decapsulate(cipherText, first.secretKey)), hexOf(sharedSecret));

  const altered = cipherText.slice();

  altered[0] ^= 0x01;
  assert.notEqual(hexOf(ml_kem768.decapsulate(altered, first.secretKey)), hexOf(sharedSecret));
});

test(
  'ML-KEM-768 interoperates with the native ML-KEM of Node in both directions',
  { skip: !hasNativeMlKem && 'Node has no native ML-KEM (24.7+)' },
  () => {
    const native = nodeCrypto.generateKeyPairSync('ml-kem-768');
    const spki = native.publicKey.export({ format: 'der', type: 'spki' });
    const spkiPrefix = spki.subarray(0, spki.length - ML_KEM_768_PUBLIC_BYTES);

    const toNative = ml_kem768.encapsulate(new Uint8Array(spki.subarray(spkiPrefix.length)));
    const openedByNode = nodeCrypto.decapsulate(native.privateKey, Buffer.from(toNative.cipherText));

    assert.equal(hexOf(openedByNode), hexOf(toNative.sharedSecret));

    const library = ml_kem768.keygen();
    const libraryPublic = nodeCrypto.createPublicKey({
      key: Buffer.concat([spkiPrefix, Buffer.from(library.publicKey)]),
      format: 'der',
      type: 'spki',
    });
    const toLibrary = nodeCrypto.encapsulate(libraryPublic);
    const openedByLibrary = ml_kem768.decapsulate(new Uint8Array(toLibrary.ciphertext), library.secretKey);

    assert.equal(hexOf(openedByLibrary), hexOf(toLibrary.sharedKey));
  },
);

test(
  'a seed of ML-KEM-768 gives the same keys in the library and in Node',
  { skip: !hasNativeMlKem && 'Node has no native ML-KEM (24.7+)' },
  () => {
    const native = nodeCrypto.generateKeyPairSync('ml-kem-768');
    const jwk = native.privateKey.export({ format: 'jwk' });
    const library = ml_kem768.keygen(new Uint8Array(Buffer.from(jwk.priv, 'base64url')));

    assert.equal(hexOf(library.publicKey), Buffer.from(jwk.pub, 'base64url').toString('hex'));
  },
);

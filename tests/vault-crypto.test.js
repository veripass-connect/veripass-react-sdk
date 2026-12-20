import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  ARGON2ID_PARAMS,
  VAULT_ALGORITHMS,
  VAULT_CRYPTO_ERRORS,
  closeVaultIdentity,
  createVaultIdentity,
  detectVaultSupport,
  isVaultCryptoError,
  newRecoveryKey,
  newSymmetricKey,
  openItem,
  openVaultIdentity,
  openVaultIdentityWithPasskey,
  openVaultIdentityWithRecovery,
  openVaultKey,
  readValue,
  resealItem,
  rewrapVaultIdentity,
  rotateVaultKey,
  sealItem,
  sealVaultKey,
  wrapIdentityForPasskey,
  writeValue,
  randomBytes,
} from '../src/utils/vault-crypto/index.js';
import { PHRASE_DERIVATIONS, SEALERS } from '../src/utils/vault-crypto/algorithms.js';

const vaultIdOf = () => `vlt${Buffer.from(randomBytes(12)).toString('hex')}`;

const PHRASE = 'picaflor faro claridad telar';
const CONTENT = {
  kind: 'password',
  name: 'Banco Andino, empresas',
  username: 'laura.gomez@acme.co',
  password: 'K3v!n-sample-only',
};

const rejectsWith = (promise, code) =>
  assert.rejects(promise, (error) => {
    assert.ok(isVaultCryptoError(error, code), `expected ${code}, got ${error?.code || error?.message}`);
    return true;
  });

const tamper = (text) => {
  const value = JSON.parse(text);
  const bytes = readValue(text).data;

  bytes[bytes.length - 1] ^= 0x01;

  return writeValue({ alg: value.alg, kid: value.kid, data: bytes });
};

const member = async () => {
  const recoveryKey = newRecoveryKey();
  const { record, identity } = await createVaultIdentity({ phrase: `${PHRASE} ${recoveryKey.slice(0, 4)}`, recoveryKey });

  return { record, identity, recoveryKey };
};

test('this runtime has WebCrypto with X25519 and WebAssembly, and the closed list names the algorithms', async () => {
  assert.deepEqual(await detectVaultSupport(), { isSupported: true, missing: [] });
  assert.deepEqual(await detectVaultSupport({}), { isSupported: false, missing: ['webcrypto'] });
  assert.deepEqual(await detectVaultSupport({ crypto: globalThis.crypto }), { isSupported: false, missing: ['webassembly'] });
  assert.deepEqual(Object.keys(PHRASE_DERIVATIONS), [VAULT_ALGORITHMS.argon2id, VAULT_ALGORITHMS.pbkdf2Sha256]);
  assert.deepEqual(Object.keys(SEALERS), [VAULT_ALGORITHMS.x25519MlKem768]);
  assert.deepEqual(ARGON2ID_PARAMS, { memory: 65536, iterations: 3, parallelism: 1 });
  assert.equal(PHRASE_DERIVATIONS[VAULT_ALGORITHMS.pbkdf2Sha256].isReadOnly, true);
});

test('the keys of a person open with her phrase and with her recovery key, and not with a wrong one', async () => {
  const recoveryKey = newRecoveryKey();
  const { record, identity } = await createVaultIdentity({ phrase: PHRASE, recoveryKey });

  assert.deepEqual(Object.keys(record.kdf), ['algorithm', 'salt', 'memory', 'iterations', 'parallelism']);
  assert.equal(record.kdf.algorithm, VAULT_ALGORITHMS.argon2id);
  assert.deepEqual([record.kdf.memory, record.kdf.iterations, record.kdf.parallelism], [65536, 3, 1]);
  assert.equal(readValue(record.public_key).alg, VAULT_ALGORITHMS.x25519MlKem768);
  assert.equal(readValue(record.public_key).data.length, 32 + 1184);
  assert.equal(identity.privateBytes.length, 48 + 64);
  assert.ok(!record.private_key_wrapped.includes(PHRASE));

  const byPhrase = await openVaultIdentity({ phrase: PHRASE, record });
  const byKit = await openVaultIdentityWithRecovery({ recoveryKey: recoveryKey.toLowerCase().replace(/-/g, ' '), record });

  assert.deepEqual(byPhrase.privateBytes, identity.privateBytes);
  assert.deepEqual(byKit.privateBytes, identity.privateBytes);

  await rejectsWith(openVaultIdentity({ phrase: `${PHRASE}.`, record }), VAULT_CRYPTO_ERRORS.wrongPhrase);
  await rejectsWith(
    openVaultIdentityWithRecovery({ recoveryKey: newRecoveryKey(), record }),
    VAULT_CRYPTO_ERRORS.wrongRecoveryKey,
  );
  await rejectsWith(openVaultIdentityWithRecovery({ recoveryKey: 'not a key', record }), VAULT_CRYPTO_ERRORS.wrongRecoveryKey);

  closeVaultIdentity(byPhrase);
  assert.ok(byPhrase.privateBytes.every((value) => value === 0));
});

test('a new phrase and a new kit rewrap the same private key; the old ones stop opening it', async () => {
  const { record, identity, recoveryKey } = await member();
  const nextKit = newRecoveryKey();
  const changes = await rewrapVaultIdentity({ identity, phrase: 'otra frase muy larga de prueba', recoveryKey: nextKit });
  const updated = { ...record, ...changes };

  assert.notEqual(changes.kdf.salt, record.kdf.salt);
  assert.deepEqual(
    (await openVaultIdentity({ phrase: 'otra frase muy larga de prueba', record: updated })).privateBytes,
    identity.privateBytes,
  );
  assert.deepEqual(
    (await openVaultIdentityWithRecovery({ recoveryKey: nextKit, record: updated })).privateBytes,
    identity.privateBytes,
  );
  await rejectsWith(openVaultIdentityWithRecovery({ recoveryKey, record: updated }), VAULT_CRYPTO_ERRORS.wrongRecoveryKey);
});

test('a passkey copy opens with the PRF secret of that credential only', async () => {
  const { record, identity } = await member();
  const secret = randomBytes(32);
  const wrapped = await wrapIdentityForPasskey({ identity, secret, credentialId: 'cred-1' });

  assert.deepEqual(
    (await openVaultIdentityWithPasskey({ secret, wrapped, credentialId: 'cred-1', record })).privateBytes,
    identity.privateBytes,
  );
  await rejectsWith(
    openVaultIdentityWithPasskey({ secret: randomBytes(32), wrapped, credentialId: 'cred-1', record }),
    VAULT_CRYPTO_ERRORS.wrongPasskey,
  );
  await rejectsWith(
    openVaultIdentityWithPasskey({ secret, wrapped, credentialId: 'cred-2', record }),
    VAULT_CRYPTO_ERRORS.wrongPasskey,
  );
});

test('an item round-trips, and a changed ciphertext or item key, or another vault, does not open', async () => {
  const vaultId = vaultIdOf();
  const vaultKey = newSymmetricKey();
  const item = await sealItem({ vaultKey, keyVersion: 1, vaultId, content: CONTENT });

  assert.equal(item.key_version, 1);
  assert.ok(!item.ciphertext.includes('Banco'));
  assert.deepEqual(await openItem({ vaultKey, vaultId, item }), CONTENT);

  await rejectsWith(
    openItem({ vaultKey, vaultId, item: { ...item, ciphertext: tamper(item.ciphertext) } }),
    VAULT_CRYPTO_ERRORS.tampered,
  );
  await rejectsWith(
    openItem({ vaultKey, vaultId, item: { ...item, item_key_wrapped: tamper(item.item_key_wrapped) } }),
    VAULT_CRYPTO_ERRORS.tampered,
  );

  const other = await sealItem({ vaultKey, keyVersion: 1, vaultId, content: { ...CONTENT, name: 'Otro' } });

  await rejectsWith(
    openItem({ vaultKey, vaultId, item: { ...item, ciphertext: other.ciphertext } }),
    VAULT_CRYPTO_ERRORS.tampered,
  );
  await rejectsWith(openItem({ vaultKey, vaultId: vaultIdOf(), item }), VAULT_CRYPTO_ERRORS.tampered);
  await rejectsWith(openItem({ vaultKey: newSymmetricKey(), vaultId, item }), VAULT_CRYPTO_ERRORS.tampered);

  const header = JSON.parse(item.ciphertext);
  const relabelled = JSON.stringify({ ...header, kid: 'other' });

  await rejectsWith(openItem({ vaultKey, vaultId, item: { ...item, ciphertext: relabelled } }), VAULT_CRYPTO_ERRORS.tampered);

  const edited = await resealItem({ vaultKey, vaultId, item, content: { ...CONTENT, password: 'changed' } });

  assert.equal((await openItem({ vaultKey, vaultId, item: { ...item, ...edited } })).password, 'changed');
});

test('an envelope opens only for the member it was sealed for, at its key version', async () => {
  const laura = await member();
  const diego = await member();
  const vaultId = vaultIdOf();
  const vaultKey = newSymmetricKey();
  const envelope = await sealVaultKey({ vaultKey, publicKey: diego.record.public_key, keyVersion: 1 });

  assert.equal(readValue(envelope).kid, '1');
  assert.deepEqual(await openVaultKey({ envelope, identity: diego.identity }), vaultKey);

  await rejectsWith(openVaultKey({ envelope, identity: laura.identity }), VAULT_CRYPTO_ERRORS.tampered);
  await rejectsWith(
    openVaultKey({ envelope: JSON.stringify({ ...JSON.parse(envelope), kid: '2' }), identity: diego.identity }),
    VAULT_CRYPTO_ERRORS.tampered,
  );
  await rejectsWith(openVaultKey({ envelope: tamper(envelope), identity: diego.identity }), VAULT_CRYPTO_ERRORS.tampered);
});

test('rotation rewraps every item key, keeps every ciphertext and leaves out the removed member', async () => {
  const laura = await member();
  const diego = await member();
  const camila = await member();
  const vaultId = vaultIdOf();
  const fromKey = newSymmetricKey();
  const sealed = await Promise.all(
    ['Banco Andino', 'Pasarela Pagos Ya', 'Portal de la DIAN'].map((name) =>
      sealItem({ vaultKey: fromKey, keyVersion: 3, vaultId, content: { ...CONTENT, name } }),
    ),
  );
  const items = sealed.map((item, index) => ({ ...item, id: `vit${index}`, revision: index + 2 }));
  const progress = [];
  const rotation = await rotateVaultKey({
    vaultId,
    fromKey,
    fromVersion: 3,
    items,
    members: [laura, camila].map((person, index) => ({
      user_id: ['laura', 'camila'][index],
      public_key: person.record.public_key,
    })),
    removedUserIds: ['diego'],
    onProgress: (done, total) => progress.push(`${done}/${total}`),
  });

  assert.deepEqual(progress, ['1/3', '2/3', '3/3']);
  assert.equal(rotation.keyVersion, 4);
  assert.equal(rotation.payload.from_key_version, 3);
  assert.equal(rotation.payload.to_key_version, 4);
  assert.deepEqual(
    rotation.payload.envelopes.map((entry) => entry.user_id),
    ['laura', 'camila'],
  );
  assert.deepEqual(rotation.payload.removed_user_ids, ['diego']);
  assert.deepEqual(Object.keys(rotation.payload.items[0]), ['id', 'revision', 'item_key_wrapped']);
  assert.deepEqual(
    rotation.payload.items.map((entry) => entry.revision),
    [2, 3, 4],
  );
  assert.deepEqual(Object.keys(rotation.payload.envelopes[0]), ['user_id', 'envelope']);

  const rotated = items.map((item, index) => ({
    ...item,
    item_key_wrapped: rotation.payload.items[index].item_key_wrapped,
    key_version: 4,
  }));

  rotated.forEach((item, index) => {
    assert.equal(item.ciphertext, items[index].ciphertext);
    assert.notEqual(item.item_key_wrapped, items[index].item_key_wrapped);
    assert.equal(readValue(item.item_key_wrapped).kid, '4');
  });

  const lauraKey = await openVaultKey({ envelope: rotation.payload.envelopes[0].envelope, identity: laura.identity });

  assert.deepEqual(lauraKey, rotation.vaultKey);
  assert.equal((await openItem({ vaultKey: lauraKey, vaultId, item: rotated[2] })).name, 'Portal de la DIAN');
  await rejectsWith(openItem({ vaultKey: fromKey, vaultId, item: rotated[0] }), VAULT_CRYPTO_ERRORS.tampered);

  for (const entry of rotation.payload.envelopes) {
    await rejectsWith(openVaultKey({ envelope: entry.envelope, identity: diego.identity }), VAULT_CRYPTO_ERRORS.tampered);
  }
});

test('values carry the closed header and refuse unknown versions or algorithms', () => {
  const text = writeValue({ alg: VAULT_ALGORITHMS.aes256Gcm, kid: 2, data: new Uint8Array([1, 2, 3]) });

  assert.deepEqual(Object.keys(JSON.parse(text)), ['v', 'alg', 'kid', 'data']);
  assert.equal(readValue(text).kid, '2');
  assert.throws(
    () => readValue(JSON.stringify({ ...JSON.parse(text), v: 9 })),
    (error) => error.code === VAULT_CRYPTO_ERRORS.unsupportedAlgorithm,
  );
  assert.throws(
    () => readValue(JSON.stringify({ ...JSON.parse(text), alg: 'ML-KEM-1024' })),
    (error) => error.code === VAULT_CRYPTO_ERRORS.unsupportedAlgorithm,
  );
  assert.throws(
    () => readValue('{not json'),
    (error) => error.code === VAULT_CRYPTO_ERRORS.malformed,
  );
  assert.throws(
    () => readValue(JSON.stringify({ v: 1, alg: 'A256GCM', kid: '1', data: 'a b' })),
    (error) => error.code === VAULT_CRYPTO_ERRORS.malformed,
  );
});

test('an encrypted export opens only with the phrase it was made with', async () => {
  const { encryptExport, decryptExport } = await import('../src/utils/vault-crypto/index.js');
  const text = await encryptExport({ phrase: PHRASE, entries: [{ id: 'a', content: CONTENT }] });

  assert.ok(!text.includes('Banco'));
  assert.deepEqual(await decryptExport({ phrase: PHRASE, text }), [CONTENT]);
  await rejectsWith(decryptExport({ phrase: 'otra', text }), VAULT_CRYPTO_ERRORS.wrongPhrase);
});

test('a stored derivation out of bounds is refused before it runs, and PBKDF2 never writes', async () => {
  const { newPhraseDerivation } = await import('../src/utils/vault-crypto/index.js');
  const recoveryKey = newRecoveryKey();
  const { record } = await createVaultIdentity({ phrase: PHRASE, recoveryKey });

  await rejectsWith(
    openVaultIdentity({ phrase: PHRASE, record: { ...record, kdf: { ...record.kdf, memory: 4194304 } } }),
    VAULT_CRYPTO_ERRORS.malformed,
  );
  await rejectsWith(
    openVaultIdentity({ phrase: PHRASE, record: { ...record, kdf: { ...record.kdf, iterations: 0 } } }),
    VAULT_CRYPTO_ERRORS.malformed,
  );
  assert.throws(
    () => newPhraseDerivation(VAULT_ALGORITHMS.pbkdf2Sha256),
    (error) => error.code === VAULT_CRYPTO_ERRORS.unsupportedAlgorithm,
  );
});

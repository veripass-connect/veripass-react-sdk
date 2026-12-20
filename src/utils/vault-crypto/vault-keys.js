/**
 * The keys of the vault, created and used on the device (contract: `docs/vault.md`, "Keys").
 *
 *   phrase ──slow derivation──▶ HKDF ──▶ wraps the private key of the person
 *   recovery key ─────────────▶ HKDF ──▶ wraps a second copy of it
 *   passkey (PRF) ────────────▶ HKDF ──▶ wraps a third copy, per passkey
 *   key pair of the person: the public key opens envelopes sealed for her
 *   key of a vault (256 bits): one envelope per member, sealed for their public key
 *   key of an item (256 bits): encrypts the item; wrapped with a key derived from the vault key
 *
 * Changing the key of a vault rewraps the key of each item and leaves the ciphertext untouched.
 * Nothing here logs, and no function answers a secret as text.
 */
import {
  DEFAULT_ALGORITHMS,
  KEY_LENGTH,
  VAULT_FORMAT_VERSION,
  cipherOf,
  deriveAesKey,
  phraseDerivationOf,
  phraseWriterOf,
  sealerOf,
} from './algorithms.js';
import { VaultCryptoError, VAULT_CRYPTO_ERRORS } from './vault-crypto-error.js';
import { base64UrlToBytes, bytesOfText, bytesToBase64Url, randomBytes, subtleOf, textOfBytes, wipe } from './encoding.js';
import { VAULT_PURPOSES, additionalDataOf, readValue, writeValue } from './vault-format.js';
import { normalizeRecoveryKey } from './recovery.js';

const INFO = Object.freeze({
  phrase: 'veripass-vault/v1/private-key/phrase',
  recovery: 'veripass-vault/v1/private-key/recovery',
  passkey: 'veripass-vault/v1/private-key/passkey',
  envelope: 'veripass-vault/v1/envelope',
  itemKey: 'veripass-vault/v1/item-key',
});

/** What wrapped a copy of the private key: the `kid` of `private_key_wrapped` and its siblings. */
export const PRIVATE_KEY_WRAPS = Object.freeze({ phrase: 'phrase', recovery: 'recovery', passkey: 'passkey' });

const ITEM_KID = 'item';

/** A new key of a vault or of an item: 32 bytes of the generator of the platform. */
export const newSymmetricKey = () => randomBytes(KEY_LENGTH);

/**
 * The parameters of a new derivation of the phrase, as the server stores them in `kdf` (in clear): a
 * flat object with `algorithm`, the salt in base64url and the cost (`memory` in KiB, `iterations`,
 * `parallelism` for Argon2id).
 */
export function newPhraseDerivation(alg = DEFAULT_ALGORITHMS.phrase) {
  const { alg: algorithm, salt, ...cost } = phraseWriterOf(alg).paramsOf();

  return { algorithm, salt: bytesToBase64Url(salt), ...cost };
}

const readDerivation = (kdf) => {
  if (!kdf || typeof kdf !== 'object' || !kdf.algorithm || !kdf.salt) {
    throw new VaultCryptoError(VAULT_CRYPTO_ERRORS.malformed);
  }

  const { algorithm, salt, ...cost } = kdf;

  return { ...cost, alg: algorithm, salt: base64UrlToBytes(salt) };
};

async function phraseKeyOf({ phrase, kdf }) {
  const params = readDerivation(kdf);
  const secret = await phraseDerivationOf(params.alg).derive({ phrase, params });

  try {
    return await deriveAesKey({ secret, info: INFO.phrase });
  } finally {
    wipe(secret);
  }
}

async function recoveryKeyOf(recoveryKey) {
  const normalized = normalizeRecoveryKey(recoveryKey);

  if (!normalized) {
    throw new VaultCryptoError(VAULT_CRYPTO_ERRORS.wrongRecoveryKey);
  }

  const secret = bytesOfText(normalized);

  try {
    return await deriveAesKey({ secret, info: INFO.recovery });
  } finally {
    wipe(secret);
  }
}

const passkeyKeyOf = (secret) => deriveAesKey({ secret, info: INFO.passkey });

async function wrapBytes({ key, kid, plaintext, purpose, context = [] }) {
  const alg = DEFAULT_ALGORITHMS.cipher;
  const aad = additionalDataOf({ purpose, context, alg, kid });

  return writeValue({ alg, kid, data: await cipherOf(alg).encrypt({ key, plaintext, aad }) });
}

async function unwrapBytes({ key, text, purpose, context = [], failure }) {
  const value = readValue(text);
  const aad = additionalDataOf({ purpose, context, alg: value.alg, kid: value.kid });

  return cipherOf(value.alg).decrypt({ key, data: value.data, aad, failure });
}

async function identityOf({ alg, publicKey, privateBytes }) {
  return { alg, publicKey, privateBytes, privateKey: await sealerOf(alg).importPrivateKey(privateBytes) };
}

/**
 * The keys of a person who creates her vault. `record` is what `POST /vault/keys` takes; `identity`
 * stays in memory while the vault is open and is closed with `closeVaultIdentity`.
 */
export async function createVaultIdentity({ phrase, recoveryKey }) {
  const alg = DEFAULT_ALGORITHMS.sealer;
  const pair = await sealerOf(alg).generateKeyPair();
  const kdf = newPhraseDerivation();
  const phraseKey = await phraseKeyOf({ phrase, kdf });
  const recoveryKeyWrap = await recoveryKeyOf(recoveryKey);
  const record = {
    public_key: writeValue({ alg, kid: '1', data: pair.publicKey }),
    private_key_wrapped: await wrapBytes({
      key: phraseKey,
      kid: PRIVATE_KEY_WRAPS.phrase,
      plaintext: pair.privateKey,
      purpose: VAULT_PURPOSES.privateKey,
    }),
    private_key_recovery_wrapped: await wrapBytes({
      key: recoveryKeyWrap,
      kid: PRIVATE_KEY_WRAPS.recovery,
      plaintext: pair.privateKey,
      purpose: VAULT_PURPOSES.privateKey,
    }),
    kdf,
    format_version: VAULT_FORMAT_VERSION,
  };

  return { record, identity: await identityOf({ alg, publicKey: pair.publicKey, privateBytes: pair.privateKey }) };
}

const publicKeyOf = (record) => {
  const value = readValue(record?.public_key);

  return { alg: value.alg, publicKey: value.data };
};

/** Opens the private key with the phrase. A wrong phrase throws `wrong_phrase`; the server never learns it. */
export async function openVaultIdentity({ phrase, record }) {
  const { alg, publicKey } = publicKeyOf(record);
  const key = await phraseKeyOf({ phrase, kdf: record.kdf });
  const privateBytes = await unwrapBytes({
    key,
    text: record.private_key_wrapped,
    purpose: VAULT_PURPOSES.privateKey,
    failure: VAULT_CRYPTO_ERRORS.wrongPhrase,
  });

  return identityOf({ alg, publicKey, privateBytes });
}

/** Opens the private key with the recovery key of the kit. A key that does not match throws `wrong_recovery_key`. */
export async function openVaultIdentityWithRecovery({ recoveryKey, record }) {
  const { alg, publicKey } = publicKeyOf(record);
  const key = await recoveryKeyOf(recoveryKey);
  const privateBytes = await unwrapBytes({
    key,
    text: record.private_key_recovery_wrapped,
    purpose: VAULT_PURPOSES.privateKey,
    failure: VAULT_CRYPTO_ERRORS.wrongRecoveryKey,
  });

  return identityOf({ alg, publicKey, privateBytes });
}

/** Opens the private key with the secret a passkey answered (PRF) for the copy wrapped for it. */
export async function openVaultIdentityWithPasskey({ secret, wrapped, credentialId, record }) {
  const { alg, publicKey } = publicKeyOf(record);
  const key = await passkeyKeyOf(secret);
  const privateBytes = await unwrapBytes({
    key,
    text: wrapped,
    purpose: VAULT_PURPOSES.privateKey,
    context: [credentialId],
    failure: VAULT_CRYPTO_ERRORS.wrongPasskey,
  });

  return identityOf({ alg, publicKey, privateBytes });
}

/** A copy of the private key for a passkey: what `passkey_unlocks[].private_key_wrapped` stores. */
export function wrapIdentityForPasskey({ identity, secret, credentialId }) {
  return passkeyKeyOf(secret).then((key) =>
    wrapBytes({
      key,
      kid: PRIVATE_KEY_WRAPS.passkey,
      plaintext: identity.privateBytes,
      purpose: VAULT_PURPOSES.privateKey,
      context: [credentialId],
    }),
  );
}

/**
 * A new phrase, a new recovery key or both, for an open identity: what `PATCH /vault/keys` takes.
 * The key pair does not change, so no envelope does either.
 */
export async function rewrapVaultIdentity({ identity, phrase = null, recoveryKey = null }) {
  const changes = {};

  if (phrase) {
    const kdf = newPhraseDerivation();

    changes.kdf = kdf;
    changes.private_key_wrapped = await wrapBytes({
      key: await phraseKeyOf({ phrase, kdf }),
      kid: PRIVATE_KEY_WRAPS.phrase,
      plaintext: identity.privateBytes,
      purpose: VAULT_PURPOSES.privateKey,
    });
  }

  if (recoveryKey) {
    changes.private_key_recovery_wrapped = await wrapBytes({
      key: await recoveryKeyOf(recoveryKey),
      kid: PRIVATE_KEY_WRAPS.recovery,
      plaintext: identity.privateBytes,
      purpose: VAULT_PURPOSES.privateKey,
    });
  }

  return changes;
}

/** Forgets an open identity: the bytes of the private key are overwritten. */
export function closeVaultIdentity(identity) {
  if (!identity) {
    return;
  }

  wipe(identity.privateBytes);
  sealerOf(identity.alg).closePrivateKey?.(identity.privateKey);
}

/**
 * The key of a vault sealed for one member: the `envelope` of `vault_envelopes`. It is bound to the
 * public key of the member (through the derivation) and to its key version. It does not name the
 * vault, whose identifier the server makes after the first envelope exists; the items do, so the
 * envelope of one vault never opens the items of another.
 */
export async function sealVaultKey({ vaultKey, publicKey, keyVersion }) {
  const recipient = readValue(publicKey);
  const kid = String(keyVersion);
  const aad = additionalDataOf({ purpose: VAULT_PURPOSES.envelope, context: [], alg: recipient.alg, kid });
  const data = await sealerOf(recipient.alg).seal({ publicKey: recipient.data, plaintext: vaultKey, aad, info: INFO.envelope });

  return writeValue({ alg: recipient.alg, kid, data });
}

/** Opens the envelope of the person. An envelope of another member or a changed version throws `tampered`. */
export async function openVaultKey({ envelope, identity }) {
  const value = readValue(envelope);

  if (value.alg !== identity.alg) {
    throw new VaultCryptoError(VAULT_CRYPTO_ERRORS.notMember);
  }

  const aad = additionalDataOf({ purpose: VAULT_PURPOSES.envelope, context: [], alg: value.alg, kid: value.kid });
  const vaultKey = await sealerOf(value.alg).open({
    privateKey: identity.privateKey,
    publicKey: identity.publicKey,
    data: value.data,
    aad,
    info: INFO.envelope,
  });

  if (vaultKey.length !== KEY_LENGTH) {
    throw new VaultCryptoError(VAULT_CRYPTO_ERRORS.malformed);
  }

  return vaultKey;
}

const itemWrapKeyOf = (vaultKey) => deriveAesKey({ secret: vaultKey, info: INFO.itemKey });

const contentKeyOf = (itemKey) => subtleOf().importKey('raw', itemKey, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);

async function wrapItemKey({ vaultKey, keyVersion, vaultId, itemKey }) {
  return wrapBytes({
    key: await itemWrapKeyOf(vaultKey),
    kid: String(keyVersion),
    plaintext: itemKey,
    purpose: VAULT_PURPOSES.itemKey,
    context: [vaultId],
  });
}

async function unwrapItemKey({ vaultKey, vaultId, itemKeyWrapped }) {
  return unwrapBytes({
    key: await itemWrapKeyOf(vaultKey),
    text: itemKeyWrapped,
    purpose: VAULT_PURPOSES.itemKey,
    context: [vaultId],
    failure: VAULT_CRYPTO_ERRORS.tampered,
  });
}

async function encryptContent({ itemKey, vaultId, content }) {
  const plaintext = bytesOfText(JSON.stringify(content));

  try {
    return await wrapBytes({
      key: await contentKeyOf(itemKey),
      kid: ITEM_KID,
      plaintext,
      purpose: VAULT_PURPOSES.item,
      context: [vaultId],
    });
  } finally {
    wipe(plaintext);
  }
}

/**
 * A new item: its own key, its content encrypted with it, and the key wrapped with the vault key.
 * Both are bound to the vault; the content is bound to its own key, so a ciphertext moved to another
 * item does not open. The kind of the item (password, note, code) travels inside the ciphertext.
 */
export async function sealItem({ vaultKey, keyVersion, vaultId, content }) {
  const itemKey = newSymmetricKey();

  try {
    return {
      item_key_wrapped: await wrapItemKey({ vaultKey, keyVersion, vaultId, itemKey }),
      ciphertext: await encryptContent({ itemKey, vaultId, content }),
      key_version: Number(keyVersion),
    };
  } finally {
    wipe(itemKey);
  }
}

/** The content of a stored item. A changed ciphertext or key, or an item of another vault, throws `tampered`. */
export async function openItem({ vaultKey, vaultId, item }) {
  const itemKey = await unwrapItemKey({ vaultKey, vaultId, itemKeyWrapped: item.item_key_wrapped });

  try {
    const value = readValue(item.ciphertext);
    const aad = additionalDataOf({ purpose: VAULT_PURPOSES.item, context: [vaultId], alg: value.alg, kid: value.kid });
    const plaintext = await cipherOf(value.alg).decrypt({ key: await contentKeyOf(itemKey), data: value.data, aad });

    try {
      return JSON.parse(textOfBytes(plaintext));
    } finally {
      wipe(plaintext);
    }
  } finally {
    wipe(itemKey);
  }
}

/** New content for a stored item, with the same item key: only `ciphertext` changes. */
export async function resealItem({ vaultKey, vaultId, item, content }) {
  const itemKey = await unwrapItemKey({ vaultKey, vaultId, itemKeyWrapped: item.item_key_wrapped });

  try {
    return { ciphertext: await encryptContent({ itemKey, vaultId, content }) };
  } finally {
    wipe(itemKey);
  }
}

/** The key of one item, unwrapped with the old vault key and wrapped with the new one. */
export async function rewrapItemKey({ fromKey, toKey, toVersion, vaultId, item }) {
  const itemKey = await unwrapItemKey({ vaultKey: fromKey, vaultId, itemKeyWrapped: item.item_key_wrapped });

  try {
    return await wrapItemKey({ vaultKey: toKey, keyVersion: toVersion, vaultId, itemKey });
  } finally {
    wipe(itemKey);
  }
}

/**
 * A change of the key of a vault, made on the device of a member: a new key, every item key rewrapped
 * with it (the ciphertexts are not touched) and an envelope for each member who stays. Answers the
 * body of `POST /vault/vaults/:id/rotation` and the new key, for the device to keep using.
 *
 * @param {Array<{ id, revision, item_key_wrapped }>} items Every item of the vault, as read.
 * @param {Array<{ user_id, public_key }>} members The members who keep their access.
 * @param {string[]} [removedUserIds] Who goes; every member is in `members` or here.
 * @param {function(number, number): void} [onProgress] Called with `(done, total)` after each item.
 */
export async function rotateVaultKey({ vaultId, fromKey, fromVersion, items, members, removedUserIds = [], onProgress = null }) {
  const toVersion = Number(fromVersion) + 1;
  const toKey = newSymmetricKey();
  const rewrapped = [];

  for (const item of items) {
    rewrapped.push({
      id: item.id,
      revision: item.revision,
      item_key_wrapped: await rewrapItemKey({ fromKey, toKey, toVersion, vaultId, item }),
    });
    onProgress?.(rewrapped.length, items.length);
  }

  const envelopes = await Promise.all(
    members.map(async (member) => ({
      user_id: member.user_id,
      envelope: await sealVaultKey({ vaultKey: toKey, publicKey: member.public_key, keyVersion: toVersion }),
    })),
  );

  return {
    vaultKey: toKey,
    keyVersion: toVersion,
    payload: {
      from_key_version: Number(fromVersion),
      to_key_version: toVersion,
      envelopes,
      removed_user_ids: removedUserIds,
      items: rewrapped,
    },
  };
}

/**
 * Whether this browser has what the vault needs: WebCrypto with X25519, and WebAssembly for Argon2id.
 * Answers `{ isSupported, missing }`.
 */
export async function detectVaultSupport(scope = globalThis) {
  const subtle = subtleOf(scope);

  if (!subtle) {
    return { isSupported: false, missing: ['webcrypto'] };
  }

  try {
    await subtle.generateKey({ name: 'X25519' }, false, ['deriveBits']);
  } catch (error) {
    return { isSupported: false, missing: ['x25519'] };
  }

  if (typeof scope?.WebAssembly?.instantiate !== 'function') {
    return { isSupported: false, missing: ['webassembly'] };
  }

  return { isSupported: true, missing: [] };
}

const EXPORT_FORMAT = 'veripass-vault-export';
const EXPORT_INFO = 'veripass-vault/v1/export';

/**
 * An export of the opened items encrypted with the phrase, with a salt of its own: a JSON text that
 * only the phrase opens, outside Veripass.
 */
export async function encryptExport({ phrase, entries }) {
  const kdf = newPhraseDerivation();
  const params = readDerivation(kdf);
  const secret = await phraseDerivationOf(params.alg).derive({ phrase, params });
  const key = await deriveAesKey({ secret, info: EXPORT_INFO });
  const plaintext = bytesOfText(JSON.stringify(entries.map((entry) => entry.content)));

  wipe(secret);

  try {
    const alg = DEFAULT_ALGORITHMS.cipher;
    const aad = additionalDataOf({ purpose: EXPORT_FORMAT, alg, kid: 'phrase' });

    return JSON.stringify({
      format: EXPORT_FORMAT,
      v: VAULT_FORMAT_VERSION,
      kdf,
      data: writeValue({ alg, kid: 'phrase', data: await cipherOf(alg).encrypt({ key, plaintext, aad }) }),
    });
  } finally {
    wipe(plaintext);
  }
}

/** The items of an encrypted export. A wrong phrase throws `wrong_phrase`. */
export async function decryptExport({ phrase, text }) {
  const file = JSON.parse(text);

  if (file?.format !== EXPORT_FORMAT) {
    throw new VaultCryptoError(VAULT_CRYPTO_ERRORS.malformed);
  }

  const params = readDerivation(file.kdf);
  const secret = await phraseDerivationOf(params.alg).derive({ phrase, params });
  const key = await deriveAesKey({ secret, info: EXPORT_INFO });

  wipe(secret);

  const value = readValue(file.data);
  const aad = additionalDataOf({ purpose: EXPORT_FORMAT, alg: value.alg, kid: value.kid });

  return JSON.parse(
    textOfBytes(await cipherOf(value.alg).decrypt({ key, data: value.data, aad, failure: VAULT_CRYPTO_ERRORS.wrongPhrase })),
  );
}

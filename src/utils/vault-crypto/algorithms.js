/**
 * The closed list of algorithms of the vault and the one place that implements each of them. A caller
 * never names a library: it asks for "the cipher", "the sealer of envelopes" or "the derivation of the
 * phrase" by the identifier written in the value.
 *
 * Writers (what new values use):
 *   - `A256GCM` and `HKDF-SHA256`: native WebCrypto.
 *   - `ARGON2ID` for the phrase: `hash-wasm` (WebAssembly), 64 MiB, 3 passes, 1 lane.
 *   - `X25519-MLKEM768` for envelopes: X25519 of WebCrypto plus ML-KEM-768 of `@noble/post-quantum`,
 *     both shared secrets combined with HKDF-SHA-256 under a fixed label.
 * Read only: `PBKDF2-SHA256` (600 000 iterations), kept so a value written with it still opens; it
 * never writes.
 *
 * Adding an algorithm is adding an entry here (and to `VAULT_ALGORITHMS`); values already written keep
 * being read by the entry that wrote them.
 */
import { VaultCryptoError, VAULT_CRYPTO_ERRORS } from './vault-crypto-error.js';
import { argon2id } from 'hash-wasm';
import { ml_kem768 } from '@noble/post-quantum/ml-kem.js';

import { bytesOfText, concatBytes, isAllZero, randomBytes, subtleOf, wipe } from './encoding.js';

export const VAULT_FORMAT_VERSION = 1;

export const VAULT_ALGORITHMS = Object.freeze({
  aes256Gcm: 'A256GCM',
  hkdfSha256: 'HKDF-SHA256',
  x25519MlKem768: 'X25519-MLKEM768',
  argon2id: 'ARGON2ID',
  pbkdf2Sha256: 'PBKDF2-SHA256',
});

export const DEFAULT_ALGORITHMS = Object.freeze({
  cipher: VAULT_ALGORITHMS.aes256Gcm,
  sealer: VAULT_ALGORITHMS.x25519MlKem768,
  phrase: VAULT_ALGORITHMS.argon2id,
  derivation: VAULT_ALGORITHMS.hkdfSha256,
});

/**
 * Cost of Argon2id (RFC 9106, version 0x13). 64 MiB and 3 passes take about one second on a mid-range
 * phone in WebAssembly and about 0.15 s on a laptop; RFC 9106 recommends 64 MiB with 3 passes as its
 * second option when 2 GiB is too much memory, and OWASP lists 19 MiB with 2 passes as its floor.
 */
export const ARGON2ID_PARAMS = Object.freeze({ memory: 65536, iterations: 3, parallelism: 1 });

/** Bounds of the parameters a stored `kdf` may ask for, so a value from the server cannot freeze the page. */
const ARGON2ID_BOUNDS = Object.freeze({ memory: [8192, 1048576], iterations: [1, 16], parallelism: [1, 8] });

/** Cost of the read-only PBKDF2-SHA-256 entry (the OWASP figure of 2023). */
export const PBKDF2_ITERATIONS = 600000;

const KEY_BYTES = 32;
const IV_BYTES = 12;
const SALT_BYTES = 16;
const X25519_PUBLIC_BYTES = 32;
const X25519_PKCS8_BYTES = 48;
const ML_KEM_SEED_BYTES = 64;
const ML_KEM_PUBLIC_BYTES = ml_kem768.lengths.publicKey;
const ML_KEM_CIPHERTEXT_BYTES = ml_kem768.lengths.cipherText;
const HYBRID_LABEL = 'veripass-vault/v1/X25519-MLKEM768';

export const isKnownAlgorithm = (alg) => Object.values(VAULT_ALGORITHMS).includes(alg);

const subtle = () => {
  const found = subtleOf();

  if (!found) {
    throw new VaultCryptoError(VAULT_CRYPTO_ERRORS.unsupported, 'WebCrypto is not available in this context');
  }

  return found;
};

const entryOf = (table, alg) => {
  const entry = table[alg];

  if (!entry) {
    throw new VaultCryptoError(VAULT_CRYPTO_ERRORS.unsupportedAlgorithm, `Unknown algorithm ${alg}`);
  }

  return entry;
};

/** HKDF-SHA-256 from secret bytes to an AES-256-GCM key, one per purpose (`info`). */
export async function deriveAesKey({ secret, salt = new Uint8Array(0), info, usages = ['encrypt', 'decrypt'] }) {
  const base = await subtle().importKey('raw', secret, 'HKDF', false, ['deriveKey']);

  return subtle().deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt, info: bytesOfText(info) },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    usages,
  );
}

/** Ciphers of content and of keys. `key` is an AES `CryptoKey`; `data` is `iv || ciphertext || tag`. */
export const CIPHERS = Object.freeze({
  [VAULT_ALGORITHMS.aes256Gcm]: {
    async encrypt({ key, plaintext, aad }) {
      const iv = randomBytes(IV_BYTES);
      const sealed = new Uint8Array(await subtle().encrypt({ name: 'AES-GCM', iv, additionalData: aad }, key, plaintext));

      return concatBytes(iv, sealed);
    },
    async decrypt({ key, data, aad, failure = VAULT_CRYPTO_ERRORS.tampered }) {
      if (data.length <= IV_BYTES) {
        throw new VaultCryptoError(VAULT_CRYPTO_ERRORS.malformed);
      }

      try {
        const opened = await subtle().decrypt(
          { name: 'AES-GCM', iv: data.subarray(0, IV_BYTES), additionalData: aad },
          key,
          data.subarray(IV_BYTES),
        );

        return new Uint8Array(opened);
      } catch (error) {
        throw new VaultCryptoError(failure);
      }
    },
  },
});

const withinBounds = (value, [low, high]) => Number.isInteger(value) && value >= low && value <= high;

/** Slow derivations from a phrase a person types. Each answers 32 bytes; the caller wipes them. */
export const PHRASE_DERIVATIONS = Object.freeze({
  [VAULT_ALGORITHMS.argon2id]: {
    paramsOf: () => ({ alg: VAULT_ALGORITHMS.argon2id, salt: randomBytes(SALT_BYTES), ...ARGON2ID_PARAMS }),
    async derive({ phrase, params }) {
      const isSound = Object.entries(ARGON2ID_BOUNDS).every(([key, bounds]) => withinBounds(params[key], bounds));

      if (!isSound || params.salt.length < SALT_BYTES) {
        throw new VaultCryptoError(VAULT_CRYPTO_ERRORS.malformed);
      }

      const password = bytesOfText(phrase.normalize('NFC'));

      try {
        return await argon2id({
          password,
          salt: params.salt,
          iterations: params.iterations,
          parallelism: params.parallelism,
          memorySize: params.memory,
          hashLength: KEY_BYTES,
          outputType: 'binary',
        });
      } finally {
        wipe(password);
      }
    },
  },
  [VAULT_ALGORITHMS.pbkdf2Sha256]: {
    isReadOnly: true,
    async derive({ phrase, params }) {
      if (!withinBounds(params.iterations, [100000, 10000000])) {
        throw new VaultCryptoError(VAULT_CRYPTO_ERRORS.malformed);
      }

      const base = await subtle().importKey('raw', bytesOfText(phrase.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
      const bits = await subtle().deriveBits(
        { name: 'PBKDF2', hash: 'SHA-256', salt: params.salt, iterations: params.iterations },
        base,
        KEY_BYTES * 8,
      );

      return new Uint8Array(bits);
    },
  },
});

async function x25519PairOf() {
  const pair = await subtle().generateKey({ name: 'X25519' }, true, ['deriveBits']);

  return {
    publicKey: new Uint8Array(await subtle().exportKey('raw', pair.publicKey)),
    privateKey: new Uint8Array(await subtle().exportKey('pkcs8', pair.privateKey)),
    handle: pair.privateKey,
  };
}

async function x25519SharedOf({ privateKey, publicKey }) {
  const other = await subtle().importKey('raw', publicKey, { name: 'X25519' }, false, []);
  const shared = new Uint8Array(await subtle().deriveBits({ name: 'X25519', public: other }, privateKey, KEY_BYTES * 8));

  if (isAllZero(shared)) {
    throw new VaultCryptoError(VAULT_CRYPTO_ERRORS.tampered);
  }

  return shared;
}

/**
 * The key that seals one envelope: HKDF-SHA-256 over `ML-KEM secret || X25519 secret`, salted with
 * every public part of the exchange (the ephemeral X25519 key, the ML-KEM ciphertext and both public
 * keys of the recipient) and labelled with the algorithm. Breaking it needs breaking both.
 */
async function hybridKeyOf({ kemShared, ecdhShared, ephemeralPublic, kemCiphertext, publicKey, info }) {
  const secret = concatBytes(kemShared, ecdhShared);

  try {
    return await deriveAesKey({
      secret,
      salt: concatBytes(ephemeralPublic, kemCiphertext, publicKey),
      info: `${HYBRID_LABEL}|${info}`,
    });
  } finally {
    wipe(secret);
    wipe(kemShared);
    wipe(ecdhShared);
  }
}

const splitHybridPublic = (publicKey) => {
  if (publicKey?.length !== X25519_PUBLIC_BYTES + ML_KEM_PUBLIC_BYTES) {
    throw new VaultCryptoError(VAULT_CRYPTO_ERRORS.malformed);
  }

  return { x25519: publicKey.subarray(0, X25519_PUBLIC_BYTES), mlKem: publicKey.subarray(X25519_PUBLIC_BYTES) };
};

/**
 * Sealers of envelopes: a key sealed for one public key, opened only by its private key.
 *
 * `X25519-MLKEM768`, hybrid: the public key is `X25519 public (32) || ML-KEM-768 public (1184)`; the
 * private key is `X25519 PKCS#8 (48) || ML-KEM-768 seed (64)`. Each envelope makes an ephemeral X25519
 * pair and an ML-KEM encapsulation; `data` is `ephemeral public (32) || ML-KEM ciphertext (1088) ||
 * iv (12) || ciphertext || tag`.
 */
export const SEALERS = Object.freeze({
  [VAULT_ALGORITHMS.x25519MlKem768]: {
    async generateKeyPair() {
      const classic = await x25519PairOf();
      const seed = randomBytes(ML_KEM_SEED_BYTES);
      const quantum = ml_kem768.keygen(seed);

      wipe(quantum.secretKey);

      return { publicKey: concatBytes(classic.publicKey, quantum.publicKey), privateKey: concatBytes(classic.privateKey, seed) };
    },
    async importPrivateKey(privateBytes) {
      if (privateBytes?.length !== X25519_PKCS8_BYTES + ML_KEM_SEED_BYTES) {
        throw new VaultCryptoError(VAULT_CRYPTO_ERRORS.malformed);
      }

      const classic = await subtle().importKey('pkcs8', privateBytes.subarray(0, X25519_PKCS8_BYTES), { name: 'X25519' }, false, [
        'deriveBits',
      ]);
      const quantum = ml_kem768.keygen(privateBytes.slice(X25519_PKCS8_BYTES));

      return { x25519: classic, mlKemSecret: quantum.secretKey };
    },
    closePrivateKey(privateKey) {
      wipe(privateKey?.mlKemSecret);
    },
    async seal({ publicKey, plaintext, aad, info }) {
      const recipient = splitHybridPublic(publicKey);
      const ephemeral = await x25519PairOf();
      const ecdhShared = await x25519SharedOf({ privateKey: ephemeral.handle, publicKey: recipient.x25519 });
      const { cipherText: kemCiphertext, sharedSecret: kemShared } = ml_kem768.encapsulate(recipient.mlKem);

      wipe(ephemeral.privateKey);

      const key = await hybridKeyOf({
        kemShared,
        ecdhShared,
        ephemeralPublic: ephemeral.publicKey,
        kemCiphertext,
        publicKey,
        info,
      });
      const sealed = await CIPHERS[VAULT_ALGORITHMS.aes256Gcm].encrypt({ key, plaintext, aad });

      return concatBytes(ephemeral.publicKey, kemCiphertext, sealed);
    },
    async open({ privateKey, publicKey, data, aad, info }) {
      const head = X25519_PUBLIC_BYTES + ML_KEM_CIPHERTEXT_BYTES;

      if (data.length <= head + IV_BYTES) {
        throw new VaultCryptoError(VAULT_CRYPTO_ERRORS.malformed);
      }

      const ephemeralPublic = data.subarray(0, X25519_PUBLIC_BYTES);
      const kemCiphertext = data.subarray(X25519_PUBLIC_BYTES, head);
      let ecdhShared;
      let kemShared;

      try {
        ecdhShared = await x25519SharedOf({ privateKey: privateKey.x25519, publicKey: ephemeralPublic });
        kemShared = ml_kem768.decapsulate(kemCiphertext, privateKey.mlKemSecret);
      } catch (error) {
        throw new VaultCryptoError(VAULT_CRYPTO_ERRORS.tampered);
      }

      const key = await hybridKeyOf({ kemShared, ecdhShared, ephemeralPublic, kemCiphertext, publicKey, info });

      return CIPHERS[VAULT_ALGORITHMS.aes256Gcm].decrypt({ key, data: data.subarray(head), aad });
    },
  },
});

export const cipherOf = (alg) => entryOf(CIPHERS, alg);
export const phraseDerivationOf = (alg) => entryOf(PHRASE_DERIVATIONS, alg);

/** The derivation that writes new values: a read-only entry never does. */
export const phraseWriterOf = (alg) => {
  const entry = phraseDerivationOf(alg);

  if (entry.isReadOnly) {
    throw new VaultCryptoError(VAULT_CRYPTO_ERRORS.unsupportedAlgorithm, `${alg} is read only`);
  }

  return entry;
};
export const sealerOf = (alg) => entryOf(SEALERS, alg);

export const KEY_LENGTH = KEY_BYTES;

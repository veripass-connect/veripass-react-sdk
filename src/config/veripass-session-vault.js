import { getVeripassConfig } from './veripass-config.js';

/**
 * Where a protected session lives in the browser (`configureVeripass({ protectedSession: true })`).
 *
 * - The access token lives in memory only: it is never written to `localStorage` or `sessionStorage`,
 *   so it cannot be copied out of the browser's storage and it is gone when the tab closes.
 * - The refresh token and the key of this browser live in IndexedDB. The key is made by the browser
 *   as not extractable: scripts can ask it to sign, nothing can read it. The service renews the
 *   session only for a request signed with that key, so a refresh token copied to another machine
 *   renews nothing there.
 *
 * Without IndexedDB or WebCrypto (an old browser, private mode, a test) everything stays in memory:
 * the session works and ends with the tab.
 */
const DATABASE_NAME = 'veripass-session';
const STORE_NAME = 'vault';
const KEY_ENTRY = 'device-key';
const REFRESH_ENTRY = 'refresh-token';
const PROOF_TYPE = 'dpop+jwt';
const PROOF_ALGORITHM = 'ES256';
const KEY_ALGORITHM = { name: 'ECDSA', namedCurve: 'P-256' };
const SIGN_ALGORITHM = { name: 'ECDSA', hash: 'SHA-256' };

const listeners = new Set();
let accessToken = null;
let pendingWrite = Promise.resolve();
let storage = null;

const encoder = new TextEncoder();

function toBase64Url(bytes) {
  let binary = '';

  new Uint8Array(bytes).forEach((byte) => {
    binary += String.fromCharCode(byte);
  });

  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const encodeJson = (value) => toBase64Url(encoder.encode(JSON.stringify(value)));

function memoryStorage() {
  const values = new Map();

  return {
    get: async (key) => (values.has(key) ? values.get(key) : null),
    set: async (key, value) => void values.set(key, value),
    delete: async (key) => void values.delete(key),
  };
}

function indexedDbStorage(factory) {
  const run = (mode, action) =>
    new Promise((resolve, reject) => {
      const opening = factory.open(DATABASE_NAME, 1);

      opening.onupgradeneeded = () => opening.result.createObjectStore(STORE_NAME);
      opening.onerror = () => reject(opening.error);
      opening.onsuccess = () => {
        const database = opening.result;
        const request = action(database.transaction(STORE_NAME, mode).objectStore(STORE_NAME));

        request.onsuccess = () => resolve(request.result ?? null);
        request.onerror = () => reject(request.error);
        request.transaction.oncomplete = () => database.close();
      };
    });

  return {
    get: (key) => run('readonly', (store) => store.get(key)),
    set: (key, value) => run('readwrite', (store) => store.put(value, key)),
    delete: (key) => run('readwrite', (store) => store.delete(key)),
  };
}

/** A storage that never fails: what the durable one refuses is kept in memory for this tab. */
function resilient(durable) {
  const memory = memoryStorage();
  const attempt = async (action, fallback) => {
    try {
      return await action();
    } catch (error) {
      return fallback();
    }
  };

  return {
    get: (key) =>
      attempt(
        async () => (await durable.get(key)) ?? (await memory.get(key)),
        () => memory.get(key),
      ),
    set: (key, value) =>
      attempt(
        () => durable.set(key, value),
        () => memory.set(key, value),
      ),
    delete: async (key) => {
      await memory.delete(key);

      return attempt(
        () => durable.delete(key),
        () => null,
      );
    },
  };
}

function vault() {
  if (!storage) {
    const factory = globalThis?.indexedDB;

    storage = factory && typeof factory.open === 'function' ? resilient(indexedDbStorage(factory)) : memoryStorage();
  }

  return storage;
}

/** Whether the host asked for a session that cannot be copied out of the browser. */
export function isSessionProtected() {
  return getVeripassConfig().protectedSession === true;
}

export const readVeripassAccessToken = () => accessToken;

/** Holds the access token of the session in memory and tells whoever listens (the provider, other hooks). */
export function holdVeripassAccessToken(token) {
  accessToken = typeof token === 'string' && token ? token : null;
  listeners.forEach((listener) => listener(accessToken));
}

/** Calls `listener(token)` whenever the access token changes. Returns the function that stops it. */
export function onVeripassAccessToken(listener) {
  listeners.add(listener);

  return () => listeners.delete(listener);
}

export function rememberVeripassRefreshToken(token) {
  if (typeof token !== 'string' || !token) {
    return pendingWrite;
  }

  pendingWrite = pendingWrite.then(() => vault().set(REFRESH_ENTRY, token));

  return pendingWrite;
}

/** The refresh token as the last tab left it: another tab may have renewed since this one did. */
export async function readVeripassRefreshToken() {
  await pendingWrite;

  return vault().get(REFRESH_ENTRY);
}

async function deviceKey() {
  const subtle = globalThis?.crypto?.subtle;

  if (!subtle) {
    return null;
  }

  const stored = await vault().get(KEY_ENTRY);

  if (stored?.privateKey && stored?.publicJwk) {
    return stored;
  }

  const pair = await subtle.generateKey(KEY_ALGORITHM, false, ['sign']);
  const exported = await subtle.exportKey('jwk', pair.publicKey);
  const created = {
    privateKey: pair.privateKey,
    publicJwk: { kty: exported.kty, crv: exported.crv, x: exported.x, y: exported.y },
  };

  await vault().set(KEY_ENTRY, created);

  return created;
}

function absoluteAddress(url) {
  const address = new URL(url, globalThis?.location?.origin || undefined);

  return `${address.origin}${address.pathname}`;
}

/**
 * A proof that this browser holds its key, for one request (RFC 9449): signed for the method and
 * the address, and for `token` when it renews one. Null when the browser cannot sign.
 */
export async function createVeripassKeyProof({ method, url, token = null }) {
  try {
    const key = await deviceKey();

    if (!key) {
      return null;
    }

    const subtle = globalThis.crypto.subtle;
    const claims = {
      htm: `${method || 'GET'}`.toUpperCase(),
      htu: absoluteAddress(url),
      jti: toBase64Url(globalThis.crypto.getRandomValues(new Uint8Array(16))),
      iat: Math.floor(Date.now() / 1000),
      ...(token ? { ath: toBase64Url(await subtle.digest('SHA-256', encoder.encode(token))) } : {}),
    };
    const signed = `${encodeJson({ alg: PROOF_ALGORITHM, typ: PROOF_TYPE, jwk: key.publicJwk })}.${encodeJson(claims)}`;
    const signature = await subtle.sign(SIGN_ALGORITHM, key.privateKey, encoder.encode(signed));

    return `${signed}.${toBase64Url(signature)}`;
  } catch (error) {
    return null;
  }
}

/** Forgets the session of this browser: the access token, the refresh token and the key. */
export async function clearVeripassSessionVault() {
  holdVeripassAccessToken(null);
  pendingWrite = pendingWrite.then(() => vault().delete(REFRESH_ENTRY)).then(() => vault().delete(KEY_ENTRY));

  return pendingWrite;
}

export function __resetVeripassSessionVaultForTesting({ storage: replacement = null } = {}) {
  accessToken = null;
  listeners.clear();
  pendingWrite = Promise.resolve();
  storage = replacement;
}

export const __memoryVaultStorageForTesting = memoryStorage;

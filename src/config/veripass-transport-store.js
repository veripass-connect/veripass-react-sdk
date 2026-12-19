/**
 * What the transport remembers between requests, apart from the session itself.
 *
 * - The access ticket lives in `sessionStorage`: it is one use, ten minutes, and has to survive the
 *   reload or the redirect between a sign-in and the onboarding screen that spends it.
 * - The device token lives in `localStorage`: it only says "this browser was seen before" and never
 *   opens a session on its own, so it has to outlive the tab.
 * - The refresh token lives in `sessionStorage`, never in `localStorage`: it dies with the tab.
 *
 * Every read and write falls back to memory when the storage is missing or refuses (private mode,
 * server rendering, a test), so the transport works the same everywhere.
 */
const TICKET_KEY = 'veripass::auth::ticket';
const DEVICE_KEY = 'veripass::auth::device';
const REFRESH_KEY = 'veripass::auth::refresh';

const memory = new Map();

function storageOf(kind) {
  try {
    const storage = globalThis?.[kind];

    return storage && typeof storage.getItem === 'function' ? storage : null;
  } catch (error) {
    return null;
  }
}

function read(kind, key) {
  try {
    const stored = storageOf(kind)?.getItem(key);

    if (stored) {
      return stored;
    }
  } catch (error) {
    // Falls through to memory.
  }

  return memory.get(key) || null;
}

function write(kind, key, value) {
  if (typeof value !== 'string' || !value) {
    return;
  }

  memory.set(key, value);

  try {
    storageOf(kind)?.setItem(key, value);
  } catch (error) {
    // Memory already holds it.
  }
}

function clear(kind, key) {
  memory.delete(key);

  try {
    storageOf(kind)?.removeItem(key);
  } catch (error) {
    // Nothing else to clear.
  }
}

export const readVeripassTicket = () => read('sessionStorage', TICKET_KEY);
export const saveVeripassTicket = (ticket) => write('sessionStorage', TICKET_KEY, ticket);
export const clearVeripassTicket = () => clear('sessionStorage', TICKET_KEY);

export const readVeripassDeviceToken = () => read('localStorage', DEVICE_KEY);
export const saveVeripassDeviceToken = (token) => write('localStorage', DEVICE_KEY, token);
export const clearVeripassDeviceToken = () => clear('localStorage', DEVICE_KEY);

export const readVeripassRefreshToken = () => read('sessionStorage', REFRESH_KEY);
export const saveVeripassRefreshToken = (token) => write('sessionStorage', REFRESH_KEY, token);
export const clearVeripassRefreshToken = () => clear('sessionStorage', REFRESH_KEY);

/** Forgets what belongs to a session. The device token stays: the browser is still the same one. */
export function clearVeripassTransport() {
  clearVeripassTicket();
  clearVeripassRefreshToken();
}

export function __resetVeripassTransportForTesting() {
  memory.clear();
}

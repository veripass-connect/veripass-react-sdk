import {
  clearVeripassSessionVault,
  holdVeripassAccessToken,
  readVeripassRefreshToken,
  rememberVeripassRefreshToken,
} from '../../../config/veripass-session-vault.js';

const LOCK_NAME = 'veripass::session::renewal';
const JUST_RENEWED = 409;
const REFUSED = 401;
const OTHER_TAB_WAIT_MILLISECONDS = 400;

export const RENEWAL = Object.freeze({
  renewed: 'renewed',
  none: 'none',
  refused: 'refused',
  unreachable: 'unreachable',
});

let inFlight = null;

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

/** One renewal at a time across the tabs of this browser, where the browser can lock; else one per tab. */
function exclusively(action) {
  const locks = globalThis?.navigator?.locks;

  return locks && typeof locks.request === 'function' ? locks.request(LOCK_NAME, action) : action();
}

async function renewOnce({ send, isRetry = false }) {
  const refreshToken = await readVeripassRefreshToken();

  if (!refreshToken) {
    return { status: RENEWAL.none, token: null };
  }

  const answer = await send(refreshToken);

  if (answer?.success && answer.result?.token) {
    await rememberVeripassRefreshToken(answer.result.refresh_token);
    holdVeripassAccessToken(answer.result.token);

    return { status: RENEWAL.renewed, token: answer.result.token };
  }

  // Another tab renewed a moment ago: its refresh token is the one that works now.
  if (answer?.status === JUST_RENEWED && !isRetry) {
    await wait(OTHER_TAB_WAIT_MILLISECONDS);

    return (await readVeripassRefreshToken()) === refreshToken
      ? { status: RENEWAL.unreachable, token: null }
      : renewOnce({ send, isRetry: true });
  }

  if (answer?.status === REFUSED || answer?.transport?.status === REFUSED) {
    await clearVeripassSessionVault();

    return { status: RENEWAL.refused, token: null };
  }

  return { status: RENEWAL.unreachable, token: null };
}

/**
 * Trades the refresh token of this browser for a new access token, which stays in memory.
 *
 * Answers `{ status, token }`:
 * - `renewed`: the session goes on with `token`.
 * - `none`: this browser holds no session to renew.
 * - `refused`: the service ended the session; the person signs in again.
 * - `unreachable`: no answer (offline, timeout); the session is kept and the caller tries later.
 *
 * Calls made while one is running get the same answer.
 *
 * @param {Object} input
 * @param {function(string): Promise<Object>} input.send Sends a refresh token to the service and answers its envelope.
 */
export function renewWith({ send }) {
  if (inFlight) {
    return inFlight;
  }

  inFlight = Promise.resolve(exclusively(() => renewOnce({ send })))
    .catch(() => ({ status: RENEWAL.unreachable, token: null }))
    .finally(() => {
      inFlight = null;
    });

  return inFlight;
}

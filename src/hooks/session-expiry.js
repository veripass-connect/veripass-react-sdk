// setTimeout fires at once past this delay (about 24.8 days), so a longer wait is taken in steps.
const MAX_TIMER_MS = 2 ** 31 - 1;

const decodeSegment = (segment) => {
  const base64 = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
  return JSON.parse(atob(padded));
};

/**
 * The moment (ms since epoch) the session token stops being valid, read from its JWT `exp` claim; null when the token
 * is missing, is not a JWT or carries no expiry, so a session without one is never ended here.
 */
export const tokenExpiryOf = (token) => {
  if (typeof token !== 'string') {
    return null;
  }

  const segments = token.split('.');
  if (segments.length !== 3) {
    return null;
  }

  try {
    const expiresAtSeconds = Number(decodeSegment(segments[1])?.exp);
    return Number.isFinite(expiresAtSeconds) && expiresAtSeconds > 0 ? expiresAtSeconds * 1000 : null;
  } catch {
    return null;
  }
};

export const isTokenExpired = (token, now = Date.now()) => {
  const expiresAt = tokenExpiryOf(token);
  return expiresAt !== null && expiresAt <= now;
};

/** The wait before checking the token again: until it expires, capped to what a timer can hold. */
export const delayUntilExpiry = (token, now = Date.now()) => {
  const expiresAt = tokenExpiryOf(token);
  if (expiresAt === null) {
    return null;
  }

  return Math.min(Math.max(expiresAt - now, 0), MAX_TIMER_MS);
};

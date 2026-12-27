/**
 * The page a person asked for when the guard sent them to sign in, kept in this tab so the host can take them back to
 * it. It is taken once, it is forgotten after an hour, and it is always a path of this same site.
 */
const RETURN_TO_KEY = 'veripass::auth::return-to';
const RETURN_TO_MAX_AGE_MS = 60 * 60 * 1000;
// Only to resolve a path the way a browser does; it is never visited.
const ANY_ORIGIN = 'https://same-site.invalid';

const storage = () => {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch (failure) {
    return null;
  }
};

/** The path, query and fragment of an address of this site, or '' for anything a browser would take elsewhere. */
export const sameSitePathOf = (address) => {
  if (typeof address !== 'string' || !address.startsWith('/')) {
    return '';
  }

  try {
    const url = new URL(address, ANY_ORIGIN);
    const path = `${url.pathname}${url.search}${url.hash}`;

    // `/\host`, `//host` and `/./` before `/host` resolve, or are resolved later, to another site.
    return url.origin === ANY_ORIGIN && !path.startsWith('//') ? path : '';
  } catch (failure) {
    return '';
  }
};

export const rememberReturnTo = (address, { now = Date.now(), store = storage() } = {}) => {
  const path = sameSitePathOf(address);

  if (!path) {
    return;
  }

  try {
    store?.setItem(RETURN_TO_KEY, JSON.stringify({ path, at: now }));
  } catch (failure) {
    // A browser without storage still signs in; the person lands where the host decides.
  }
};

export const forgetReturnTo = ({ store = storage() } = {}) => {
  try {
    store?.removeItem(RETURN_TO_KEY);
  } catch (failure) {
    // Nothing was kept.
  }
};

/**
 * The page the person asked for before signing in (`/path?query#fragment`, the router basename included), or '' when
 * there is none. It is spent by reading it: a second call answers ''.
 */
export const consumeReturnTo = ({ now = Date.now(), store = storage() } = {}) => {
  try {
    const kept = JSON.parse(store?.getItem(RETURN_TO_KEY) || 'null');
    const age = now - Number(kept?.at);

    store?.removeItem(RETURN_TO_KEY);

    return age >= 0 && age <= RETURN_TO_MAX_AGE_MS ? sameSitePathOf(kept.path) : '';
  } catch (failure) {
    forgetReturnTo({ store });

    return '';
  }
};

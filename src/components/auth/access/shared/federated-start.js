/**
 * A mark this browser leaves when it sends the person to an identity provider, and takes back when
 * they return. A return that nobody started here is somebody else's link: opening it would sign the
 * person into an account that is not theirs.
 */
const START_KEY = 'veripass::auth::federated-start';
const START_MAX_AGE_MS = 10 * 60 * 1000;

const storage = () => {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch (failure) {
    return null;
  }
};

export function markFederatedStart({ now = Date.now(), store = storage() } = {}) {
  try {
    store?.setItem(START_KEY, String(now));
  } catch (failure) {
    // A browser without storage still signs in; the return is then treated as not started here.
  }
}

/** True when this browser started a sign-in with a provider in the last ten minutes. The mark is spent. */
export function takeFederatedStart({ now = Date.now(), store = storage() } = {}) {
  try {
    const startedAt = Number(store?.getItem(START_KEY)) || 0;

    store?.removeItem(START_KEY);

    return startedAt > 0 && now - startedAt >= 0 && now - startedAt <= START_MAX_AGE_MS;
  } catch (failure) {
    return false;
  }
}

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

/**
 * A sign-in that came back from a provider owing its second step (KI-66): the ticket travels to the
 * sign-in screen, which asks for the step. It lives as long as the ticket, ten minutes, and is spent
 * when read.
 */
const SECOND_STEP_KEY = 'veripass::auth::federated-second-step';

export function keepFederatedSecondStep(secondFactor, { now = Date.now(), store = storage() } = {}) {
  try {
    store?.setItem(SECOND_STEP_KEY, JSON.stringify({ at: now, secondFactor }));
  } catch (failure) {
    // Without storage the sign-in screen cannot ask for the step: the person signs in again.
  }
}

export function takeFederatedSecondStep({ now = Date.now(), store = storage() } = {}) {
  try {
    const kept = JSON.parse(store?.getItem(SECOND_STEP_KEY) || 'null');

    store?.removeItem(SECOND_STEP_KEY);

    const isFresh = kept && now - kept.at >= 0 && now - kept.at <= START_MAX_AGE_MS;

    return isFresh && kept.secondFactor?.ticket ? kept.secondFactor : null;
  } catch (failure) {
    return null;
  }
}

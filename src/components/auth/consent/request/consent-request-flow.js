import { CONSENT_PROBLEMS, problemOf } from '../shared/consent-flow.js';

/** Where the page of a product stands while it asks a consent the provider sent it. */
export const CONSENT_REQUEST_PHASES = Object.freeze({ loading: 'loading', ready: 'ready', failed: 'failed' });

/** The ticket the provider put after `#` (`#ticket=...`), or `''`. */
export function ticketOf(hash) {
  const fields = new URLSearchParams(String(hash || '').replace(/^#/, ''));

  return fields.get('ticket') || '';
}

/**
 * The address of the provider the browser goes back to: absolute, https (http only on this
 * computer, for a laboratory) and without credentials. Anything else is `''` and is not followed.
 */
export function returnAddressOf(value) {
  try {
    const address = new URL(String(value || ''));
    const isLocal = ['localhost', '127.0.0.1'].includes(address.hostname);

    if (address.username || address.password) {
      return '';
    }

    return address.protocol === 'https:' || (address.protocol === 'http:' && isLocal) ? address.href : '';
  } catch (error) {
    return '';
  }
}

/** The problem a failed answer of the service names, or `unavailable`. */
export function problemOfAnswer(answer) {
  return answer?.success ? '' : problemOf(answer?.message) || CONSENT_PROBLEMS.unavailable;
}

/** What the page does with the answer to a decision: go back, choose again, or stop. */
export function outcomeOfDecision(answer) {
  const result = answer?.success ? answer.result || {} : null;

  if (!result) {
    return { problem: problemOfAnswer(answer) };
  }

  const address = returnAddressOf(result.return_to);

  if (address) {
    return { returnTo: address };
  }

  if (typeof result.ticket === 'string' && result.ticket) {
    return { problem: problemOf(result.problem), ticket: result.ticket, again: true };
  }

  return { problem: CONSENT_PROBLEMS.unavailable };
}

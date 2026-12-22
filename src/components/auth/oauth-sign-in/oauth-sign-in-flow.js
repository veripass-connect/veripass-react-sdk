import { languageOf } from '../../../i18n/locale.js';
import { fill } from '../access/shared/access.copy.js';
import { CONSENT_PROBLEMS, problemOf } from '../consent/shared/consent-flow.js';
import { returnAddressOf, ticketOf } from '../consent/request/consent-request-flow.js';

/** Where the access page stands while a person signs in to an OAuth flow. */
export const OAUTH_SIGN_IN_PHASES = Object.freeze({
  loading: 'loading',
  ready: 'ready',
  returning: 'returning',
  failed: 'failed',
});

/** Where the ticket waits while the person signs in, so a sign-in through the provider of the organization comes back to it. */
export const OAUTH_SIGN_IN_TICKET_KEY = 'veripass:oauth-sign-in-ticket';

const COPY = {
  en: { title: 'Sign in to continue to {application}', returning: 'Going back to {application}' },
  es: { title: 'Inicia sesión para continuar en {application}', returning: 'Volviendo a {application}' },
  zh: { title: '登录以继续使用 {application}', returning: '正在返回 {application}' },
};

export { ticketOf };

/** The texts of the page in the language of the person. */
export function oauthSignInCopyOf({ locale = 'en', application = '' } = {}) {
  const texts = COPY[languageOf(locale)];

  return { title: fill(texts.title, { application }), returning: fill(texts.returning, { application }) };
}

/** The name of the application that asks, or the problem that stops the page. */
export function readDescribed(answer) {
  const application = answer?.success ? answer.result?.application : '';

  if (typeof application === 'string' && application) {
    return { application };
  }

  return { problem: answer?.success ? CONSENT_PROBLEMS.unavailable : problemOf(answer?.message) || CONSENT_PROBLEMS.unavailable };
}

/** Where the browser goes once the session is handed back, or the problem. A session refused is a flow to start again. */
export function readCompleted(answer) {
  const address = answer?.success ? returnAddressOf(answer.result?.return_to) : '';

  if (address) {
    return { returnTo: address };
  }

  if (answer?.success) {
    return { problem: CONSENT_PROBLEMS.unavailable };
  }

  const problem = problemOf(answer?.message);

  return { problem: problem && problem !== CONSENT_PROBLEMS.credentials ? problem : CONSENT_PROBLEMS.expired };
}

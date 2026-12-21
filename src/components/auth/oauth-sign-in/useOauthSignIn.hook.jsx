import { useEffect, useMemo, useRef, useState } from 'react';

import OauthSignInRequestService from '@services/oauth/sign-in-request/oauth-sign-in-request.service';

import { CONSENT_PROBLEMS } from '../consent/shared/consent-flow';
import { OAUTH_SIGN_IN_PHASES, OAUTH_SIGN_IN_TICKET_KEY, readCompleted, readDescribed, ticketOf } from './oauth-sign-in-flow';

const hasWindow = () => typeof window !== 'undefined';

/** The ticket after `#`, or the one kept while the person went to the provider of their organization. */
const readTicket = () => {
  if (!hasWindow()) {
    return '';
  }

  const fromAddress = ticketOf(window.location.hash);

  if (fromAddress) {
    window.sessionStorage?.setItem(OAUTH_SIGN_IN_TICKET_KEY, fromAddress);
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}`);

    return fromAddress;
  }

  return window.sessionStorage?.getItem(OAUTH_SIGN_IN_TICKET_KEY) || '';
};

const forgetTicket = () => hasWindow() && window.sessionStorage?.removeItem(OAUTH_SIGN_IN_TICKET_KEY);
const goTo = (address) => window.location.assign(address);

/**
 * The sign-in of an OAuth flow on the access page of a product, without the screen: reads the
 * ticket the provider sent, says which application asks, and hands the session the person opens
 * back to the flow. The browser then goes back to the provider, which ends the flow where it began.
 * A page that signs the person in through the provider of their organization calls `complete`
 * with that session when it comes back: the ticket waits in the tab meanwhile.
 *
 * @param {Object} params
 * @param {string} [params.apiKey] The publishable api-key of the product.
 * @param {Object} [params.settings] Settings of the services of the SDK.
 * @param {{ describe: Function, complete: Function }} [params.service] Instead of the service of the SDK, for stories.
 * @param {string} [params.ticket] The ticket, instead of reading it from the address.
 * @param {function(string): void} [params.onReturn] Instead of following the address of the provider.
 */
export const useOauthSignIn = ({ apiKey = '', settings = null, service = null, ticket = null, onReturn = null } = {}) => {
  const requests = useMemo(
    () => service || new OauthSignInRequestService({ apiKey, settings: settings || {} }),
    [service, apiKey, settings],
  );
  const [state, setState] = useState(() => ({
    phase: OAUTH_SIGN_IN_PHASES.loading,
    ticket: ticket ?? readTicket(),
    application: '',
    problem: '',
  }));
  const asked = useRef(false);

  useEffect(() => {
    if (asked.current) {
      return;
    }

    asked.current = true;

    if (!state.ticket) {
      setState((current) => ({ ...current, phase: OAUTH_SIGN_IN_PHASES.failed, problem: CONSENT_PROBLEMS.expired }));
      return;
    }

    requests.describe({ ticket: state.ticket }).then((answer) => {
      const described = readDescribed(answer);

      setState((current) =>
        described.application
          ? { ...current, phase: OAUTH_SIGN_IN_PHASES.ready, application: described.application }
          : { ...current, phase: OAUTH_SIGN_IN_PHASES.failed, problem: described.problem },
      );
    });
  }, []);

  /** Hands the session the person opened (`{ token }`) back to the flow. */
  const complete = async (session) => {
    setState((current) => ({ ...current, phase: OAUTH_SIGN_IN_PHASES.returning }));

    const answer = await requests.complete({ ticket: state.ticket, token: session?.token || '' });
    const completed = readCompleted(answer);

    if (completed.returnTo) {
      forgetTicket();
      (onReturn || goTo)(completed.returnTo);
      return;
    }

    forgetTicket();
    setState((current) => ({ ...current, phase: OAUTH_SIGN_IN_PHASES.failed, problem: completed.problem }));
  };

  return { ...state, complete };
};

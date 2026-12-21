import { useEffect, useMemo, useRef, useState } from 'react';

import OauthConsentRequestService from '@services/oauth/consent-request/oauth-consent-request.service';

import { CONSENT_PROBLEMS } from '../shared/consent-flow';
import { CONSENT_REQUEST_PHASES, outcomeOfDecision, problemOfAnswer, ticketOf } from './consent-request-flow';

const readTicket = () => (typeof window === 'undefined' ? '' : ticketOf(window.location.hash));

/** Takes the ticket out of the address bar, so it is not kept in the history nor shared with the address. */
const forgetTicket = () => {
  if (typeof window === 'undefined' || !window.location.hash) {
    return;
  }

  window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}`);
};

const goTo = (address) => window.location.assign(address);

/**
 * The consent of an OAuth flow on the page of a product, without the screen: reads the ticket the
 * provider sent, asks the service what is asked, and sends the decision. The browser goes back to
 * the provider, which ends the flow where it began.
 *
 * @param {Object} params
 * @param {string} [params.apiKey] The publishable api-key of the product.
 * @param {Object} [params.settings] Settings of the services of the SDK (`baseUrl`, `environment`).
 * @param {{ describe: Function, decide: Function }} [params.service] Instead of the service of the SDK, for stories.
 * @param {string} [params.ticket] The ticket, instead of reading it from the address.
 * @param {function(string): void} [params.onReturn] Instead of following the address of the provider.
 */
export const useConsentRequest = ({ apiKey = '', settings = null, service = null, ticket = null, onReturn = null } = {}) => {
  const requests = useMemo(
    () => service || new OauthConsentRequestService({ apiKey, settings: settings || {} }),
    [service, apiKey, settings],
  );
  const [state, setState] = useState(() => ({
    phase: CONSENT_REQUEST_PHASES.loading,
    ticket: ticket ?? readTicket(),
    consent: null,
    problem: '',
    organizationId: '',
    attempt: 0,
  }));
  const asked = useRef(false);

  useEffect(() => {
    forgetTicket();

    if (asked.current) {
      return;
    }

    asked.current = true;

    if (!state.ticket) {
      setState((current) => ({ ...current, phase: CONSENT_REQUEST_PHASES.failed, problem: CONSENT_PROBLEMS.expired }));
      return;
    }

    requests.describe({ ticket: state.ticket }).then((answer) => {
      const consent = answer?.success ? answer.result?.consent : null;

      setState((current) =>
        consent
          ? { ...current, phase: CONSENT_REQUEST_PHASES.ready, consent }
          : { ...current, phase: CONSENT_REQUEST_PHASES.failed, problem: problemOfAnswer(answer) },
      );
    });
  }, []);

  const decide = async ({ decision, organizationId }) => {
    const answer = await requests.decide({ ticket: state.ticket, decision, organizationId });
    const outcome = outcomeOfDecision(answer);

    if (outcome.returnTo) {
      (onReturn || goTo)(outcome.returnTo);
      return;
    }

    setState((current) =>
      outcome.again
        ? { ...current, ticket: outcome.ticket, problem: outcome.problem, organizationId, attempt: current.attempt + 1 }
        : { ...current, phase: CONSENT_REQUEST_PHASES.failed, consent: null, problem: outcome.problem },
    );
  };

  return { ...state, decide };
};

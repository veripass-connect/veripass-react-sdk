import { useCallback, useEffect, useState } from 'react';

import { useIsAlive, useVerificationServices } from '../shared/useVerificationBase.hook';
import { REQUEST_DISMISSED, readRequests } from '../shared/verification-flow';

const NOTHING = Object.freeze({ requests: [], busyId: '', failedId: '' });

/**
 * What organizations asked of the signed-in person: to verify their identity. The person decides;
 * they can put a request away, and it does not come back until the organization asks again.
 *
 * @param {Object} [args]
 * @param {Object} [args.services] Stand-ins of the services (tests, stories).
 * @param {string} [args.apiKey] Key of the product, when its services ask for one.
 * @param {string} [args.environment] Environment of the services.
 * @returns `{ requests, busyId, failedId, reload, dismiss }`. `requests` is `[{ id, askedAt, organization }]`,
 *   empty while it loads and when it could not be read. `dismiss(id)` answers whether it was put away.
 */
export function usePersonVerificationRequests(args = {}) {
  const services = useVerificationServices(args);
  const [state, setState] = useState(NOTHING);
  const isAlive = useIsAlive();

  const reload = useCallback(async () => {
    const requests = readRequests(await services.verificationRequestService.get({ queryselector: 'mine' }));

    if (isAlive.current) {
      setState((current) => ({ ...current, requests }));
    }

    return requests;
  }, [services, isAlive]);

  const dismiss = useCallback(
    async (id) => {
      setState((current) => ({ ...current, busyId: id, failedId: '' }));

      const answer = await services.verificationRequestService.update({ id, request_status: REQUEST_DISMISSED });
      const isDone = answer?.success === true;

      if (isAlive.current) {
        setState((current) => ({
          requests: isDone ? current.requests.filter((request) => request.id !== id) : current.requests,
          busyId: '',
          failedId: isDone ? '' : id,
        }));
      }

      return isDone;
    },
    [services, isAlive],
  );

  useEffect(() => {
    reload();
  }, [reload]);

  return { ...state, reload, dismiss };
}

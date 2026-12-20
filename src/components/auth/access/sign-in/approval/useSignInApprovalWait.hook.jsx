import { useCallback, useEffect, useRef, useState } from 'react';
import { SignInApprovalService, SIGN_IN_APPROVAL_CANCEL_REASONS, SIGN_IN_APPROVAL_EVENTS } from '@services';

export const APPROVAL_WAIT_STATES = Object.freeze({
  idle: 'idle',
  requesting: 'requesting',
  waiting: 'waiting',
  denied: 'denied',
  expired: 'expired',
  failed: 'failed',
});

const RECONNECT_ATTEMPTS = 3;
const RECONNECT_DELAY_MS = 2000;
const TICK_MS = 1000;

const secondsUntil = (moment) => Math.max(0, Math.round((new Date(moment?.$date || moment).getTime() - Date.now()) / 1000));

/**
 * Waiting for veripass.me to approve the second step. `request(ticket)` asks for an approval (asking
 * again cancels the previous one), shows its two-digit number and listens to its stream; a stream that
 * drops is opened again, since it reads the stored request. When the phone approves, `onApproved`
 * receives the answer of the finished sign-in, the same a correct code gives. A denial and a wrong
 * number end the same way, so a guesser learns nothing.
 *
 * @param {Object} [args.service] A stand-in of `SignInApprovalService` (tests, stories).
 * @param {(answer: Object) => void} args.onApproved
 */
export function useSignInApprovalWait({ apiKey = '', environment = undefined, service = null, onApproved }) {
  const [wait, setWait] = useState({ status: APPROVAL_WAIT_STATES.idle, number: '', expiresAt: null, total: 0 });
  const [secondsLeft, setSecondsLeft] = useState(0);
  const controller = useRef(null);
  const approved = useRef(onApproved);

  approved.current = onApproved;

  const approvalService = useCallback(
    () => service || new SignInApprovalService({ apiKey, settings: environment ? { environment } : {} }),
    [service, apiKey, environment],
  );

  const stop = useCallback(() => {
    controller.current?.abort();
    controller.current = null;
  }, []);

  const finish = useCallback(
    (status) => {
      stop();
      setWait((current) => ({ ...current, status }));
    },
    [stop],
  );

  const listen = useCallback(
    async ({ id, ticket, signal }) => {
      let decided = false;
      const onEvent = ({ name, data }) => {
        const outcomes = {
          [SIGN_IN_APPROVAL_EVENTS.approved]: () => {
            decided = true;
            stop();
            approved.current?.(data);
          },
          [SIGN_IN_APPROVAL_EVENTS.denied]: () => {
            decided = true;
            finish(APPROVAL_WAIT_STATES.denied);
          },
          [SIGN_IN_APPROVAL_EVENTS.expired]: () => {
            decided = true;
            finish(APPROVAL_WAIT_STATES.expired);
          },
          [SIGN_IN_APPROVAL_EVENTS.cancelled]: () => {
            // Asking again cancels the previous request: this screen already listens to the new one.
            if (data?.reason === SIGN_IN_APPROVAL_CANCEL_REASONS.replaced) {
              decided = true;
              return;
            }

            decided = true;
            finish(APPROVAL_WAIT_STATES.denied);
          },
          [SIGN_IN_APPROVAL_EVENTS.error]: () => {
            decided = true;
            finish(APPROVAL_WAIT_STATES.failed);
          },
        };

        outcomes[name]?.();
      };

      for (let attempt = 0; attempt < RECONNECT_ATTEMPTS && !decided && !signal.aborted; attempt += 1) {
        await approvalService().watch({ approvalId: id, ticket, signal, onEvent });

        if (!decided && !signal.aborted) {
          await new Promise((resolve) => setTimeout(resolve, RECONNECT_DELAY_MS));
        }
      }

      if (!decided && !signal.aborted) {
        finish(APPROVAL_WAIT_STATES.failed);
      }
    },
    [approvalService, stop, finish],
  );

  const request = useCallback(
    async (ticket) => {
      stop();

      const own = new AbortController();

      controller.current = own;
      setWait({ status: APPROVAL_WAIT_STATES.requesting, number: '', expiresAt: null, total: 0 });

      const answer = await approvalService().requestApproval({ ticket });

      if (own.signal.aborted) {
        return;
      }

      if (!answer?.success || !answer.result?.id) {
        finish(APPROVAL_WAIT_STATES.failed);
        return;
      }

      const { id, number, expires_at: expiresAt } = answer.result;

      setWait({ status: APPROVAL_WAIT_STATES.waiting, number: String(number), expiresAt, total: secondsUntil(expiresAt) });
      setSecondsLeft(secondsUntil(expiresAt));
      listen({ id, ticket, signal: own.signal });
    },
    [approvalService, stop, finish, listen],
  );

  useEffect(() => {
    if (wait.status !== APPROVAL_WAIT_STATES.waiting) {
      return undefined;
    }

    const timer = setInterval(() => {
      const left = secondsUntil(wait.expiresAt);

      setSecondsLeft(left);

      if (!left) {
        finish(APPROVAL_WAIT_STATES.expired);
      }
    }, TICK_MS);

    return () => clearInterval(timer);
  }, [wait.status, wait.expiresAt, finish]);

  useEffect(() => stop, [stop]);

  return { ...wait, secondsLeft, request, stop, reset: useCallback(() => finish(APPROVAL_WAIT_STATES.idle), [finish]) };
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { SIGN_IN_APPROVAL_PHONE_EVENTS } from '@services';
import { focusedEntryOf } from './sign-in-approval-flow';

export const APPROVAL_REQUEST_STATES = Object.freeze({
  choosing: 'choosing',
  chosen: 'chosen',
  sending: 'sending',
  approved: 'approved',
  wrongNumber: 'wrongNumber',
  denied: 'denied',
  expired: 'expired',
  answered: 'answered',
});

const STATUS_BAD_REQUEST = 400;
const STATUS_MISSING = 404;
const STATUS_CONFLICT = 409;
const RECONNECT_DELAY_MS = 5000;
const TICK_MS = 1000;

export const secondsUntil = (moment, now = Date.now()) =>
  Math.max(0, Math.round((new Date(moment?.$date || moment).getTime() - now) / 1000));

/** What a decision answered, as the screen tells it: approved, a wrong number, denied, or closed meanwhile. */
export function decisionOutcomeOf(answer, decision) {
  if (answer?.isCancelled) {
    return null;
  }

  if (answer?.success) {
    return decision === 'approve' ? APPROVAL_REQUEST_STATES.approved : APPROVAL_REQUEST_STATES.denied;
  }

  const status = Number(answer?.status) || 0;
  const outcomes = {
    [STATUS_BAD_REQUEST]: APPROVAL_REQUEST_STATES.wrongNumber,
    [STATUS_MISSING]: APPROVAL_REQUEST_STATES.answered,
    [STATUS_CONFLICT]: APPROVAL_REQUEST_STATES.answered,
  };

  return outcomes[status] || 'failed';
}

/**
 * The sign-in requests veripass.me must approve. It reads the ones waiting and keeps the stream of the
 * person open: a request arrives with three numbers (never which is right) and closes when it is
 * decided, expires or is cancelled. Denying asks for a recent proof (`guard`); approving asks for one
 * given for this request, by the way its button names (`approveGuard`).
 *
 * @param {Object} args.service A `SignInApprovalService` or a stand-in.
 * @param {Function} args.guard Runs a protected call, asking for a recent proof when needed.
 * @param {Function} [args.approveGuard] Runs the approval, asking for the proof its button names. `guard` when not given.
 * @param {string} [args.approvalId] A request to open as soon as it is read (a notification tapped).
 */
export function useSignInApprovalRequests({ service, guard, approveGuard = null, isEnabled = true, approvalId = null }) {
  const [requests, setRequests] = useState([]);
  const [openId, setOpenId] = useState(null);
  const [state, setState] = useState(APPROVAL_REQUEST_STATES.choosing);
  const [chosen, setChosen] = useState('');
  const [failure, setFailure] = useState(false);
  const [now, setNow] = useState(Date.now());
  const isAlive = useRef(true);
  const focusedId = useRef(null);

  const add = useCallback((request) => {
    if (!request?.id) {
      return;
    }

    setRequests((list) => [...list.filter((entry) => entry.id !== request.id), { ...request, received_at: Date.now() }]);
  }, []);

  const close = useCallback((id, status) => {
    setRequests((list) => list.map((entry) => (entry.id === id ? { ...entry, closed: status || 'closed' } : entry)));
  }, []);

  useEffect(() => {
    if (!isEnabled || !service) {
      return undefined;
    }

    isAlive.current = true;

    const controller = new AbortController();
    const onEvent = ({ name, data }) => {
      if (name === SIGN_IN_APPROVAL_PHONE_EVENTS.requested) {
        add(data);
      }

      if (name === SIGN_IN_APPROVAL_PHONE_EVENTS.closed) {
        close(data?.id, data?.status?.name || data?.status);
      }
    };

    (async () => {
      const pending = await service.get({ queryselector: 'pending' });

      (pending?.result?.items || []).forEach(add);

      while (!controller.signal.aborted) {
        await service.watchRequests({ signal: controller.signal, onEvent });

        if (!controller.signal.aborted) {
          await new Promise((resolve) => setTimeout(resolve, RECONNECT_DELAY_MS));
        }
      }
    })();

    return () => {
      isAlive.current = false;
      controller.abort();
    };
  }, [service, isEnabled, add, close]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);

    return () => clearInterval(timer);
  }, []);

  const live = requests.filter((entry) => !entry.closed && secondsUntil(entry.expires_at, now) > 0);
  const open = requests.find((entry) => entry.id === openId) || null;
  const isOpenExpired =
    Boolean(open) && (open.closed === 'expired' || (!open.closed && secondsUntil(open.expires_at, now) === 0));
  const isFinal = [
    APPROVAL_REQUEST_STATES.approved,
    APPROVAL_REQUEST_STATES.wrongNumber,
    APPROVAL_REQUEST_STATES.denied,
    APPROVAL_REQUEST_STATES.answered,
  ].includes(state);
  const shownState =
    !isFinal && isOpenExpired
      ? APPROVAL_REQUEST_STATES.expired
      : !isFinal && open?.closed
        ? APPROVAL_REQUEST_STATES.answered
        : state;

  const openRequest = useCallback((id) => {
    setOpenId(id);
    setChosen('');
    setFailure(false);
    setState(APPROVAL_REQUEST_STATES.choosing);
  }, []);

  // A request named by the host (a tapped notification) opens once, read by its id when it is not here.
  useEffect(() => {
    if (!isEnabled || !service || !approvalId || focusedId.current === approvalId) {
      return undefined;
    }

    let isCurrent = true;

    (async () => {
      const entry = focusedEntryOf(await service.get({ queryselector: 'id', search: approvalId }), approvalId);

      if (!isCurrent || !entry) {
        return;
      }

      focusedId.current = approvalId;

      setRequests((list) => [...list.filter((item) => item.id !== entry.id), { ...entry, received_at: Date.now() }]);
      openRequest(entry.id);
    })();

    return () => {
      isCurrent = false;
    };
  }, [service, isEnabled, approvalId, openRequest]);

  const dismiss = useCallback(() => {
    if (openId && isFinal) {
      setRequests((list) => list.filter((entry) => entry.id !== openId));
    }

    setOpenId(null);
  }, [openId, isFinal]);

  const choose = useCallback((number) => {
    setChosen(number);
    setFailure(false);
    setState(APPROVAL_REQUEST_STATES.chosen);
  }, []);

  const decide = useCallback(
    async (decision) => {
      if (!open) {
        return;
      }

      const before = state;

      setState(APPROVAL_REQUEST_STATES.sending);
      setFailure(false);

      const isApproval = decision === 'approve';
      const protect = isApproval ? approveGuard || guard : guard;
      const answer = await protect(() =>
        service.decide({ id: open.id, decision, number: isApproval ? Number(chosen) : undefined }),
      );
      const outcome = decisionOutcomeOf(answer, decision);

      if (!isAlive.current) {
        return;
      }

      if (!outcome || outcome === 'failed') {
        setState(before);
        setFailure(outcome === 'failed');
        return;
      }

      close(open.id, outcome);
      setState(outcome);
    },
    [open, state, guard, approveGuard, service, chosen, close],
  );

  return {
    requests: live,
    latest: live[live.length - 1] || null,
    open,
    state: shownState,
    chosen,
    failure,
    secondsLeft: open ? secondsUntil(open.expires_at, now) : 0,
    openRequest,
    dismiss,
    choose,
    approve: useCallback(() => decide('approve'), [decide]),
    deny: useCallback(() => decide('deny'), [decide]),
  };
}

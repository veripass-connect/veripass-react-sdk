import { useCallback, useMemo, useState } from 'react';

import { ACTION_OUTCOMES, readActionAnswer, sortSessions } from '../shared/security-flow';
import { useSecurityBase, useSecurityList } from '../shared/useSecurityBase.hook';

const IDLE = Object.freeze({ isConfirmingAll: false, busyId: null, isBusy: false, error: false });

/**
 * The open sessions of the signed-in person: the list, closing one and closing all of them, this
 * one included.
 *
 * @param {Object} args `services`, `apiKey`, `environment`, `proof` (see `useSecurityBase`).
 * @param {Function} [args.onChanged] Called once another session was closed.
 * @param {Function} [args.onSignedOut] Called once every session was closed: this one no longer works.
 */
export function useSecuritySessions({ onChanged = null, onSignedOut = null, ...args } = {}) {
  const { services, proofDialog } = useSecurityBase(args);
  const load = useCallback(() => services.sessionService.get({ queryselector: 'mine' }), [services]);
  const list = useSecurityList(load);
  const [action, setAction] = useState(IDLE);
  const sessions = useMemo(() => sortSessions(list.items), [list.items]);

  const closeOne = useCallback(
    async (session) => {
      setAction({ ...IDLE, busyId: session.id });

      const answer = await services.sessionService.close({ id: session.id });
      const isDone = readActionAnswer(answer).outcome === ACTION_OUTCOMES.done;

      setAction({ ...IDLE, error: !isDone });

      if (!isDone) {
        return;
      }

      await list.reload();
      onChanged?.();
    },
    [services, list, onChanged],
  );

  const askCloseAll = useCallback(() => setAction({ ...IDLE, isConfirmingAll: true }), []);
  const cancelCloseAll = useCallback(() => setAction(IDLE), []);

  const closeAll = useCallback(async () => {
    setAction((current) => ({ ...current, isBusy: true, error: false }));

    const answer = await services.sessionService.close({ all: true });

    if (readActionAnswer(answer).outcome !== ACTION_OUTCOMES.done) {
      setAction((current) => ({ ...current, isBusy: false, error: true }));
      return;
    }

    setAction(IDLE);
    onSignedOut?.();
  }, [services, onSignedOut]);

  return {
    state: list.state,
    sessions,
    current: sessions.find((session) => session.isCurrent) || null,
    action,
    closeOne,
    askCloseAll,
    cancelCloseAll,
    closeAll,
    reload: list.reload,
    proofDialog,
  };
}

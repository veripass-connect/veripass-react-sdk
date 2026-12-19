import { useCallback, useMemo, useState } from 'react';

import { ACTION_OUTCOMES, readActionAnswer, readConnectedApplication } from '../shared/security-flow';
import { useSecurityBase, useSecurityList } from '../shared/useSecurityBase.hook';

const CLOSED = Object.freeze({ target: null, isBusy: false, error: false });

/**
 * The applications the signed-in person allowed to act with their account, and disconnecting one:
 * its tokens stop working at once.
 *
 * @param {Object} args `services`, `apiKey`, `environment`, `proof` (see `useSecurityBase`).
 * @param {Function} [args.onChanged] Called once an application was disconnected.
 */
export function useSecurityConnectedApps({ onChanged = null, ...args } = {}) {
  const { services, guard, proofDialog } = useSecurityBase(args);
  const load = useCallback(() => services.connectedApplicationService.get({ queryselector: 'mine' }), [services]);
  const list = useSecurityList(load);
  const [dialog, setDialog] = useState(CLOSED);
  const applications = useMemo(() => list.items.map(readConnectedApplication), [list.items]);

  const close = useCallback(() => setDialog(CLOSED), []);
  const openDisconnect = useCallback((application) => setDialog({ ...CLOSED, target: application }), []);

  const disconnect = useCallback(async () => {
    const target = dialog.target;

    if (!target) {
      return;
    }

    setDialog((current) => ({ ...current, isBusy: true, error: false }));

    const answer = await guard(() => services.connectedApplicationService.remove({ id: target.id }));

    if (answer?.isCancelled) {
      setDialog((current) => ({ ...current, isBusy: false }));
      return;
    }

    if (readActionAnswer(answer).outcome !== ACTION_OUTCOMES.done) {
      setDialog((current) => ({ ...current, isBusy: false, error: true }));
      return;
    }

    setDialog(CLOSED);
    await list.reload();
    onChanged?.();
  }, [services, guard, list, dialog.target, onChanged]);

  return { state: list.state, applications, dialog, openDisconnect, disconnect, close, reload: list.reload, proofDialog };
}

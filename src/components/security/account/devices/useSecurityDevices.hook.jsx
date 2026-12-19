import { useCallback, useMemo, useState } from 'react';

import { ACTION_OUTCOMES, readActionAnswer, readDevice } from '../shared/security-flow';
import { useSecurityBase, useSecurityList } from '../shared/useSecurityBase.hook';

/**
 * The browsers Veripass remembers of the signed-in person, and forgetting one.
 *
 * @param {Object} args `services`, `apiKey`, `environment`, `proof` (see `useSecurityBase`).
 * @param {Function} [args.onChanged] Called once a device was forgotten.
 */
export function useSecurityDevices({ onChanged = null, ...args } = {}) {
  const { services, proofDialog } = useSecurityBase(args);
  const load = useCallback(() => services.knownDeviceService.get({ queryselector: 'mine' }), [services]);
  const list = useSecurityList(load);
  const [action, setAction] = useState({ busyId: null, error: false });
  const devices = useMemo(
    () =>
      list.items
        .map(readDevice)
        .sort(
          (left, right) => Number(right.isCurrent) - Number(left.isCurrent) || (right.lastSeenAt || 0) - (left.lastSeenAt || 0),
        ),
    [list.items],
  );

  const forget = useCallback(
    async (device) => {
      setAction({ busyId: device.id, error: false });

      const answer = await services.knownDeviceService.remove({ id: device.id });
      const isDone = readActionAnswer(answer).outcome === ACTION_OUTCOMES.done;

      setAction({ busyId: null, error: !isDone });

      if (!isDone) {
        return;
      }

      await list.reload();
      onChanged?.();
    },
    [services, list, onChanged],
  );

  return { state: list.state, devices, action, forget, reload: list.reload, proofDialog };
}

import { useCallback, useEffect, useRef, useState } from 'react';

import { ACTION_OUTCOMES, LIST_STATES, readActionAnswer } from '../shared/security-flow';
import { useSecurityBase } from '../shared/useSecurityBase.hook';

export const RECOVERY_VIEWS = Object.freeze({ confirm: 'confirm', codes: 'codes' });

const CLOSED = Object.freeze({ view: null, codes: [], isBusy: false, error: false });
const EMPTY = Object.freeze({ remaining: 0, total: 0 });

/**
 * The recovery codes of the signed-in person: how many are left and a new batch, which retires the
 * previous one and is shown once. Generating asks for a recent proof.
 *
 * @param {Object} args `services`, `apiKey`, `environment`, `proof` (see `useSecurityBase`).
 * @param {Function} [args.onChanged] Called once a new batch was generated.
 */
export function useSecurityRecoveryCodes({ onChanged = null, ...args } = {}) {
  const { services, guard, proofDialog } = useSecurityBase(args);
  const [count, setCount] = useState({ state: LIST_STATES.loading, ...EMPTY });
  const [dialog, setDialog] = useState(CLOSED);
  const isAlive = useRef(true);

  const reload = useCallback(async () => {
    const answer = await services.recoveryCodeService.get({ queryselector: 'mine' });

    if (!isAlive.current) {
      return;
    }

    if (!answer?.success || !answer.result) {
      setCount((current) => ({ ...current, state: LIST_STATES.failed }));
      return;
    }

    setCount({
      state: LIST_STATES.ready,
      remaining: Number(answer.result.remaining) || 0,
      total: Number(answer.result.total) || 0,
    });
  }, [services]);

  useEffect(() => {
    isAlive.current = true;
    reload();

    return () => {
      isAlive.current = false;
    };
  }, [reload]);

  const close = useCallback(() => setDialog(CLOSED), []);
  const openConfirm = useCallback(() => setDialog({ ...CLOSED, view: RECOVERY_VIEWS.confirm }), []);

  const generate = useCallback(async () => {
    setDialog((current) => ({ ...current, isBusy: true, error: false }));

    const answer = await guard(() => services.recoveryCodeService.create({}));

    if (answer?.isCancelled) {
      setDialog((current) => ({ ...current, isBusy: false }));
      return;
    }

    const read = readActionAnswer(answer);
    const codes = Array.isArray(read.result?.codes) ? read.result.codes : [];

    if (read.outcome !== ACTION_OUTCOMES.done || !codes.length) {
      setDialog((current) => ({ ...current, isBusy: false, error: true }));
      return;
    }

    setDialog({ ...CLOSED, view: RECOVERY_VIEWS.codes, codes });
    await reload();
    onChanged?.();
  }, [services, guard, reload, onChanged]);

  return { ...count, dialog, openConfirm, generate, close, reload, proofDialog };
}

import { useCallback, useState } from 'react';

import { ACTION_OUTCOMES, readActionAnswer } from '../shared/security-flow';
import { useSecurityBase } from '../shared/useSecurityBase.hook';

export const PASSWORD_ERRORS = Object.freeze({ weak: 'weak', limited: 'limited', failed: 'failed' });

const CLOSED = Object.freeze({ isOpen: false, isBusy: false, error: null });

/**
 * The person changes their own password. The service asks for a recent proof and closes their
 * other sessions.
 *
 * @param {Object} args `services`, `apiKey`, `environment`, `proof` (see `useSecurityBase`).
 * @param {Function} [args.onChanged] Called once the password changed.
 */
export function useSecurityPassword({ onChanged = null, ...args } = {}) {
  const { services, guard, proofDialog } = useSecurityBase(args);
  const [dialog, setDialog] = useState(CLOSED);

  const open = useCallback(() => setDialog({ ...CLOSED, isOpen: true }), []);
  const close = useCallback(() => setDialog(CLOSED), []);

  const save = useCallback(
    async (password) => {
      setDialog((current) => ({ ...current, isBusy: true, error: null }));

      const answer = await guard(() => services.accountSecurityService.changePassword({ password }));

      if (answer?.isCancelled) {
        setDialog((current) => ({ ...current, isBusy: false }));
        return false;
      }

      const { outcome } = readActionAnswer(answer);

      if (outcome === ACTION_OUTCOMES.done) {
        setDialog(CLOSED);
        onChanged?.();
        return true;
      }

      const error =
        outcome === ACTION_OUTCOMES.refused
          ? PASSWORD_ERRORS.weak
          : outcome === ACTION_OUTCOMES.limited
            ? PASSWORD_ERRORS.limited
            : PASSWORD_ERRORS.failed;

      setDialog((current) => ({ ...current, isBusy: false, error }));
      return false;
    },
    [services, guard, onChanged],
  );

  return { dialog, open, close, save, proofDialog };
}

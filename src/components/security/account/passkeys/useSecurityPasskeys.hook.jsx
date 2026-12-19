import { useCallback, useMemo, useState } from 'react';

import { ACTION_OUTCOMES, readActionAnswer, readPasskey } from '../shared/security-flow';
import { useSecurityBase, useSecurityList } from '../shared/useSecurityBase.hook';

export const PASSKEY_VIEWS = Object.freeze({ name: 'name', waiting: 'waiting', failed: 'failed', remove: 'remove' });

const CLOSED = Object.freeze({ view: null, label: '', reason: null, target: null, isBusy: false, error: false });

/**
 * The passkeys of the signed-in person: the list, adding one on this device and removing one.
 * Adding and removing ask for a recent proof.
 *
 * @param {Object} args `services`, `apiKey`, `environment`, `proof` (see `useSecurityBase`).
 * @param {Function} [args.onChanged] Called with `'added'` or `'removed'` once the list changed.
 */
export function useSecurityPasskeys({ onChanged = null, ...args } = {}) {
  const { services, guard, proofDialog } = useSecurityBase(args);
  const load = useCallback(() => services.passkeyService.get({ queryselector: 'mine' }), [services]);
  const list = useSecurityList(load);
  const [dialog, setDialog] = useState(CLOSED);
  const passkeys = useMemo(() => list.items.map(readPasskey), [list.items]);
  const isSupported = services.webauthn.isPasskeySupported();

  const close = useCallback(() => setDialog(CLOSED), []);
  const openAdd = useCallback(() => setDialog({ ...CLOSED, view: PASSKEY_VIEWS.name }), []);
  const openRemove = useCallback((passkey) => setDialog({ ...CLOSED, view: PASSKEY_VIEWS.remove, target: passkey }), []);

  const add = useCallback(
    async (label) => {
      setDialog({ ...CLOSED, view: PASSKEY_VIEWS.waiting, label });

      const started = await guard(() => services.passkeyService.startRegistration());

      if (started?.isCancelled) {
        setDialog({ ...CLOSED, view: PASSKEY_VIEWS.name, label });
        return;
      }

      if (!started?.success || !started.result?.options) {
        setDialog({ ...CLOSED, view: PASSKEY_VIEWS.failed, label, reason: 'failed' });
        return;
      }

      const created = await services.webauthn.createPasskey(started.result.options);

      if (!created.success) {
        setDialog({ ...CLOSED, view: PASSKEY_VIEWS.failed, label, reason: created.reason });
        return;
      }

      const finished = await services.passkeyService.finishRegistration({
        ceremony_id: started.result.ceremony_id,
        response: created.response,
        label,
      });

      if (!finished?.success) {
        setDialog({ ...CLOSED, view: PASSKEY_VIEWS.failed, label, reason: 'failed' });
        return;
      }

      setDialog(CLOSED);
      await list.reload();
      onChanged?.('added');
    },
    [services, guard, list, onChanged],
  );

  const remove = useCallback(async () => {
    const target = dialog.target;

    if (!target) {
      return;
    }

    setDialog((current) => ({ ...current, isBusy: true, error: false }));

    const answer = await guard(() => services.passkeyService.remove({ id: target.id }));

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
    onChanged?.('removed');
  }, [services, guard, list, dialog.target, onChanged]);

  return {
    state: list.state,
    passkeys,
    isSupported,
    dialog,
    openAdd,
    openRemove,
    add,
    remove,
    close,
    reload: list.reload,
    proofDialog,
  };
}

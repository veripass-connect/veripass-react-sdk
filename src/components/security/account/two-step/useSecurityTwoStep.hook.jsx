import { useCallback, useMemo, useState } from 'react';

import { ACTION_OUTCOMES, FACTOR_KINDS, readActionAnswer, readAuthenticatorSetup, readFactor } from '../shared/security-flow';
import { useSecurityBase, useSecurityList } from '../shared/useSecurityBase.hook';

export const TWO_STEP_VIEWS = Object.freeze({
  choose: 'choose',
  authenticator: 'authenticator',
  phone: 'phone',
  sent: 'sent',
  remove: 'remove',
  codes: 'codes',
});

export const TWO_STEP_ERRORS = Object.freeze({ wrong: 'wrong', limit: 'limit', limited: 'limited', failed: 'failed' });

const STATUS_LIMIT = 409;
const CLOSED = Object.freeze({
  view: null,
  kind: null,
  factorId: null,
  setup: null,
  challengeId: null,
  destination: '',
  target: null,
  codes: [],
  isFirst: false,
  isBusy: false,
  error: null,
});

const errorOf = (answer) => {
  const { outcome } = readActionAnswer(answer);

  if (Number(answer?.status) === STATUS_LIMIT) {
    return TWO_STEP_ERRORS.limit;
  }

  return outcome === ACTION_OUTCOMES.limited ? TWO_STEP_ERRORS.limited : TWO_STEP_ERRORS.failed;
};

/**
 * The second step of the signed-in person: their methods, adding one (authenticator app, code by
 * email, code by text message) and removing one. Adding and removing ask for a recent proof, and
 * the service closes the other sessions. The first method answers the recovery codes, once.
 *
 * @param {Object} args `services`, `apiKey`, `environment`, `proof` (see `useSecurityBase`).
 * @param {Function} [args.onChanged] Called with `{ change: 'added' | 'removed', kind, isFirst }`.
 */
export function useSecurityTwoStep({ onChanged = null, ...args } = {}) {
  const { services, guard, proofDialog } = useSecurityBase(args);
  const load = useCallback(() => services.factorService.get({ queryselector: 'mine' }), [services]);
  const list = useSecurityList(load);
  const [dialog, setDialog] = useState(CLOSED);
  const factors = useMemo(() => list.items.map(readFactor), [list.items]);
  const isFirst = factors.length === 0;

  const close = useCallback(() => setDialog(CLOSED), []);
  const openChoose = useCallback(() => setDialog({ ...CLOSED, view: TWO_STEP_VIEWS.choose }), []);
  const openRemove = useCallback((factor) => setDialog({ ...CLOSED, view: TWO_STEP_VIEWS.remove, target: factor }), []);

  const enrol = useCallback(
    async ({ kind, phoneNumber = '', from }) => {
      setDialog((current) => ({ ...current, isBusy: true, error: null }));

      const answer = await guard(() =>
        services.factorService.create(kind === FACTOR_KINDS.phone ? { kind, phone_number: phoneNumber } : { kind }),
      );

      if (answer?.isCancelled) {
        setDialog((current) => ({ ...current, isBusy: false }));
        return;
      }

      if (!answer?.success || !answer.result?.id) {
        setDialog((current) => ({ ...CLOSED, view: current.view || from, kind: current.kind, error: errorOf(answer) }));
        return;
      }

      if (kind === FACTOR_KINDS.authenticator) {
        const setup = readAuthenticatorSetup(answer.result);

        setDialog(
          setup
            ? { ...CLOSED, view: TWO_STEP_VIEWS.authenticator, kind, factorId: setup.id, setup, isFirst }
            : { ...CLOSED, view: from, error: TWO_STEP_ERRORS.failed },
        );
        return;
      }

      setDialog({
        ...CLOSED,
        view: TWO_STEP_VIEWS.sent,
        kind,
        factorId: answer.result.id,
        challengeId: answer.result.challenge_id || null,
        destination: answer.result.destination_hint || phoneNumber,
        isFirst,
      });
    },
    [services, guard, isFirst],
  );

  /** "Turn on": straight to the authenticator app, the method the panel recommends. */
  const activate = useCallback(() => {
    setDialog({ ...CLOSED, isBusy: true });
    enrol({ kind: FACTOR_KINDS.authenticator, from: TWO_STEP_VIEWS.choose });
  }, [enrol]);

  const choose = useCallback(
    (kind) => {
      if (kind === FACTOR_KINDS.phone) {
        setDialog({ ...CLOSED, view: TWO_STEP_VIEWS.phone, kind });
        return;
      }

      enrol({ kind, from: TWO_STEP_VIEWS.choose });
    },
    [enrol],
  );

  const sendToPhone = useCallback(
    (phoneNumber) => enrol({ kind: FACTOR_KINDS.phone, phoneNumber, from: TWO_STEP_VIEWS.phone }),
    [enrol],
  );

  const confirm = useCallback(
    async (code) => {
      setDialog((current) => ({ ...current, isBusy: true, error: null }));

      const answer = await services.factorService.confirm({
        id: dialog.factorId,
        code,
        ...(dialog.challengeId ? { challenge_id: dialog.challengeId } : {}),
      });
      const read = readActionAnswer(answer);

      if (read.outcome !== ACTION_OUTCOMES.done) {
        const error = [ACTION_OUTCOMES.refused, ACTION_OUTCOMES.wrong].includes(read.outcome)
          ? TWO_STEP_ERRORS.wrong
          : errorOf(answer);

        setDialog((current) => ({ ...current, isBusy: false, error }));
        return;
      }

      const codes = Array.isArray(read.result?.recovery_codes) ? read.result.recovery_codes : [];

      setDialog(codes.length ? { ...CLOSED, view: TWO_STEP_VIEWS.codes, kind: dialog.kind, codes, isFirst: true } : CLOSED);
      await list.reload();
      onChanged?.({ change: 'added', kind: dialog.kind, isFirst: dialog.isFirst });
    },
    [services, list, dialog.factorId, dialog.challengeId, dialog.kind, dialog.isFirst, onChanged],
  );

  const remove = useCallback(async () => {
    const target = dialog.target;

    if (!target) {
      return;
    }

    setDialog((current) => ({ ...current, isBusy: true, error: null }));

    const answer = await guard(() => services.factorService.remove({ id: target.id }));

    if (answer?.isCancelled) {
      setDialog((current) => ({ ...current, isBusy: false }));
      return;
    }

    if (readActionAnswer(answer).outcome !== ACTION_OUTCOMES.done) {
      setDialog((current) => ({ ...current, isBusy: false, error: errorOf(answer) }));
      return;
    }

    setDialog(CLOSED);
    await list.reload();
    onChanged?.({ change: 'removed', kind: target.kind, isFirst: false });
  }, [services, guard, list, dialog.target, onChanged]);

  return {
    state: list.state,
    factors,
    recoveryCodesRemaining: Number(list.extra.recovery_codes_remaining) || 0,
    dialog,
    activate,
    openChoose,
    choose,
    sendToPhone,
    confirm,
    openRemove,
    remove,
    close,
    reload: list.reload,
    proofDialog,
  };
}

import { useCallback, useRef, useState } from 'react';
import {
  ACTION_OUTCOMES,
  LIST_STATES,
  PROOF_METHODS,
  isPasswordProof,
  isSentProof,
  needsProof,
  proofMethodsOf,
  readActionAnswer,
  readList,
} from '../shared/security-flow';

export const PROOF_VIEWS = Object.freeze({ choose: 'choose', code: 'code' });
export const PROOF_ERRORS = Object.freeze({
  wrong: 'wrong',
  passkey: 'passkey',
  send: 'send',
  limited: 'limited',
  failed: 'failed',
});

const CLOSED = Object.freeze({ isOpen: false, view: PROOF_VIEWS.choose, method: null, challengeId: null, error: null });

/**
 * The ways the person proves it is them again, in the order the dialog offers them (a passkey this
 * device can use first, then the authenticator app, the codes, the recovery code last), or `ok: false`
 * when they could not be read.
 *
 * @param {Object} services What `useSecurityServices` answers.
 * @returns {Promise<{ ok: boolean, items: Array<{ method: string, factorId?: string, hint?: string }> }>}
 */
export async function loadProofMethodsOf(services) {
  const [factors, passkeys] = await Promise.all([
    services.factorService.get({ queryselector: 'mine' }),
    services.passkeyService.get({ queryselector: 'mine' }),
  ]);
  const factorList = readList(factors);
  const passkeyList = readList(passkeys);

  if (!factorList.ok || !passkeyList.ok) {
    return { ok: false, items: [] };
  }

  return {
    ok: true,
    items: proofMethodsOf({
      factors: factorList.items,
      passkeyCount: passkeyList.items.length,
      recoveryCodesRemaining: Number(factorList.extra.recovery_codes_remaining) || 0,
      canUsePasskey: services.webauthn.isPasskeySupported(),
      passwordProof: factorList.extra.password_proof,
    }),
  };
}

/**
 * "Confirm it is you": what a sensitive action asks when the last proof of the person is old.
 * `guard(action)` runs the action; if the service asks for a proof it opens the dialog, and when
 * the person proves who they are it runs the action again. A person who closes the dialog gets
 * `{ success: false, isCancelled: true }` and nothing changes. `guardWith(action, entry)` does the
 * same but asks only the way `entry` names, at once: the one a button already said it would ask.
 *
 * @param {Object} args
 * @param {Object} args.services What `useSecurityServices` answers.
 */
export function useSecurityProof({ services }) {
  const [state, setState] = useState(CLOSED);
  const [methods, setMethods] = useState({ state: LIST_STATES.loading, items: [] });
  const [isBusy, setIsBusy] = useState(false);
  const settle = useRef(null);

  const finish = useCallback((isProved) => {
    setState(CLOSED);
    setIsBusy(false);
    settle.current?.(isProved);
    settle.current = null;
  }, []);

  const loadMethods = useCallback(async () => {
    setMethods({ state: LIST_STATES.loading, items: [] });

    const { ok, items } = await loadProofMethodsOf(services);

    if (!ok) {
      setMethods({ state: LIST_STATES.failed, items: [] });
      return;
    }

    const only = items.length === 1 ? items[0] : null;

    setMethods({ state: LIST_STATES.ready, items });

    // One way that asks for nothing but typing: the person goes straight to it.
    if (only && (isPasswordProof(only.method) || only.method === PROOF_METHODS.authenticator)) {
      setState((current) => (current.isOpen ? { ...current, view: PROOF_VIEWS.code, method: only } : current));
    }
  }, [services]);

  const ask = useCallback(() => {
    setState({ ...CLOSED, isOpen: true });
    loadMethods();

    return new Promise((resolve) => {
      settle.current = resolve;
    });
  }, [loadMethods]);

  const guard = useCallback(
    async (action) => {
      const first = await action();

      if (!needsProof(first)) {
        return first;
      }

      const isProved = await ask();

      return isProved ? action() : { success: false, isCancelled: true };
    },
    [ask],
  );

  const readProof = useCallback(
    (answer, wrongError = PROOF_ERRORS.wrong) => {
      const { outcome } = readActionAnswer(answer);

      setIsBusy(false);

      if (outcome === ACTION_OUTCOMES.done) {
        finish(true);
        return;
      }

      const error =
        outcome === ACTION_OUTCOMES.limited
          ? PROOF_ERRORS.limited
          : [ACTION_OUTCOMES.wrong, ACTION_OUTCOMES.refused].includes(outcome)
            ? wrongError
            : PROOF_ERRORS.failed;

      setState((current) => ({ ...current, error }));
    },
    [finish],
  );

  const provePasskey = useCallback(async () => {
    setIsBusy(true);
    setState((current) => ({ ...current, error: null }));

    const started = await services.authService.startPasskeyAuthentication();
    const asked = started?.success ? await services.webauthn.getPasskey(started.result?.options) : { success: false };

    if (!asked.success) {
      setIsBusy(false);
      setState((current) => ({ ...current, error: PROOF_ERRORS.passkey }));
      return;
    }

    readProof(
      await services.sessionService.stepUp({
        method: PROOF_METHODS.passkey,
        ceremony_id: started.result.ceremony_id,
        response: asked.response,
      }),
      PROOF_ERRORS.passkey,
    );
  }, [services, readProof]);

  const choose = useCallback(
    async (entry) => {
      if (entry.method === PROOF_METHODS.passkey) {
        provePasskey();
        return;
      }

      if (!isSentProof(entry.method)) {
        setState((current) => ({ ...current, view: PROOF_VIEWS.code, method: entry, challengeId: null, error: null }));
        return;
      }

      setIsBusy(true);

      const sent = await services.sessionService.sendStepUpCode({ method: entry.method, factor_id: entry.factorId });

      setIsBusy(false);

      if (!sent?.success || !sent.result?.challenge_id) {
        setState((current) => ({ ...current, error: PROOF_ERRORS.send }));
        return;
      }

      setState((current) => ({
        ...current,
        view: PROOF_VIEWS.code,
        method: entry,
        challengeId: sent.result.challenge_id,
        error: null,
      }));
    },
    [services, provePasskey],
  );

  const prove = useCallback(
    async (typed) => {
      const method = state.method?.method;

      if (!method || !typed) {
        return;
      }

      setIsBusy(true);
      setState((current) => ({ ...current, error: null }));

      const proof = isPasswordProof(method)
        ? { password: typed }
        : isSentProof(method)
          ? { challenge_id: state.challengeId, code: typed }
          : { code: typed };

      readProof(await services.sessionService.stepUp({ method, ...proof }));
    },
    [services, state.method, state.challengeId, readProof],
  );

  // The dialog opens on the one way named and offers no other: a passkey asks the device at once.
  const askWith = useCallback(
    (entry) => {
      setState({ ...CLOSED, isOpen: true });
      setMethods({ state: LIST_STATES.ready, items: [entry] });
      choose(entry);

      return new Promise((resolve) => {
        settle.current = resolve;
      });
    },
    [choose],
  );

  const guardWith = useCallback(
    async (action, entry) => {
      if (!entry?.method) {
        return guard(action);
      }

      const first = await action();

      if (!needsProof(first)) {
        return first;
      }

      const isProved = await askWith(entry);

      return isProved ? action() : { success: false, isCancelled: true };
    },
    [guard, askWith],
  );

  const back = useCallback(
    () => setState((current) => ({ ...current, view: PROOF_VIEWS.choose, method: null, error: null })),
    [],
  );
  const cancel = useCallback(() => finish(false), [finish]);

  return {
    guard,
    guardWith,
    dialog: { ...state, methods, isBusy, choose, prove, back, cancel, retry: loadMethods },
  };
}

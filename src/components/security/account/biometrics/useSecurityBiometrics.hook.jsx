import { useCallback, useEffect, useState } from 'react';
import { useIsAlive, useVerificationBase } from '@components/identity/person-verification/shared/useVerificationBase.hook';
import { LOAD_STATES, readBiometrics } from '@components/identity/person-verification/shared/verification-flow';

import { ACTION_OUTCOMES, readActionAnswer } from '../shared/security-flow';

const NOTHING = Object.freeze({ state: LOAD_STATES.loading, isOffered: false, face: null, voice: null });
const IDLE = Object.freeze({ modality: '', isBusy: false, hasFailed: false });

/**
 * The face and the voice the signed-in person enrolled, and erasing them. Erasing asks the person
 * to confirm it is them first.
 *
 * @param {Object} args `services`, `apiKey`, `environment`, `proof` (see `useVerificationBase`).
 * @param {Function} [args.onChanged] Called with `{ modality, change }` once a template was erased or enrolled.
 * @returns `{ state, isOffered, face, voice, erasing, askErase, confirmErase, cancelErase, enrolledNow, reload, services, guard, proofDialog }`.
 */
export function useSecurityBiometrics({ onChanged = null, ...args } = {}) {
  const { services, guard, proofDialog } = useVerificationBase(args);
  const [enrolled, setEnrolled] = useState(NOTHING);
  const [erasing, setErasing] = useState(IDLE);
  const isAlive = useIsAlive();

  const reload = useCallback(async () => {
    const read = readBiometrics(await services.biometricService.get({ queryselector: 'mine' }));

    if (!isAlive.current) {
      return;
    }

    setEnrolled((current) =>
      read.ok
        ? { state: LOAD_STATES.ready, isOffered: read.isOffered, face: read.face, voice: read.voice }
        : { ...current, state: LOAD_STATES.failed },
    );
  }, [services, isAlive]);

  useEffect(() => {
    reload();
  }, [reload]);

  const askErase = useCallback((modality) => setErasing({ ...IDLE, modality }), []);
  const cancelErase = useCallback(() => setErasing(IDLE), []);

  const confirmErase = useCallback(async () => {
    const { modality } = erasing;

    setErasing({ modality, isBusy: true, hasFailed: false });

    const answer = await guard(() => services.biometricService.remove({ modality }));

    if (!isAlive.current) {
      return;
    }

    if (answer?.isCancelled) {
      setErasing({ modality, isBusy: false, hasFailed: false });
      return;
    }

    if (readActionAnswer(answer).outcome !== ACTION_OUTCOMES.done) {
      setErasing({ modality, isBusy: false, hasFailed: true });
      return;
    }

    setErasing(IDLE);
    await reload();
    onChanged?.({ modality, change: 'erased' });
  }, [erasing, guard, services, isAlive, reload, onChanged]);

  const enrolledNow = useCallback(
    async (modality) => {
      await reload();
      onChanged?.({ modality, change: 'enrolled' });
    },
    [reload, onChanged],
  );

  return {
    ...enrolled,
    erasing,
    askErase,
    confirmErase,
    cancelErase,
    enrolledNow,
    reload,
    services,
    guard,
    proofDialog,
  };
}

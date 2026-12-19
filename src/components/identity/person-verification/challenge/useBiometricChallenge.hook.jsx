import { useCallback, useRef } from 'react';

import { useFaceCapture } from '../face/useFaceCapture.hook';
import { MODALITIES } from '../shared/verification-flow';
import { useVoiceCapture } from '../voice/useVoiceCapture.hook';

/**
 * A challenge that confirms a sensitive action with something the person already enrolled: their
 * face or their voice. The host learns the id of the challenge that passed and hands it to its own
 * service, which is the one that trusts it.
 *
 * @param {Object} args
 * @param {Object} args.services What `useVerificationServices` answers.
 * @param {string} [args.modality='face'] `face` or `voice`.
 * @param {string} [args.locale] Language the challenge is written in.
 * @param {Object} [args.media] Stand-in of the camera and the microphone (tests, stories).
 * @param {Function} [args.poseDetector] A model of poses of the host. See `useFaceCapture`.
 * @param {number} [args.holdMilliseconds] How long each position is held without a `poseDetector`.
 * @param {Function} [args.onPassed] Called with `{ challengeId, modality }`.
 * @returns `{ modality, face, voice, begin }`: what `useFaceCapture` and `useVoiceCapture` answer, and `begin()`, which starts the one asked for once.
 */
export function useBiometricChallenge({
  services,
  modality = MODALITIES.face,
  locale = undefined,
  media = null,
  poseDetector = null,
  holdMilliseconds = undefined,
  onPassed = null,
}) {
  const hasBegun = useRef(false);
  const startOf = (asked) => () => services.biometricService.startChallenge({ modality: asked, locale });
  const passedOf = (asked) => (passed) => onPassed?.({ ...passed, modality: asked });

  const face = useFaceCapture({
    media,
    poseDetector,
    holdMilliseconds,
    needsConsent: false,
    start: startOf(MODALITIES.face),
    complete: ({ challengeId, frames }) => services.biometricService.completeFace({ challenge_id: challengeId, frames }),
    onPassed: passedOf(MODALITIES.face),
  });
  const voice = useVoiceCapture({
    media,
    needsConsent: false,
    isRecordingAtOnce: true,
    start: startOf(MODALITIES.voice),
    complete: ({ challengeId, recordings }) => services.biometricService.completeVoice({ challenge_id: challengeId, recordings }),
    onPassed: passedOf(MODALITIES.voice),
  });
  const beginFace = face.begin;
  const beginVoice = voice.begin;

  /** Starts the challenge once, also when React mounts the dialog twice while developing. */
  const begin = useCallback(() => {
    if (hasBegun.current) {
      return;
    }

    hasBegun.current = true;

    if (modality === MODALITIES.voice) {
      beginVoice();
      return;
    }

    beginFace();
  }, [modality, beginFace, beginVoice]);

  return { modality, face, voice, begin };
}

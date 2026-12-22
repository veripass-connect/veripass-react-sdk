import React, { useEffect } from 'react';
import CheckOutlinedIcon from '@mui/icons-material/CheckOutlined';
import MicNoneOutlinedIcon from '@mui/icons-material/MicNoneOutlined';
import VideocamOutlinedIcon from '@mui/icons-material/VideocamOutlined';

import { AccessMark, AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { SecurityButton } from '@components/security/account/shared/elements/VeripassSecurityElements.component';

import { FaceCaptureStage, isFaceRetryPhase, isFaceStagePhase } from '../face/VeripassFaceCapture.component';
import { FACE_PHASES } from '../face/useFaceCapture.hook';
import {
  VerificationAsk,
  VerificationCentered,
  VerificationLine,
  VerificationPanel,
  VerificationShell,
  VerificationWaiting,
} from '../shared/elements/VeripassVerificationElements.component';
import { useVerificationEvents, useVerificationLook, useVerificationServices } from '../shared/useVerificationBase.hook';
import { MODALITIES, VERIFICATION_EVENTS } from '../shared/verification-flow';
import { VoiceCaptureStage, isVoiceTalkingPhase } from '../voice/VeripassVoiceEnrolment.component';
import { VOICE_PHASES } from '../voice/useVoiceCapture.hook';
import { useBiometricChallenge } from './useBiometricChallenge.hook';

const CHALLENGE_WIDTH = 480;
const CHALLENGE_HEIGHT = 580;
const FACE_CAMERA_PHASES = [FACE_PHASES.noCamera, FACE_PHASES.denied];
const VOICE_MICROPHONE_PHASES = [VOICE_PHASES.noMicrophone, VOICE_PHASES.denied];

const FaceChallenge = ({ state, reason, copy, colors, onCancel, onUseOther }) => {
  const { phase } = state;
  const canRetry = isFaceRetryPhase(phase) || FACE_CAMERA_PHASES.includes(phase);

  return (
    <VerificationPanel
      title={copy.challenge.faceTitle}
      lead={reason}
      copy={copy}
      colors={colors}
      actions={
        <>
          {onUseOther && (
            <SecurityButton colors={colors} onClick={onUseOther}>
              {copy.challenge.otherMethod}
            </SecurityButton>
          )}
          {onCancel && (
            <SecurityButton colors={colors} onClick={onCancel}>
              {copy.common.cancel}
            </SecurityButton>
          )}
          {canRetry && (
            <SecurityButton kind="main" colors={colors} onClick={FACE_CAMERA_PHASES.includes(phase) ? state.begin : state.retry}>
              {copy.common.retry}
            </SecurityButton>
          )}
        </>
      }
    >
      {phase === FACE_PHASES.before && (
        <VerificationCentered>
          <VerificationWaiting label={copy.challenge.starting} colors={colors} />
        </VerificationCentered>
      )}
      {isFaceStagePhase(phase) && (
        <FaceCaptureStage
          state={state}
          copy={copy}
          colors={colors}
          passed={{ title: copy.challenge.passedTitle, sub: copy.challenge.passedSub }}
        />
      )}
      {phase === FACE_PHASES.spent && <AccessNotice tone="error">{copy.challenge.spentFace}</AccessNotice>}
      {phase === FACE_PHASES.off && <AccessNotice tone="warn">{copy.challenge.faceOff}</AccessNotice>}
      {phase === FACE_PHASES.noCamera && <AccessNotice tone="warn">{copy.face.noCameraTitle}</AccessNotice>}
      {phase === FACE_PHASES.denied && (
        <>
          <AccessNotice tone="warn">{copy.face.deniedTitle}</AccessNotice>
          <VerificationLine
            as="div"
            icon={VideocamOutlinedIcon}
            title={copy.face.allowTitle}
            summary={copy.face.allowSummary}
            copy={copy}
            colors={colors}
          />
        </>
      )}
    </VerificationPanel>
  );
};

const VoiceChallenge = ({ state, reason, copy, colors, onSkip }) => {
  const { phase } = state;
  const isRetrying = phase === VOICE_PHASES.ready && Boolean(state.trouble.kind);

  return (
    <VerificationPanel
      title={copy.challenge.voiceTitle}
      lead={reason}
      copy={copy}
      colors={colors}
      actions={
        <>
          {onSkip && (
            <SecurityButton colors={colors} onClick={onSkip}>
              {copy.challenge.skip}
            </SecurityButton>
          )}
          {phase === VOICE_PHASES.recording && (
            <SecurityButton kind="main" colors={colors} onClick={state.finish}>
              {copy.voice.finish}
            </SecurityButton>
          )}
          {isRetrying && (
            <SecurityButton
              kind="main"
              colors={colors}
              lead={<MicNoneOutlinedIcon sx={{ fontSize: 16 }} />}
              onClick={state.record}
            >
              {copy.voice.recordAgain}
            </SecurityButton>
          )}
          {VOICE_MICROPHONE_PHASES.includes(phase) && (
            <SecurityButton kind="main" colors={colors} onClick={state.begin}>
              {copy.common.retry}
            </SecurityButton>
          )}
        </>
      }
    >
      {(phase === VOICE_PHASES.before || phase === VOICE_PHASES.opening) && (
        <VerificationCentered>
          <VerificationWaiting label={copy.challenge.starting} colors={colors} />
        </VerificationCentered>
      )}
      {isVoiceTalkingPhase(phase) && <VoiceCaptureStage state={state} copy={copy} colors={colors} hasCount={false} />}
      {phase === VOICE_PHASES.passed && (
        <VerificationCentered>
          <AccessMark tone="done" glyph={CheckOutlinedIcon} />
          <VerificationAsk title={copy.challenge.passedTitle} sub={copy.challenge.passedSub} colors={colors} />
        </VerificationCentered>
      )}
      {phase === VOICE_PHASES.spent && <AccessNotice tone="error">{copy.challenge.spentVoice}</AccessNotice>}
      {phase === VOICE_PHASES.off && <AccessNotice tone="warn">{copy.challenge.voiceOff}</AccessNotice>}
      {phase === VOICE_PHASES.noMicrophone && <AccessNotice tone="warn">{copy.voice.noMicrophoneTitle}</AccessNotice>}
      {phase === VOICE_PHASES.denied && <AccessNotice tone="warn">{copy.voice.deniedTitle}</AccessNotice>}
    </VerificationPanel>
  );
};

/** Mounted only while the challenge is on screen: closing it lets go of the camera and the microphone. */
const Challenge = ({ look, services, modality, reason, locale, media, poseDetector, holdMilliseconds, handlers }) => {
  const { copy, colors } = look;
  const emit = useVerificationEvents(handlers.onEvent);
  const state = useBiometricChallenge({
    services,
    modality,
    locale,
    media,
    poseDetector,
    holdMilliseconds,
    onPassed: (passed) => {
      emit(VERIFICATION_EVENTS.challengePassed, { challenge_id: passed.challengeId, modality: passed.modality });
      handlers.onPassed?.(passed);
    },
  });
  const { begin } = state;
  const isSpent = state.face.phase === FACE_PHASES.spent || state.voice.phase === VOICE_PHASES.spent;

  useEffect(() => {
    begin();
  }, [begin]);

  useEffect(() => {
    if (isSpent) {
      emit(VERIFICATION_EVENTS.challengeFailed, { modality });
    }
  }, [isSpent, emit, modality]);

  return modality === MODALITIES.voice ? (
    <VoiceChallenge state={state.voice} reason={reason} copy={copy} colors={colors} onSkip={handlers.onSkip} />
  ) : (
    <FaceChallenge
      state={state.face}
      reason={reason}
      copy={copy}
      colors={colors}
      onCancel={handlers.onCancel}
      onUseOther={handlers.onUseOther}
    />
  );
};

/**
 * Asks the signed-in person to confirm a sensitive action with their face or with their voice.
 * It starts by itself. `onPassed` receives the id of the challenge that passed: the host hands it
 * to its own service, which is the one that asks Veripass whether it passed.
 *
 * With `isOpen` it is a dialog; without it, it is drawn in the flow of the page.
 *
 * @component
 * @param {Object} props
 * @param {boolean} [props.isOpen] Whether the dialog is open. Leave it out to draw the piece in the page.
 * @param {string} [props.modality='face'] `face` or `voice`.
 * @param {string} [props.reason] The sentence under the title: who asks and what for.
 * @param {Object} [props.ui] `{ theme, copy }`.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {Object} [props.media] Stand-in of the camera and the microphone (tests, stories).
 * @param {Function} [props.poseDetector] A model of poses of the host. See `useFaceCapture`.
 * @param {number} [props.holdMilliseconds] How long each position is held without a `poseDetector`.
 * @param {string} [props.apiKey] Key of the product, when its services ask for one.
 * @param {string} [props.environment] Environment of the services.
 * @param {Function} [props.onPassed] Called with `{ challengeId, modality }`.
 * @param {Function} [props.onCancel] Called when the person cancels or closes.
 * @param {Function} [props.onUseOther] A face: adds "Use another method".
 * @param {Function} [props.onSkip] A voice: adds "Skip". A voice is never the only proof.
 * @param {Function} [props.onEvent] Called with `{ action, namespace, payload }` when the challenge passes or runs out of tries.
 */
export const VeripassBiometricChallenge = ({
  isOpen = null,
  modality = MODALITIES.face,
  reason = '',
  ui = null,
  locale = 'en',
  media = null,
  poseDetector = null,
  holdMilliseconds = undefined,
  onPassed = null,
  onCancel = null,
  onUseOther = null,
  onSkip = null,
  onEvent = null,
  ...args
}) => {
  const look = useVerificationLook({ ui, locale });
  const services = useVerificationServices(args);

  return (
    <VerificationShell isOpen={isOpen} onClose={onCancel} width={CHALLENGE_WIDTH} height={CHALLENGE_HEIGHT} colors={look.colors}>
      <Challenge
        look={look}
        services={services}
        modality={modality}
        reason={reason}
        locale={locale}
        media={media}
        poseDetector={poseDetector}
        holdMilliseconds={holdMilliseconds}
        handlers={{ onPassed, onCancel, onUseOther, onSkip, onEvent }}
      />
    </VerificationShell>
  );
};

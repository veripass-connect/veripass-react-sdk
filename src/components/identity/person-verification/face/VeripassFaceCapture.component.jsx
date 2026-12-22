import React, { useId } from 'react';
import { Box } from '@mui/material';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import SmartphoneOutlinedIcon from '@mui/icons-material/SmartphoneOutlined';
import VideocamOutlinedIcon from '@mui/icons-material/VideocamOutlined';
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined';
import WbSunnyOutlinedIcon from '@mui/icons-material/WbSunnyOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessCheckbox, AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { VeripassSecurityProof } from '@components/security/account/proof/VeripassSecurityProof.component';
import { SecurityButton, SecurityFailure } from '@components/security/account/shared/elements/VeripassSecurityElements.component';

import {
  FRAME_KINDS,
  FaceRing,
  VerificationAction,
  VerificationAsk,
  VerificationCentered,
  VerificationHelper,
  VerificationInline,
  VerificationLine,
  VerificationLines,
  VerificationPanel,
  VerificationSmall,
  VerificationWaiting,
  useVerificationFrame,
} from '../shared/elements/VeripassVerificationElements.component';
import { useVerificationBase, useVerificationEvents, useVerificationLook } from '../shared/useVerificationBase.hook';
import { VERIFICATION_EVENTS, clockOf, ringMarksOf } from '../shared/verification-flow';
import { FACE_PHASES, useFaceCapture } from './useFaceCapture.hook';

const RING_BEFORE = 200;
const RING_CAPTURE = 240;
const RING_PAGE = 260;
const IDLE_MARKS = ringMarksOf();

/** The phases in which the ring, what it asks and the time left are on screen. */
const STAGE_PHASES = [
  FACE_PHASES.opening,
  FACE_PHASES.capturing,
  FACE_PHASES.checking,
  FACE_PHASES.passed,
  FACE_PHASES.failed,
  FACE_PHASES.expired,
  FACE_PHASES.unavailable,
  FACE_PHASES.error,
  FACE_PHASES.limited,
];
const RETRY_PHASES = [FACE_PHASES.failed, FACE_PHASES.expired, FACE_PHASES.unavailable, FACE_PHASES.error, FACE_PHASES.limited];

export const isFaceStagePhase = (phase) => STAGE_PHASES.includes(phase);
export const isFaceRetryPhase = (phase) => RETRY_PHASES.includes(phase);

function askOf({ state, copy, hasDocument }) {
  const texts = copy.face;
  const asks = {
    [FACE_PHASES.opening]: { title: texts.opening, sub: '' },
    [FACE_PHASES.capturing]: texts.asks[state.position] || texts.asks.center,
    [FACE_PHASES.checking]: { title: texts.checkingTitle, sub: texts.checkingSub },
    [FACE_PHASES.passed]: { title: texts.doneAsk, sub: hasDocument ? texts.doneSub : texts.doneSubPlain },
    [FACE_PHASES.failed]: texts.reasons[state.failure.reason] || texts.reasons.fallback,
    [FACE_PHASES.expired]: { title: texts.expiredTitle, sub: texts.expiredSub },
    [FACE_PHASES.unavailable]: { title: texts.unavailableTitle, sub: texts.unavailableSub },
    [FACE_PHASES.error]: { title: texts.errorTitle, sub: texts.errorSub },
    [FACE_PHASES.limited]: { title: texts.reasons.fallback.title, sub: copy.common.tooMany },
  };

  return asks[state.phase] || asks[FACE_PHASES.opening];
}

export const attemptsTextOf = (attemptsLeft, copy) =>
  attemptsLeft === 1 ? copy.common.attemptLeft : fill(copy.common.attemptsLeft, { count: attemptsLeft });

/**
 * The ring around the face, what it asks for right now, what must be corrected and the time left.
 * `state` is what `useFaceCapture` answers. It is the part a host keeps when it draws its own screen.
 */
export const FaceCaptureStage = ({ state, copy, colors, hasDocument = false, passed = null }) => {
  const frame = useVerificationFrame();
  const ask = (state.phase === FACE_PHASES.passed && passed) || askOf({ state, copy, hasDocument });
  const isCapturing = state.phase === FACE_PHASES.capturing;

  return (
    <VerificationCentered>
      <FaceRing
        marks={state.marks}
        size={frame.kind === FRAME_KINDS.page ? RING_PAGE : RING_CAPTURE}
        turn={isCapturing ? state.position : ''}
        isDone={state.phase === FACE_PHASES.passed}
        isFailed={state.phase === FACE_PHASES.failed}
        hasVideo={state.hasVideo}
        videoRef={state.videoRef}
        label={copy.face.ring}
        videoLabel={copy.face.video}
        colors={colors}
      />
      <VerificationAsk title={ask.title} sub={ask.sub} colors={colors} />
      {state.phase === FACE_PHASES.checking && <VerificationWaiting label={copy.face.checkingSub} colors={colors} />}
      {isCapturing && state.help && (
        <VerificationHelper tone="warn" icon={WarningAmberOutlinedIcon} colors={colors}>
          {copy.face.helps[state.help]}
        </VerificationHelper>
      )}
      {isCapturing && state.secondsLeft > 0 && (
        <VerificationSmall colors={colors} align="center">
          {fill(copy.common.timeLeft, { time: clockOf(state.secondsLeft) })}
        </VerificationSmall>
      )}
      {state.phase === FACE_PHASES.failed && state.failure.attemptsLeft > 0 && (
        <VerificationSmall colors={colors} align="center">
          {attemptsTextOf(state.failure.attemptsLeft, copy)}
        </VerificationSmall>
      )}
    </VerificationCentered>
  );
};

/** The line that offers to continue on a phone, where there is a camera. */
const PhoneOffer = ({ phone, summary, copy, colors }) => (
  <>
    <VerificationLine
      as="div"
      icon={SmartphoneOutlinedIcon}
      title={copy.handoff.rowTitle}
      summary={summary}
      copy={copy}
      colors={colors}
      action={
        <SecurityButton kind="main" colors={colors} onClick={phone.onCreate} isBusy={phone.isBusy}>
          {copy.handoff.create}
        </SecurityButton>
      }
    />
    {phone.notice && <AccessNotice tone="warn">{phone.notice}</AccessNotice>}
  </>
);

function headingOf({ state, copy, subtitle }) {
  const texts = copy.face;
  const headings = {
    [FACE_PHASES.passed]: { title: texts.doneTitle, lead: subtitle },
    [FACE_PHASES.spent]: { title: texts.spentTitle, lead: texts.spentLead },
    [FACE_PHASES.noCamera]: { title: texts.noCameraTitle, lead: texts.noCameraLead },
    [FACE_PHASES.denied]: { title: texts.deniedTitle, lead: texts.deniedLead },
    [FACE_PHASES.before]: { title: texts.title, lead: subtitle || texts.lead },
    [FACE_PHASES.off]: { title: texts.title, lead: subtitle || texts.lead },
  };

  return headings[state.phase] || { title: texts.title, lead: subtitle };
}

/**
 * The step of the face, as one screen that changes with what happens: what to expect, the capture,
 * the result and what to do when there is no camera. `state` is what `useFaceCapture` answers.
 *
 * `phone` adds the way out through a second device: `{ onCreate, isBusy, notice }`.
 * `subtitle` replaces the sentence under the title ("Step 3 of 4" on the page of a phone).
 * `onRetryLoad` says the verification could not be read after a face and asks again with it.
 */
export const FaceCaptureStep = ({
  state,
  copy,
  colors,
  progress = null,
  subtitle = '',
  hasDocument = false,
  phone = null,
  onBack = null,
  onDone = null,
  onExit = null,
  onRetryLoad = null,
}) => {
  const consentId = useId();
  const { phase } = state;
  const heading = headingOf({ state, copy, subtitle });
  const back = onBack && (
    <SecurityButton colors={colors} onClick={onBack}>
      {copy.common.back}
    </SecurityButton>
  );
  const cancel = (
    <SecurityButton colors={colors} onClick={state.cancel}>
      {copy.common.cancel}
    </SecurityButton>
  );
  const actionsOf = () => {
    if (phase === FACE_PHASES.before) {
      return (
        <>
          {back}
          <VerificationAction
            kind="main"
            colors={colors}
            onClick={state.begin}
            disabled={!state.hasConsent}
            why={copy.face.startWhy}
          >
            {copy.common.start}
          </VerificationAction>
        </>
      );
    }

    if (phase === FACE_PHASES.passed) {
      return (
        onDone && (
          <SecurityButton kind="main" colors={colors} onClick={onDone}>
            {copy.common.continue}
          </SecurityButton>
        )
      );
    }

    if (phase === FACE_PHASES.spent) {
      return (
        <>
          {onExit && (
            <SecurityButton colors={colors} onClick={onExit}>
              {copy.common.exit}
            </SecurityButton>
          )}
          <SecurityButton kind="main" colors={colors} onClick={state.retry}>
            {copy.face.restart}
          </SecurityButton>
        </>
      );
    }

    if (phase === FACE_PHASES.noCamera) {
      return (
        <>
          {back}
          <SecurityButton colors={colors} onClick={state.begin}>
            {copy.face.findCamera}
          </SecurityButton>
        </>
      );
    }

    if (phase === FACE_PHASES.denied) {
      return (
        <>
          {back}
          <SecurityButton kind="main" colors={colors} onClick={state.begin}>
            {copy.common.retry}
          </SecurityButton>
        </>
      );
    }

    if (phase === FACE_PHASES.off || phase === FACE_PHASES.gone) {
      return back;
    }

    return (
      <>
        {cancel}
        {isFaceRetryPhase(phase) && (
          <SecurityButton kind="main" colors={colors} onClick={state.retry}>
            {copy.common.retry}
          </SecurityButton>
        )}
      </>
    );
  };

  return (
    <VerificationPanel
      title={heading.title}
      lead={heading.lead}
      progress={progress}
      copy={copy}
      colors={colors}
      actions={actionsOf()}
    >
      {onRetryLoad && (
        <SecurityFailure message={copy.common.loadFailed} retryLabel={copy.common.retry} onRetry={onRetryLoad} colors={colors} />
      )}
      {phase === FACE_PHASES.before && (
        <>
          <Box className="veripass-d-flex veripass-justify-content-center">
            <FaceRing marks={IDLE_MARKS} size={RING_BEFORE} label={copy.face.ring} colors={colors} />
          </Box>
          <VerificationLines>
            <VerificationLine
              icon={WbSunnyOutlinedIcon}
              title={copy.face.lightTitle}
              summary={copy.face.lightSummary}
              copy={copy}
              colors={colors}
            />
            <VerificationLine
              icon={PersonOutlineOutlinedIcon}
              title={copy.face.aloneTitle}
              summary={copy.face.aloneSummary}
              copy={copy}
              colors={colors}
            />
          </VerificationLines>
          <AccessCheckbox id={consentId} checked={state.hasConsent} onChange={state.setHasConsent} colors={colors}>
            {copy.face.consent}
          </AccessCheckbox>
          <VerificationSmall colors={colors}>{copy.face.note}</VerificationSmall>
        </>
      )}
      {isFaceStagePhase(phase) && <FaceCaptureStage state={state} copy={copy} colors={colors} hasDocument={hasDocument} />}
      {phase === FACE_PHASES.spent && <AccessNotice tone="warn">{copy.face.spentNotice}</AccessNotice>}
      {phase === FACE_PHASES.off && <AccessNotice tone="info">{copy.face.notOffered}</AccessNotice>}
      {phase === FACE_PHASES.denied && (
        <VerificationLine
          as="div"
          icon={VideocamOutlinedIcon}
          title={copy.face.allowTitle}
          summary={copy.face.allowSummary}
          copy={copy}
          colors={colors}
        />
      )}
      {phone && phase === FACE_PHASES.noCamera && (
        <PhoneOffer phone={phone} summary={copy.handoff.rowSummary} copy={copy} colors={colors} />
      )}
      {phone && phase === FACE_PHASES.denied && (
        <PhoneOffer phone={phone} summary={copy.handoff.rowSummaryDenied} copy={copy} colors={colors} />
      )}
    </VerificationPanel>
  );
};

/**
 * Enrols the face of the signed-in person, on its own: what to expect, the turns of the head in
 * front of the camera and what the service decided. It asks the person to confirm it is them
 * before it starts.
 *
 * @component
 * @param {Object} props
 * @param {Object} [props.ui] `{ theme, copy }`.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {Object} [props.media] Stand-in of the camera (tests, stories).
 * @param {Function} [props.poseDetector] A model of poses of the host. See `useFaceCapture`.
 * @param {number} [props.holdMilliseconds] How long each position is held without a `poseDetector`.
 * @param {string} [props.apiKey] Key of the product, when its services ask for one.
 * @param {string} [props.environment] Environment of the services.
 * @param {Function} [props.onEvent] Called with `{ action, namespace, payload }` when the face was enrolled.
 * @param {Function} [props.onDone] Called when the person continues after the face was enrolled.
 */
export const VeripassFaceCapture = ({
  ui = null,
  locale = 'en',
  media = null,
  poseDetector = null,
  holdMilliseconds = undefined,
  onEvent = null,
  onDone = null,
  ...args
}) => {
  const look = useVerificationLook({ ui, locale });
  const base = useVerificationBase(args);
  const emit = useVerificationEvents(onEvent);
  const state = useFaceCapture({
    services: base.services,
    guard: base.guard,
    locale,
    media,
    poseDetector,
    holdMilliseconds,
    onPassed: () => emit(VERIFICATION_EVENTS.faceEnrolled),
  });

  return (
    <VerificationInline colors={look.colors}>
      <FaceCaptureStep state={state} copy={look.copy} colors={look.colors} onDone={onDone} />
      {base.proofDialog && <VeripassSecurityProof proof={base.proofDialog} copy={look.proofCopy} colors={look.colors} />}
    </VerificationInline>
  );
};

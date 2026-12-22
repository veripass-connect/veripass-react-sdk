import React from 'react';

import '@styles/bootstrap-namespaced.css';
import '@styles/fonts.css';

import { VeripassSecurityProof } from '@components/security/account/proof/VeripassSecurityProof.component';
import { SecurityFailure } from '@components/security/account/shared/elements/VeripassSecurityElements.component';

import {
  PersonVerificationIntro,
  PersonVerificationResult,
  PersonVerificationSend,
} from './assistant/PersonVerificationViews.component';
import { PersonVerificationDataStep } from './data/VeripassPersonVerificationData.component';
import { usePersonVerificationData } from './data/usePersonVerificationData.hook';
import { PersonVerificationDocumentStep } from './document/VeripassPersonVerificationDocument.component';
import { usePersonVerificationDocument } from './document/usePersonVerificationDocument.hook';
import { FaceCaptureStep } from './face/VeripassFaceCapture.component';
import { useFaceCapture } from './face/useFaceCapture.hook';
import { PersonVerificationHandoffStep, handoffNoticeOf } from './handoff/VeripassPersonVerificationHandoff.component';
import { usePersonVerificationHandoff } from './handoff/usePersonVerificationHandoff.hook';
import {
  VerificationCentered,
  VerificationPanel,
  VerificationShell,
  VerificationWaiting,
} from './shared/elements/VeripassVerificationElements.component';
import { useVerificationEvents, useVerificationLook } from './shared/useVerificationBase.hook';
import { ASSISTANT_VIEWS, LOAD_STATES, PART_STATES, PROGRESS_OF_VIEW, VERIFICATION_EVENTS } from './shared/verification-flow';
import { usePersonVerification } from './usePersonVerification.hook';

const DataView = ({ assistant, look }) => {
  const state = usePersonVerificationData({
    services: assistant.services,
    status: assistant.status,
    locale: look.locale,
    onStatus: assistant.applyStatus,
    onSaved: assistant.dataSaved,
  });

  return (
    <PersonVerificationDataStep
      state={state}
      copy={look.copy}
      colors={look.colors}
      progress={PROGRESS_OF_VIEW[ASSISTANT_VIEWS.data]}
      onBack={assistant.status?.hasCase ? null : () => assistant.go(ASSISTANT_VIEWS.intro)}
    />
  );
};

const DocumentView = ({ assistant, look, media }) => {
  const state = usePersonVerificationDocument({
    services: assistant.services,
    status: assistant.status,
    media,
    onStatus: assistant.applyStatus,
    onUnavailable: assistant.documentUnavailable,
  });

  return (
    <PersonVerificationDocumentStep
      state={state}
      status={assistant.status}
      copy={look.copy}
      colors={look.colors}
      locale={look.locale}
      progress={PROGRESS_OF_VIEW[ASSISTANT_VIEWS.document]}
      onBack={() => assistant.go(ASSISTANT_VIEWS.data)}
      onContinue={assistant.documentRead}
      onFixData={() => assistant.go(ASSISTANT_VIEWS.data)}
    />
  );
};

const FaceView = ({ assistant, look, capture }) => {
  const { copy, colors } = look;
  const progress = PROGRESS_OF_VIEW[ASSISTANT_VIEWS.face];
  const face = useFaceCapture({
    services: assistant.services,
    guard: assistant.guard,
    locale: look.locale,
    media: capture.media,
    poseDetector: capture.poseDetector,
    holdMilliseconds: capture.holdMilliseconds,
    onPassed: assistant.faceEnrolled,
    onUnavailable: assistant.faceUnavailable,
  });
  const handoff = usePersonVerificationHandoff({
    services: assistant.services,
    guard: assistant.guard,
    continueUrl: capture.continueUrl,
    pollMilliseconds: capture.pollMilliseconds,
    onCreated: () => assistant.emit(VERIFICATION_EVENTS.handoffCreated),
    onFinished: () => assistant.emit(VERIFICATION_EVENTS.handoffFinished),
  });

  if (handoff.isActive) {
    return (
      <PersonVerificationHandoffStep
        state={handoff}
        copy={copy}
        colors={colors}
        progress={progress}
        onContinue={assistant.faceDone}
      />
    );
  }

  return (
    <FaceCaptureStep
      state={face}
      copy={copy}
      colors={colors}
      progress={progress}
      hasDocument={assistant.parts.document === PART_STATES.done}
      phone={{ onCreate: handoff.create, isBusy: handoff.isBusy, notice: handoffNoticeOf(handoff.notice, copy) }}
      onBack={assistant.backFromFace}
      onDone={assistant.faceDone}
      onExit={assistant.close}
      onRetryLoad={assistant.isFaceCheckFailed ? assistant.faceDone : null}
    />
  );
};

/** Mounted only while the assistant is on screen: a dialog that is closed asks nothing and holds no camera. */
const Assistant = ({ look, capture, ...args }) => {
  const { copy, colors } = look;
  const assistant = usePersonVerification(args);
  const leave = assistant.close;

  return (
    <>
      {assistant.state === LOAD_STATES.failed && !assistant.view && (
        <VerificationPanel title={copy.intro.title} copy={copy} colors={colors}>
          <SecurityFailure
            message={copy.common.loadFailed}
            retryLabel={copy.common.retry}
            onRetry={assistant.reload}
            colors={colors}
          />
        </VerificationPanel>
      )}
      {assistant.state !== LOAD_STATES.failed && !assistant.view && (
        <VerificationPanel title={copy.intro.title} copy={copy} colors={colors}>
          <VerificationCentered>
            <VerificationWaiting label={copy.common.loading} colors={colors} />
          </VerificationCentered>
        </VerificationPanel>
      )}
      {assistant.view === ASSISTANT_VIEWS.intro && (
        <PersonVerificationIntro copy={copy} colors={colors} onStart={assistant.start} onLeave={leave} />
      )}
      {assistant.view === ASSISTANT_VIEWS.data && <DataView assistant={assistant} look={look} />}
      {assistant.view === ASSISTANT_VIEWS.document && <DocumentView assistant={assistant} look={look} media={capture.media} />}
      {assistant.view === ASSISTANT_VIEWS.face && (
        <FaceView key={assistant.faceRound} assistant={assistant} look={look} capture={capture} />
      )}
      {assistant.view === ASSISTANT_VIEWS.send && (
        <PersonVerificationSend
          status={assistant.status}
          parts={assistant.parts}
          sending={assistant.sending}
          copy={copy}
          colors={colors}
          onBack={() => assistant.go(ASSISTANT_VIEWS.data)}
          onSend={assistant.submit}
        />
      )}
      {assistant.view === ASSISTANT_VIEWS.result && (
        <PersonVerificationResult
          kind={assistant.resultKind}
          status={assistant.status}
          parts={assistant.parts}
          copy={copy}
          colors={colors}
          onResume={assistant.resume}
          onLeave={leave}
        />
      )}
      {assistant.proofDialog && <VeripassSecurityProof proof={assistant.proofDialog} copy={look.proofCopy} colors={colors} />}
    </>
  );
};

/**
 * The assistant that verifies the identity of the signed-in person: their data, their document,
 * their face and the result, said as it is. Where a document cannot be read or a face enrolled,
 * it ends in "identified", never in "verified".
 *
 * With `isOpen` it is a dialog whose size does not change between steps; without it, it is drawn
 * in the flow of the page.
 *
 * @component
 * @param {Object} props
 * @param {boolean} [props.isOpen] Whether the dialog is open. Leave it out to draw the assistant in the page.
 * @param {Function} [props.onClose] Called when the person leaves. Without it the assistant offers no way out of its own.
 * @param {Function} [props.onFinished] Called with `{ level, isVerified }` once the case was sent and decided.
 * @param {Object} [props.ui] `{ theme, copy }`. `theme.brandPrimary` is the colour of the host; the default is `#101C42`.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {string} [props.continueUrl] Page of the host that mounts `VeripassPersonVerificationPhone`, for the step handed to a phone.
 * @param {number} [props.pollMilliseconds] How often the state of the link of the phone is asked.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {Object} [props.media] Stand-in of the camera and the files (tests, stories).
 * @param {Function} [props.poseDetector] A model of poses of the host. See `useFaceCapture`.
 * @param {number} [props.holdMilliseconds] How long each position is held without a `poseDetector`.
 * @param {string} [props.apiKey] Key of the product, when its services ask for one.
 * @param {string} [props.environment] Environment of the services.
 * @param {Object} [props.proof] `{ guard }` of a host that already has a "Confirm it is you".
 * @param {Function} [props.onEvent] Called with `{ action, namespace, payload }` at each step that ends.
 */
export const VeripassPersonVerification = ({
  isOpen = null,
  onClose = null,
  ui = null,
  locale = 'en',
  continueUrl = '',
  pollMilliseconds = undefined,
  media = null,
  poseDetector = null,
  holdMilliseconds = undefined,
  ...args
}) => {
  const look = useVerificationLook({ ui, locale });
  const emit = useVerificationEvents(args.onEvent);
  const leave = () => {
    emit(VERIFICATION_EVENTS.closed);
    onClose?.();
  };

  return (
    <VerificationShell isOpen={isOpen} onClose={leave} colors={look.colors}>
      <Assistant
        look={look}
        capture={{ media, poseDetector, holdMilliseconds, continueUrl, pollMilliseconds }}
        onClose={onClose ? leave : null}
        {...args}
      />
    </VerificationShell>
  );
};

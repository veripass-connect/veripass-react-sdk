import React, { useId } from 'react';
import { Box } from '@mui/material';
import CheckOutlinedIcon from '@mui/icons-material/CheckOutlined';
import ErrorOutlineOutlinedIcon from '@mui/icons-material/ErrorOutlineOutlined';
import GraphicEqOutlinedIcon from '@mui/icons-material/GraphicEqOutlined';
import MicNoneOutlinedIcon from '@mui/icons-material/MicNoneOutlined';
import VolumeOffOutlinedIcon from '@mui/icons-material/VolumeOffOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import {
  AccessCheckbox,
  AccessMark,
  AccessNotice,
} from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { VeripassSecurityProof } from '@components/security/account/proof/VeripassSecurityProof.component';
import { SecurityButton } from '@components/security/account/shared/elements/VeripassSecurityElements.component';

import { attemptsTextOf } from '../face/VeripassFaceCapture.component';
import {
  VerificationAction,
  VerificationCentered,
  VerificationHelper,
  VerificationLine,
  VerificationPanel,
  VerificationShell,
  VerificationSmall,
  VerificationWaiting,
  VoiceWave,
} from '../shared/elements/VeripassVerificationElements.component';
import { useVerificationBase, useVerificationEvents, useVerificationLook } from '../shared/useVerificationBase.hook';
import { VERIFICATION_EVENTS } from '../shared/verification-flow';
import { VOICE_PHASES, VOICE_TROUBLES, useVoiceCapture } from './useVoiceCapture.hook';
import { TYPE_WEIGHTS } from '@constants/compact-look';

const VOICE_HEIGHT = 520;
const TALKING = [VOICE_PHASES.ready, VOICE_PHASES.recording, VOICE_PHASES.checking];

export const isVoiceTalkingPhase = (phase) => TALKING.includes(phase);

function troubleTextOf({ trouble, copy }) {
  const texts = {
    [VOICE_TROUBLES.rejected]: copy.voice.reasons[trouble.reason] || copy.voice.reasons.fallback,
    [VOICE_TROUBLES.tooLong]: copy.voice.tooLong,
    [VOICE_TROUBLES.silent]: copy.voice.silent,
    [VOICE_TROUBLES.expired]: copy.voice.expired,
    [VOICE_TROUBLES.unavailable]: copy.voice.unavailable,
    [VOICE_TROUBLES.limited]: copy.common.tooMany,
    [VOICE_TROUBLES.error]: copy.voice.error,
  };

  return texts[trouble.kind] || '';
}

/**
 * The phrase to say, the wave of what is heard and the sentence under it. `state` is what
 * `useVoiceCapture` answers. It is the part a host keeps when it draws its own screen.
 */
export const VoiceCaptureStage = ({ state, copy, colors, hasCount = true }) => {
  const trouble = troubleTextOf({ trouble: state.trouble, copy });
  const isRecording = state.phase === VOICE_PHASES.recording;

  return (
    <VerificationCentered>
      {hasCount && state.phraseCount > 1 && (
        <VerificationSmall colors={colors} align="center">
          {fill(copy.voice.count, { current: state.phraseIndex + 1, total: state.phraseCount })}
        </VerificationSmall>
      )}
      <Box
        component="p"
        aria-live="polite"
        sx={{
          margin: 0,
          fontSize: 30,
          lineHeight: '38px',
          fontWeight: TYPE_WEIGHTS.title,
          color: colors.ink,
          overflowWrap: 'anywhere',
        }}
      >
        {state.phrase}
      </Box>
      <VoiceWave bars={state.bars} label={copy.voice.wave} colors={colors} />
      {state.phase === VOICE_PHASES.checking && <VerificationWaiting label={copy.voice.checking} colors={colors} />}
      {isRecording && (
        <VerificationHelper icon={GraphicEqOutlinedIcon} colors={colors}>
          {copy.voice.listening}
        </VerificationHelper>
      )}
      {state.phase === VOICE_PHASES.ready && !trouble && (
        <VerificationHelper icon={MicNoneOutlinedIcon} colors={colors}>
          {copy.voice.idle}
        </VerificationHelper>
      )}
      {state.phase === VOICE_PHASES.ready && trouble && (
        <VerificationHelper tone="bad" icon={ErrorOutlineOutlinedIcon} colors={colors} role="alert">
          {trouble}
        </VerificationHelper>
      )}
      {state.phase === VOICE_PHASES.ready && state.trouble.attemptsLeft > 0 && (
        <VerificationSmall colors={colors} align="center">
          {attemptsTextOf(state.trouble.attemptsLeft, copy)}
        </VerificationSmall>
      )}
    </VerificationCentered>
  );
};

function headingOf({ phase, copy }) {
  const texts = copy.voice;
  const headings = {
    [VOICE_PHASES.before]: { title: texts.title, lead: texts.beforeLead },
    [VOICE_PHASES.passed]: { title: texts.doneTitle, lead: texts.doneLead },
    [VOICE_PHASES.spent]: { title: texts.spentTitle, lead: texts.spentLead },
    [VOICE_PHASES.noMicrophone]: { title: texts.noMicrophoneTitle, lead: texts.noMicrophoneLead },
    [VOICE_PHASES.denied]: { title: texts.deniedTitle, lead: texts.deniedLead },
  };

  return headings[phase] || { title: texts.title, lead: texts.lead };
}

/**
 * Enrolling a voice, as one screen that changes with what happens: what to expect, each phrase,
 * the result and what to do without a microphone. `state` is what `useVoiceCapture` answers.
 */
export const VoiceCaptureStep = ({ state, copy, colors, onCancel = null, onDone = null }) => {
  const consentId = useId();
  const { phase } = state;
  const heading = headingOf({ phase, copy });
  const microphone = <MicNoneOutlinedIcon sx={{ fontSize: 16 }} />;
  const cancel = (
    <SecurityButton
      colors={colors}
      onClick={() => {
        state.cancel();
        onCancel?.();
      }}
    >
      {copy.common.cancel}
    </SecurityButton>
  );
  const actionsOf = () => {
    if (phase === VOICE_PHASES.before) {
      return (
        <>
          {cancel}
          <VerificationAction
            kind="main"
            colors={colors}
            onClick={state.begin}
            disabled={!state.hasConsent}
            why={copy.voice.startWhy}
          >
            {copy.common.start}
          </VerificationAction>
        </>
      );
    }

    if (phase === VOICE_PHASES.passed || phase === VOICE_PHASES.spent || phase === VOICE_PHASES.off) {
      return (
        onDone && (
          <SecurityButton kind={phase === VOICE_PHASES.passed ? 'main' : 'plain'} colors={colors} onClick={onDone}>
            {phase === VOICE_PHASES.passed ? copy.common.done : copy.common.close}
          </SecurityButton>
        )
      );
    }

    if (phase === VOICE_PHASES.noMicrophone || phase === VOICE_PHASES.denied) {
      return (
        <>
          {cancel}
          <SecurityButton kind="main" colors={colors} onClick={state.begin}>
            {copy.common.retry}
          </SecurityButton>
        </>
      );
    }

    if (phase === VOICE_PHASES.recording) {
      return (
        <>
          {cancel}
          <SecurityButton kind="main" colors={colors} onClick={state.finish}>
            {copy.voice.finish}
          </SecurityButton>
        </>
      );
    }

    return (
      <>
        {cancel}
        <SecurityButton
          kind="main"
          colors={colors}
          lead={microphone}
          onClick={state.record}
          disabled={phase !== VOICE_PHASES.ready}
        >
          {state.trouble.kind ? copy.voice.recordAgain : copy.voice.record}
        </SecurityButton>
      </>
    );
  };

  return (
    <VerificationPanel title={heading.title} lead={heading.lead} copy={copy} colors={colors} actions={actionsOf()}>
      {phase === VOICE_PHASES.before && (
        <>
          <VerificationLine
            as="div"
            icon={VolumeOffOutlinedIcon}
            title={copy.voice.quietTitle}
            summary={copy.voice.quietSummary}
            copy={copy}
            colors={colors}
          />
          <AccessCheckbox id={consentId} checked={state.hasConsent} onChange={state.setHasConsent} colors={colors}>
            {copy.voice.consent}
          </AccessCheckbox>
        </>
      )}
      {phase === VOICE_PHASES.opening && (
        <VerificationCentered>
          <VerificationWaiting label={copy.common.loading} colors={colors} />
        </VerificationCentered>
      )}
      {isVoiceTalkingPhase(phase) && <VoiceCaptureStage state={state} copy={copy} colors={colors} />}
      {phase === VOICE_PHASES.passed && (
        <VerificationCentered>
          <AccessMark tone="done" glyph={CheckOutlinedIcon} />
        </VerificationCentered>
      )}
      {phase === VOICE_PHASES.off && <AccessNotice tone="info">{copy.voice.notOffered}</AccessNotice>}
      {phase === VOICE_PHASES.denied && (
        <VerificationLine
          as="div"
          icon={MicNoneOutlinedIcon}
          title={copy.voice.allowTitle}
          summary={copy.voice.allowSummary}
          copy={copy}
          colors={colors}
        />
      )}
    </VerificationPanel>
  );
};

/**
 * Enrols the voice of the signed-in person: three phrases said out loud, with the wave of what is
 * heard. A voice is one more signal when a sensitive action is confirmed, never the only one.
 *
 * With `isOpen` it is a dialog; without it, it is drawn in the flow of the page.
 *
 * @component
 * @param {Object} props
 * @param {boolean} [props.isOpen] Whether the dialog is open. Leave it out to draw the piece in the page.
 * @param {Function} [props.onClose] Called when the person closes or finishes.
 * @param {Object} [props.ui] `{ theme, copy }`.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {Object} [props.media] Stand-in of the microphone (tests, stories).
 * @param {string} [props.apiKey] Key of the product, when its services ask for one.
 * @param {string} [props.environment] Environment of the services.
 * @param {Function} [props.onEvent] Called with `{ action, namespace, payload }` when the voice was enrolled.
 */
export const VeripassVoiceEnrolment = ({
  isOpen = null,
  onClose = null,
  ui = null,
  locale = 'en',
  media = null,
  onEvent = null,
  ...args
}) => {
  const look = useVerificationLook({ ui, locale });
  const base = useVerificationBase(args);

  return (
    <VerificationShell isOpen={isOpen} onClose={onClose} height={VOICE_HEIGHT} colors={look.colors}>
      <VoiceEnrolment look={look} base={base} locale={locale} media={media} onEvent={onEvent} onClose={onClose} />
      {base.proofDialog && <VeripassSecurityProof proof={base.proofDialog} copy={look.proofCopy} colors={look.colors} />}
    </VerificationShell>
  );
};

/** Mounted only while the piece is on screen: a dialog that closes lets go of the microphone. */
const VoiceEnrolment = ({ look, base, locale, media, onEvent, onClose }) => {
  const emit = useVerificationEvents(onEvent);
  const state = useVoiceCapture({
    services: base.services,
    guard: base.guard,
    locale,
    media,
    onPassed: () => emit(VERIFICATION_EVENTS.voiceEnrolled),
  });

  return <VoiceCaptureStep state={state} copy={look.copy} colors={look.colors} onCancel={onClose} onDone={onClose} />;
};

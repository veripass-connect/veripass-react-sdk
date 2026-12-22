import React, { useId, useMemo, useState } from 'react';
import GraphicEqOutlinedIcon from '@mui/icons-material/GraphicEqOutlined';
import SentimentSatisfiedAltOutlinedIcon from '@mui/icons-material/SentimentSatisfiedAltOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { FaceCaptureStep } from '@components/identity/person-verification/face/VeripassFaceCapture.component';
import { useFaceCapture } from '@components/identity/person-verification/face/useFaceCapture.hook';
import { VerificationDialog } from '@components/identity/person-verification/shared/elements/VeripassVerificationElements.component';
import { useVerificationLook } from '@components/identity/person-verification/shared/useVerificationBase.hook';
import { LOAD_STATES, MODALITIES, VERIFICATION_EVENTS } from '@components/identity/person-verification/shared/verification-flow';
import { VeripassVoiceEnrolment } from '@components/identity/person-verification/voice/VeripassVoiceEnrolment.component';

import { VeripassSecurityProof } from '../proof/VeripassSecurityProof.component';
import {
  SecurityButton,
  SecurityDialog,
  SecurityEntry,
  SecurityFailure,
  SecurityGroup,
  SecurityHint,
  SecurityLoading,
  SecurityRoot,
  SecurityRow,
  SecurityToggle,
} from '../shared/elements/VeripassSecurityElements.component';
import { dayOf } from '../shared/security-flow';
import { useSecurityLook, useSecurityOpen } from '../shared/useSecurityBase.hook';
import { securityBiometricsCopyOf } from './security-biometrics.copy';
import { useSecurityBiometrics } from './useSecurityBiometrics.hook';

const ERASE_WIDTH = 440;

const ROWS = Object.freeze({
  [MODALITIES.face]: {
    icon: SentimentSatisfiedAltOutlinedIcon,
    title: 'faceTitle',
    enrolled: 'faceEnrolled',
    enrolledPlain: 'faceEnrolledPlain',
    none: 'faceNone',
    entryTitle: 'faceEntryTitle',
    entrySummary: 'faceEntrySummary',
    hint: 'faceHint',
    enroll: 'enrollFace',
    eraseNamed: 'eraseFaceNamed',
    eraseTitle: 'eraseFaceTitle',
    eraseLead: 'eraseFaceLead',
    erased: 'erasedFace',
  },
  [MODALITIES.voice]: {
    icon: GraphicEqOutlinedIcon,
    title: 'voiceTitle',
    enrolled: 'voiceEnrolled',
    enrolledPlain: 'voiceEnrolledPlain',
    none: 'voiceNone',
    entryTitle: 'voiceEntryTitle',
    entrySummary: 'voiceEntrySummary',
    hint: '',
    enroll: 'enrollVoice',
    eraseNamed: 'eraseVoiceNamed',
    eraseTitle: 'eraseVoiceTitle',
    eraseLead: 'eraseVoiceLead',
    erased: 'erasedVoice',
  },
});

function summaryOf({ template, row, texts, locale }) {
  if (!template) {
    return texts[row.none];
  }

  const day = dayOf(template.enrolledAt, locale);

  return day ? fill(texts[row.enrolled], { day }) : texts[row.enrolledPlain];
}

const BiometricRow = ({ modality, template, open, texts, look, onEnroll, onErase }) => {
  const regionId = useId();
  const row = ROWS[modality];
  const { copy, colors, locale } = look;

  return (
    <SecurityRow
      as="li"
      icon={row.icon}
      title={texts[row.title]}
      summary={summaryOf({ template, row, texts, locale })}
      isOpen={Boolean(template) && open.isOpen}
      regionId={regionId}
      colors={colors}
      action={
        template ? (
          <SecurityToggle
            isOpen={open.isOpen}
            onToggle={open.toggle}
            controls={regionId}
            copy={copy}
            colors={colors}
            label={texts[row.title]}
          />
        ) : (
          <SecurityButton colors={colors} onClick={() => onEnroll(modality)} aria-label={texts[row.enroll]}>
            {texts.enroll}
          </SecurityButton>
        )
      }
    >
      {template ? (
        <>
          <SecurityEntry
            title={texts[row.entryTitle]}
            summary={texts[row.entrySummary]}
            colors={colors}
            action={
              <SecurityButton kind="danger" colors={colors} onClick={() => onErase(modality)} aria-label={texts[row.eraseNamed]}>
                {texts.erase}
              </SecurityButton>
            }
          />
          {row.hint && <SecurityHint colors={colors}>{texts[row.hint]}</SecurityHint>}
        </>
      ) : null}
    </SecurityRow>
  );
};

/**
 * Mounted only while the dialog is open: closing it lets go of the camera. The row is read again
 * once the service accepted the face, also when the person then leaves with the cross.
 */
const FaceEnrolment = ({ state, look, locale, media, poseDetector, holdMilliseconds, onClose }) => {
  const face = useFaceCapture({
    services: state.services,
    guard: state.guard,
    locale,
    media,
    poseDetector,
    holdMilliseconds,
    onPassed: () => state.enrolledNow(MODALITIES.face),
  });

  return (
    <FaceCaptureStep state={face} copy={look.copy} colors={look.colors} onBack={onClose} onDone={onClose} onExit={onClose} />
  );
};

/**
 * The group "Face and voice" of the account security: what the person enrolled, enrolling what is
 * missing and erasing a template after they confirm it is them. It draws nothing where faces and
 * voices are not offered; a list that could not be read says so, with "Try again". It is the group the security panel mounts; it has no root of its own.
 */
export const SecurityBiometricsGroup = ({
  ui = null,
  locale = 'en',
  media = null,
  poseDetector = null,
  holdMilliseconds = undefined,
  onChanged = null,
  ...args
}) => {
  const look = useSecurityLook({ ui, locale });
  const verification = useVerificationLook({ ui: { theme: ui?.theme, copy: ui?.copy?.verification }, locale });
  const texts = useMemo(() => securityBiometricsCopyOf({ locale, copy: ui?.copy?.biometrics }), [locale, ui?.copy?.biometrics]);
  const [enrolling, setEnrolling] = useState('');
  const [done, setDone] = useState('');
  const state = useSecurityBiometrics({
    ...args,
    onChanged: (change) => {
      setDone(change.change === 'erased' ? texts[ROWS[change.modality].erased] : '');
      onChanged?.(change);
    },
  });
  const opens = { [MODALITIES.face]: useSecurityOpen(false), [MODALITIES.voice]: useSecurityOpen(false) };
  const { colors, copy } = look;
  const erased = ROWS[state.erasing.modality];

  if (state.state === LOAD_STATES.loading) {
    return (
      <SecurityGroup title={texts.group} colors={colors}>
        <SecurityLoading label={copy.common.loading} colors={colors} />
      </SecurityGroup>
    );
  }

  if (state.state === LOAD_STATES.failed) {
    return (
      <SecurityGroup title={texts.group} colors={colors}>
        <SecurityFailure message={copy.common.loadFailed} retryLabel={copy.common.retry} onRetry={state.reload} colors={colors} />
      </SecurityGroup>
    );
  }

  if (!state.isOffered) {
    return null;
  }

  return (
    <>
      <SecurityGroup title={texts.group} colors={colors}>
        {[MODALITIES.face, MODALITIES.voice].map((modality) => (
          <BiometricRow
            key={modality}
            modality={modality}
            template={state[modality]}
            open={opens[modality]}
            texts={texts}
            look={look}
            onEnroll={setEnrolling}
            onErase={state.askErase}
          />
        ))}
      </SecurityGroup>
      {done && <AccessNotice tone="done">{done}</AccessNotice>}
      <SecurityDialog
        isOpen={Boolean(erased)}
        title={erased ? texts[erased.eraseTitle] : ''}
        lead={erased ? texts[erased.eraseLead] : ''}
        onClose={state.cancelErase}
        canClose={!state.erasing.isBusy}
        width={ERASE_WIDTH}
        colors={colors}
        copy={copy}
        actions={
          <>
            <SecurityButton colors={colors} onClick={state.cancelErase} disabled={state.erasing.isBusy}>
              {copy.common.cancel}
            </SecurityButton>
            <SecurityButton kind="danger" colors={colors} onClick={state.confirmErase} isBusy={state.erasing.isBusy}>
              {texts.erase}
            </SecurityButton>
          </>
        }
      >
        {state.erasing.hasFailed && <AccessNotice tone="error">{texts.eraseFailed}</AccessNotice>}
        <SecurityHint colors={colors}>{texts.eraseNote}</SecurityHint>
      </SecurityDialog>
      <VerificationDialog isOpen={enrolling === MODALITIES.face} onClose={() => setEnrolling('')} colors={colors}>
        <FaceEnrolment
          state={state}
          look={verification}
          locale={locale}
          media={media}
          poseDetector={poseDetector}
          holdMilliseconds={holdMilliseconds}
          onClose={() => setEnrolling('')}
        />
      </VerificationDialog>
      <VeripassVoiceEnrolment
        isOpen={enrolling === MODALITIES.voice}
        onClose={() => setEnrolling('')}
        onEvent={(event) => {
          if (event.action === VERIFICATION_EVENTS.voiceEnrolled) {
            state.enrolledNow(MODALITIES.voice);
          }
        }}
        ui={{ theme: ui?.theme, copy: ui?.copy?.verification }}
        locale={locale}
        services={state.services}
        media={media}
      />
      {state.proofDialog && <VeripassSecurityProof proof={state.proofDialog} copy={copy} colors={colors} />}
    </>
  );
};

/**
 * The face and the voice of the signed-in person, as a group that any product mounts on its own.
 *
 * @component
 * @param {Object} props
 * @param {Object} [props.ui] `{ theme, copy }`. `copy.biometrics` changes the sentences of the group and `copy.verification` those of the capture.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {Object} [props.media] Stand-in of the camera and the microphone (tests, stories).
 * @param {Function} [props.poseDetector] A model of poses of the host. See `useFaceCapture`.
 * @param {number} [props.holdMilliseconds] How long each position is held without a `poseDetector`.
 * @param {string} [props.apiKey] Key of the product, when its services ask for one.
 * @param {string} [props.environment] Environment of the services.
 * @param {Function} [props.onChanged] Called with `{ modality, change }` once a template was enrolled or erased.
 */
export const VeripassSecurityBiometrics = ({ ui = null, ...props }) => {
  const { colors } = useSecurityLook({ ui, locale: props.locale });

  return (
    <SecurityRoot colors={colors}>
      <SecurityBiometricsGroup ui={ui} {...props} />
    </SecurityRoot>
  );
};

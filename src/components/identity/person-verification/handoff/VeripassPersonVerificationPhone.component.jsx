import React from 'react';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import SentimentSatisfiedAltOutlinedIcon from '@mui/icons-material/SentimentSatisfiedAltOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessMark } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { SecurityButton } from '@components/security/account/shared/elements/VeripassSecurityElements.component';

import { FaceCaptureStep } from '../face/VeripassFaceCapture.component';
import { FACE_PHASES } from '../face/useFaceCapture.hook';
import {
  VerificationCentered,
  VerificationLine,
  VerificationLines,
  VerificationPage,
  VerificationPanel,
  VerificationSmall,
  VerificationWaiting,
} from '../shared/elements/VeripassVerificationElements.component';
import { useVerificationEvents, useVerificationLook, useVerificationServices } from '../shared/useVerificationBase.hook';
import { PART_STATES, VERIFICATION_EVENTS } from '../shared/verification-flow';
import { PHONE_VIEWS, usePersonVerificationPhone } from './usePersonVerificationPhone.hook';

const PART_LOOKS = [
  { part: 'data', icon: PersonOutlineOutlinedIcon, title: 'dataTitle', done: 'dataDone', todo: 'dataTodo' },
  { part: 'document', icon: BadgeOutlinedIcon, title: 'documentTitle', done: 'documentDone', todo: 'documentTodo' },
  { part: 'face', icon: SentimentSatisfiedAltOutlinedIcon, title: 'faceTitle', done: 'faceDone', todo: 'faceTodo' },
];

const Welcome = ({ state, copy, colors }) => (
  <VerificationPanel
    title={copy.phone.title}
    lead={state.personName ? fill(copy.phone.lead, { name: state.personName }) : copy.phone.leadPlain}
    copy={copy}
    colors={colors}
    actions={
      <SecurityButton kind="main" colors={colors} onClick={state.enroll}>
        {copy.phone.enroll}
      </SecurityButton>
    }
  >
    <VerificationLines>
      {PART_LOOKS.map((look) => {
        const isDone = state.parts?.[look.part] === PART_STATES.done;

        return (
          <VerificationLine
            key={look.part}
            icon={look.icon}
            title={copy.phone[look.title]}
            summary={copy.phone[isDone ? look.done : look.todo]}
            state={isDone ? PART_STATES.done : PART_STATES.todo}
            copy={copy}
            colors={colors}
          />
        );
      })}
    </VerificationLines>
    <VerificationSmall colors={colors}>{copy.phone.note}</VerificationSmall>
  </VerificationPanel>
);

const Gone = ({ copy, colors }) => (
  <VerificationPanel title={copy.phone.goneTitle} lead={copy.phone.goneLead} copy={copy} colors={colors}>
    <VerificationCentered>
      <AccessMark tone="warn" glyph={ScheduleOutlinedIcon} />
      <VerificationSmall colors={colors} align="center">
        {copy.phone.goneNote}
      </VerificationSmall>
    </VerificationCentered>
  </VerificationPanel>
);

const Failed = ({ state, copy, colors }) => (
  <VerificationPanel
    title={copy.phone.failedTitle}
    lead={copy.phone.failedLead}
    copy={copy}
    colors={colors}
    actions={
      <SecurityButton kind="main" colors={colors} onClick={state.retry}>
        {copy.common.retry}
      </SecurityButton>
    }
  />
);

/**
 * The page a person opens on their phone to continue their verification. A host mounts it on the
 * address it gave as `continueUrl`: it reads the secret of the link from the fragment, opens the
 * link and runs only the step of the face. It needs no session: the link is what lets it in.
 *
 * @component
 * @param {Object} props
 * @param {Object} [props.ui] `{ theme, copy }`.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {string} [props.token] The secret, for a host that reads it by itself. By default it comes from the fragment.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {Object} [props.media] Stand-in of the camera (tests, stories).
 * @param {Function} [props.poseDetector] A model of poses of the host. See `useFaceCapture`.
 * @param {number} [props.holdMilliseconds] How long each position is held without a `poseDetector`.
 * @param {string} [props.apiKey] Key of the product, when its services ask for one.
 * @param {string} [props.environment] Environment of the services.
 * @param {Function} [props.onEvent] Called with `{ action, namespace, payload }` when the face was enrolled.
 */
export const VeripassPersonVerificationPhone = ({
  ui = null,
  locale = 'en',
  token = '',
  media = null,
  poseDetector = null,
  holdMilliseconds = undefined,
  onEvent = null,
  ...args
}) => {
  const { copy, colors } = useVerificationLook({ ui, locale });
  const services = useVerificationServices(args);
  const emit = useVerificationEvents(onEvent);
  const state = usePersonVerificationPhone({
    services,
    token,
    locale,
    media,
    poseDetector,
    holdMilliseconds,
    onEnrolled: () => emit(VERIFICATION_EVENTS.faceEnrolled),
  });
  const isEnrolled = state.face.phase === FACE_PHASES.passed;

  return (
    <VerificationPage colors={colors}>
      {state.view === PHONE_VIEWS.loading && (
        <VerificationCentered>
          <VerificationWaiting label={copy.phone.loading} colors={colors} />
        </VerificationCentered>
      )}
      {state.view === PHONE_VIEWS.welcome && <Welcome state={state} copy={copy} colors={colors} />}
      {state.view === PHONE_VIEWS.face && (
        <FaceCaptureStep
          state={state.face}
          copy={copy}
          colors={colors}
          subtitle={isEnrolled ? copy.phone.doneLead : copy.phone.faceStep}
          hasDocument={state.parts?.document === PART_STATES.done}
          onBack={state.back}
        />
      )}
      {state.view === PHONE_VIEWS.gone && <Gone copy={copy} colors={colors} />}
      {state.view === PHONE_VIEWS.failed && <Failed state={state} copy={copy} colors={colors} />}
    </VerificationPage>
  );
};

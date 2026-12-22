import React, { useId, useRef } from 'react';
import { Box } from '@mui/material';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import CakeOutlinedIcon from '@mui/icons-material/CakeOutlined';
import FileUploadOutlinedIcon from '@mui/icons-material/FileUploadOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import PhotoCameraOutlinedIcon from '@mui/icons-material/PhotoCameraOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessCheckbox, AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { SecurityButton, SecurityFailure } from '@components/security/account/shared/elements/VeripassSecurityElements.component';

import {
  DocumentFrame,
  DocumentThumb,
  VerificationAction,
  VerificationCentered,
  VerificationFacts,
  VerificationInline,
  VerificationLine,
  VerificationLines,
  VerificationPanel,
  VerificationWaiting,
} from '../shared/elements/VeripassVerificationElements.component';
import { useVerificationLook, useVerificationServices } from '../shared/useVerificationBase.hook';
import { DOCUMENT_SIDES, LOAD_STATES, PART_STATES, SAMPLE_LIMITS, longDayOf, mismatchLinesOf } from '../shared/verification-flow';
import { documentNameOf } from '../shared/verification.copy';
import { usePersonVerificationStatus } from '../status/usePersonVerificationStatus.hook';
import {
  DOCUMENT_PROBLEMS,
  DOCUMENT_STAGES,
  DOCUMENT_VIEWS,
  usePersonVerificationDocument,
} from './usePersonVerificationDocument.hook';

const MEGABYTE = 1024 * 1024;

function problemTextOf({ problem, copy, document }) {
  const texts = {
    [DOCUMENT_PROBLEMS.unread]: copy.document.unread,
    [DOCUMENT_PROBLEMS.wrongKind]: fill(copy.document.wrongKind, { document }),
    [DOCUMENT_PROBLEMS.altered]: copy.document.altered,
    [DOCUMENT_PROBLEMS.expired]: copy.document.expired,
    [DOCUMENT_PROBLEMS.unavailable]: copy.document.unavailable,
    [DOCUMENT_PROBLEMS.engineDown]: copy.document.engineDown,
    [DOCUMENT_PROBLEMS.tooLarge]: copy.document.tooLarge,
    [DOCUMENT_PROBLEMS.limited]: copy.common.tooMany,
    [DOCUMENT_PROBLEMS.fileTooLarge]: fill(copy.document.fileTooLarge, { megabytes: SAMPLE_LIMITS.fileBytes / MEGABYTE }),
    [DOCUMENT_PROBLEMS.notImage]: copy.document.notImage,
    [DOCUMENT_PROBLEMS.cameraFailed]: copy.document.cameraFailed,
  };

  return texts[problem] || copy.common.actionFailed;
}

const captionOf = (side, copy) => (side === DOCUMENT_SIDES.back ? copy.document.back : copy.document.front);

function frameLabelOf({ state, copy }) {
  if (state.stage === DOCUMENT_STAGES.live) {
    return copy.document.frameLive;
  }

  return state.stage === DOCUMENT_STAGES.empty ? copy.document.frameEmpty : copy.document.frameTaken;
}

const Thumbs = ({ state, copy, colors, except = '' }) => {
  const kept = state.sides.filter((side) => state.shots[side] && side !== except);

  if (!kept.length) {
    return null;
  }

  return (
    <Box className="veripass-d-flex veripass-justify-content-center" sx={{ gap: '16px' }}>
      {kept.map((side) => (
        <DocumentThumb key={side} image={state.shots[side].preview} caption={captionOf(side, copy)} colors={colors} />
      ))}
    </Box>
  );
};

const CaptureButtons = ({ state, copy, colors }) => {
  const fileRef = useRef(null);
  const camera = <PhotoCameraOutlinedIcon sx={{ fontSize: 16 }} />;
  const upload = (
    <SecurityButton
      colors={colors}
      lead={<FileUploadOutlinedIcon sx={{ fontSize: 16 }} />}
      onClick={() => fileRef.current?.click()}
    >
      {copy.document.upload}
    </SecurityButton>
  );

  return (
    <Box className="veripass-d-flex veripass-flex-wrap veripass-justify-content-center" sx={{ gap: '10px' }}>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        aria-label={copy.document.upload}
        onChange={(event) => {
          state.pick(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
      {state.stage === DOCUMENT_STAGES.empty && (
        <>
          <SecurityButton kind="main" colors={colors} lead={camera} onClick={state.openCamera} isBusy={state.isOpening}>
            {copy.document.take}
          </SecurityButton>
          {upload}
        </>
      )}
      {state.stage === DOCUMENT_STAGES.live && (
        <>
          <SecurityButton kind="main" colors={colors} lead={camera} onClick={state.shoot}>
            {copy.document.shoot}
          </SecurityButton>
          {upload}
        </>
      )}
      {state.stage === DOCUMENT_STAGES.taken && (
        <>
          <SecurityButton kind="main" colors={colors} onClick={state.keep}>
            {copy.document.use}
          </SecurityButton>
          <SecurityButton colors={colors} lead={camera} onClick={state.openCamera} isBusy={state.isOpening}>
            {copy.document.retake}
          </SecurityButton>
        </>
      )}
      {state.stage === DOCUMENT_STAGES.kept && (
        <SecurityButton colors={colors} lead={camera} onClick={state.retakeAll}>
          {copy.document.retakeAll}
        </SecurityButton>
      )}
    </Box>
  );
};

const Capture = ({ state, copy, colors, document, consentId }) => {
  const isKept = state.stage === DOCUMENT_STAGES.kept;
  const shown = state.pending?.preview || (isKept ? state.shots[state.side]?.preview : '');

  return (
    <>
      {state.problem && <AccessNotice tone="error">{problemTextOf({ problem: state.problem, copy, document })}</AccessNotice>}
      <VerificationCentered>
        <DocumentFrame
          image={shown}
          videoRef={state.videoRef}
          isLive={state.stage === DOCUMENT_STAGES.live}
          label={frameLabelOf({ state, copy })}
          colors={colors}
        />
        <Thumbs state={state} copy={copy} colors={colors} except={isKept ? state.side : ''} />
        <CaptureButtons state={state} copy={copy} colors={colors} />
      </VerificationCentered>
      <AccessCheckbox id={consentId} checked={state.hasConsent} onChange={state.setHasConsent} colors={colors}>
        {copy.document.consent}
      </AccessCheckbox>
    </>
  );
};

function factsOf({ status, copy, locale }) {
  const { person, document } = status;

  return [
    { label: copy.document.factNames, value: `${person.firstName} ${person.lastName}`.trim() },
    { label: copy.document.factNumber, value: fill(copy.document.factNumberEnding, { ending: document.numberEnding }) },
    { label: copy.document.factBirthDate, value: longDayOf(person.birthDate, locale) },
    {
      label: copy.document.factExpiry,
      value: document.expiresOn ? longDayOf(document.expiresOn, locale) : copy.document.factNoExpiry,
    },
  ];
}

const MISMATCH_LOOKS = Object.freeze({
  number: { icon: BadgeOutlinedIcon, title: 'mismatchNumber', same: 'mismatchNumberSame', differ: 'mismatchNumberDetail' },
  names: { icon: PersonOutlineOutlinedIcon, title: 'mismatchNames', same: 'mismatchNamesSame', differ: 'mismatchNamesDiffer' },
  birthDate: {
    icon: CakeOutlinedIcon,
    title: 'mismatchBirthDate',
    same: 'mismatchBirthDateSame',
    differ: 'mismatchBirthDateDiffer',
  },
});

const Mismatch = ({ status, copy, colors }) => (
  <VerificationLines>
    {mismatchLinesOf(status).map((line) => {
      const look = MISMATCH_LOOKS[line.field];
      const differs = fill(copy.document[look.differ], { typed: line.typedEnding, read: line.readEnding });

      return (
        <VerificationLine
          key={line.field}
          icon={look.icon}
          title={copy.document[look.title]}
          summary={line.isMatch ? copy.document[look.same] : differs}
          state={line.isMatch ? PART_STATES.done : PART_STATES.todo}
          copy={copy}
          colors={colors}
        />
      );
    })}
  </VerificationLines>
);

function headingOf({ state, copy, document, documentType }) {
  const headings = {
    [DOCUMENT_VIEWS.reading]: { title: copy.document.readingTitle, lead: copy.document.readingLead },
    [DOCUMENT_VIEWS.read]: { title: copy.document.readTitle, lead: copy.document.readLead },
    [DOCUMENT_VIEWS.mismatch]: { title: copy.document.mismatchTitle, lead: copy.document.mismatchLead },
  };

  if (headings[state.view]) {
    return headings[state.view];
  }

  return state.side === DOCUMENT_SIDES.back
    ? {
        title: fill(copy.document.backTitle, { document }),
        lead: copy.document.backLeads[documentType] || copy.document.backLead,
      }
    : { title: fill(copy.document.frontTitle, { document }), lead: copy.document.frontLead };
}

/**
 * The step of the document, as one screen that changes with what happens: the picture of each
 * side, the reading, what was read and what does not match. `state` is what
 * `usePersonVerificationDocument` answers and `status` the verification it reads.
 */
export const PersonVerificationDocumentStep = ({
  state,
  status,
  copy,
  colors,
  locale = 'en',
  progress = null,
  onBack = null,
  onContinue = null,
  onFixData = null,
}) => {
  const consentId = useId();
  const documentType = status?.person?.documentType;
  const document = documentNameOf(copy, documentType);
  const heading = headingOf({ state, copy, document, documentType });
  const isReading = state.view === DOCUMENT_VIEWS.reading;
  const back = onBack && (
    <SecurityButton colors={colors} onClick={onBack} disabled={isReading}>
      {copy.common.back}
    </SecurityButton>
  );
  const retake = (
    <SecurityButton colors={colors} onClick={state.retakeAll}>
      {copy.document.retakeAll}
    </SecurityButton>
  );
  const actions = {
    [DOCUMENT_VIEWS.capture]: (
      <>
        {back}
        <VerificationAction
          kind="main"
          colors={colors}
          onClick={state.send}
          disabled={!state.canSend}
          why={copy.document.continueWhy}
        >
          {copy.common.continue}
        </VerificationAction>
      </>
    ),
    [DOCUMENT_VIEWS.reading]: (
      <>
        {back}
        <SecurityButton kind="main" colors={colors} disabled>
          {copy.common.continue}
        </SecurityButton>
      </>
    ),
    [DOCUMENT_VIEWS.read]: (
      <>
        {retake}
        {onContinue && (
          <SecurityButton kind="main" colors={colors} onClick={onContinue}>
            {copy.common.continue}
          </SecurityButton>
        )}
      </>
    ),
    [DOCUMENT_VIEWS.mismatch]: (
      <>
        {retake}
        {onFixData && (
          <SecurityButton kind="main" colors={colors} onClick={onFixData}>
            {copy.document.fixData}
          </SecurityButton>
        )}
      </>
    ),
  };

  return (
    <VerificationPanel
      title={heading.title}
      lead={heading.lead}
      progress={progress}
      copy={copy}
      colors={colors}
      actions={actions[state.view]}
    >
      {state.view === DOCUMENT_VIEWS.capture && (
        <Capture state={state} copy={copy} colors={colors} document={document} consentId={consentId} />
      )}
      {isReading && (
        <VerificationCentered>
          <Thumbs state={state} copy={copy} colors={colors} />
          <VerificationWaiting label={copy.document.reading} colors={colors} />
        </VerificationCentered>
      )}
      {state.view === DOCUMENT_VIEWS.read && status?.document && (
        <VerificationFacts items={factsOf({ status, copy, locale })} colors={colors} />
      )}
      {state.view === DOCUMENT_VIEWS.mismatch && <Mismatch status={status} copy={copy} colors={colors} />}
    </VerificationPanel>
  );
};

const LoadedDocument = ({ services, record, look, media, onRead }) => {
  const state = usePersonVerificationDocument({ services, status: record.status, media, onStatus: record.apply });

  return (
    <PersonVerificationDocumentStep
      state={state}
      status={record.status}
      copy={look.copy}
      colors={look.colors}
      locale={look.locale}
      onContinue={onRead ? () => onRead(record.status) : null}
    />
  );
};

/**
 * The document of the signed-in person, on its own: a picture of each side, from the camera or
 * from a file, and what was read of it. The person must have declared their data first.
 *
 * @component
 * @param {Object} props
 * @param {Object} [props.ui] `{ theme, copy }`.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {Object} [props.media] Stand-in of the camera and the files (tests, stories).
 * @param {string} [props.apiKey] Key of the product, when its services ask for one.
 * @param {string} [props.environment] Environment of the services.
 * @param {Function} [props.onRead] Called with the verification when the person continues after a reading that matches.
 */
export const VeripassPersonVerificationDocument = ({ ui = null, locale = 'en', media = null, onRead = null, ...args }) => {
  const look = useVerificationLook({ ui, locale });
  const services = useVerificationServices(args);
  const record = usePersonVerificationStatus({ services });

  return (
    <VerificationInline colors={look.colors}>
      {record.state === LOAD_STATES.loading && <VerificationWaiting label={look.copy.common.loading} colors={look.colors} />}
      {record.state === LOAD_STATES.failed && (
        <SecurityFailure
          message={look.copy.common.loadFailed}
          retryLabel={look.copy.common.retry}
          onRetry={record.reload}
          colors={look.colors}
        />
      )}
      {record.state === LOAD_STATES.ready && (
        <LoadedDocument services={services} record={record} look={look} media={media} onRead={onRead} />
      )}
    </VerificationInline>
  );
};

import React, { useId, useState } from 'react';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import SentimentSatisfiedAltOutlinedIcon from '@mui/icons-material/SentimentSatisfiedAltOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import {
  AccessCheckbox,
  AccessMark,
  AccessNotice,
} from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { SecurityButton } from '@components/security/account/shared/elements/VeripassSecurityElements.component';

import {
  VerificationAction,
  VerificationLine,
  VerificationLines,
  VerificationPanel,
  VerificationSmall,
} from '../shared/elements/VeripassVerificationElements.component';
import {
  PART_STATES,
  PROGRESS_OF_VIEW,
  ASSISTANT_VIEWS,
  RESULT_KINDS,
  VERIFICATION_LEVELS,
  VERIFICATION_PARTS,
  firstPendingPartOf,
} from '../shared/verification-flow';
import { documentNameOf } from '../shared/verification.copy';

export const PART_ICONS = Object.freeze({
  [VERIFICATION_PARTS.data]: PersonOutlineOutlinedIcon,
  [VERIFICATION_PARTS.document]: BadgeOutlinedIcon,
  [VERIFICATION_PARTS.face]: SentimentSatisfiedAltOutlinedIcon,
});

const PARTS_IN_ORDER = [VERIFICATION_PARTS.data, VERIFICATION_PARTS.document, VERIFICATION_PARTS.face];

/** What a part says under its name: what is done, what is missing or why it cannot be done here. */
export function partSummaryOf({ part, state, level, copy }) {
  const texts = copy.parts[part];

  if (state === PART_STATES.done) {
    return level === VERIFICATION_LEVELS.verified ? texts.verified || texts.done : texts.done;
  }

  return state === PART_STATES.unavailable ? texts.unavailable || texts.todo : texts.todo;
}

/** The three parts of a verification, each with where it stands. */
export const PersonVerificationParts = ({ parts, level, copy, colors }) => (
  <VerificationLines>
    {PARTS_IN_ORDER.map((part) => (
      <VerificationLine
        key={part}
        icon={PART_ICONS[part]}
        title={copy.parts[part].title}
        summary={partSummaryOf({ part, state: parts[part], level, copy })}
        state={parts[part]}
        copy={copy}
        colors={colors}
      />
    ))}
  </VerificationLines>
);

/** What it takes, before anything is asked. */
export const PersonVerificationIntro = ({ copy, colors, onStart, onLeave = null }) => (
  <VerificationPanel
    title={copy.intro.title}
    lead={copy.intro.lead}
    copy={copy}
    colors={colors}
    actions={
      <>
        {onLeave && (
          <SecurityButton colors={colors} onClick={onLeave}>
            {copy.common.notNow}
          </SecurityButton>
        )}
        <SecurityButton kind="main" colors={colors} onClick={onStart}>
          {copy.common.start}
        </SecurityButton>
      </>
    }
  >
    <VerificationLines>
      {PARTS_IN_ORDER.map((part) => (
        <VerificationLine
          key={part}
          icon={PART_ICONS[part]}
          title={copy.intro[`${part}Title`]}
          summary={copy.intro[`${part}Summary`]}
          copy={copy}
          colors={colors}
        />
      ))}
    </VerificationLines>
    <VerificationSmall colors={colors}>{copy.intro.note}</VerificationSmall>
  </VerificationPanel>
);

function sentSummaryOf({ part, status, parts, copy }) {
  const state = parts[part];

  if (part !== VERIFICATION_PARTS.data) {
    return state === PART_STATES.done ? copy.send[`${part}Done`] : partSummaryOf({ part, state, level: status?.level, copy });
  }

  const person = status?.person || {};

  return fill(copy.send.dataSummary, {
    name: [person.firstName, person.lastName].filter(Boolean).join(' '),
    document: documentNameOf(copy, person.documentType),
    ending: String(person.documentNumber || '').slice(-4),
  });
}

/** What is about to be sent, and the declaration that it is true. */
export const PersonVerificationSend = ({ status, parts, sending, copy, colors, onBack, onSend }) => {
  const consentId = useId();
  const [hasConsent, setHasConsent] = useState(false);
  const failure = { limited: copy.common.tooMany, failed: copy.common.actionFailed }[sending.failure];

  return (
    <VerificationPanel
      title={copy.send.title}
      lead={copy.send.lead}
      progress={PROGRESS_OF_VIEW[ASSISTANT_VIEWS.send]}
      copy={copy}
      colors={colors}
      actions={
        <>
          <SecurityButton colors={colors} onClick={onBack} disabled={sending.isBusy}>
            {copy.common.back}
          </SecurityButton>
          <VerificationAction
            kind="main"
            colors={colors}
            onClick={onSend}
            isBusy={sending.isBusy}
            disabled={!hasConsent}
            why={copy.send.sendWhy}
          >
            {copy.send.send}
          </VerificationAction>
        </>
      }
    >
      {failure && <AccessNotice tone="error">{failure}</AccessNotice>}
      <VerificationLines>
        {PARTS_IN_ORDER.map((part) => (
          <VerificationLine
            key={part}
            icon={PART_ICONS[part]}
            title={copy.parts[part].title}
            summary={sentSummaryOf({ part, status, parts, copy })}
            state={parts[part]}
            copy={copy}
            colors={colors}
          />
        ))}
      </VerificationLines>
      <AccessCheckbox id={consentId} checked={hasConsent} onChange={setHasConsent} colors={colors}>
        {copy.send.consent}
      </AccessCheckbox>
    </VerificationPanel>
  );
};

const RESUME_LABELS = Object.freeze({
  [VERIFICATION_PARTS.data]: 'fillData',
  [VERIFICATION_PARTS.document]: 'readDocument',
  [VERIFICATION_PARTS.face]: 'enrollFace',
});

const RESULT_LOOKS = Object.freeze({
  [RESULT_KINDS.verified]: { tone: 'done', glyph: VerifiedUserOutlinedIcon, title: 'verifiedTitle', lead: 'verifiedLead' },
  [RESULT_KINDS.identified]: { tone: 'info', glyph: BadgeOutlinedIcon, title: 'identifiedTitle', lead: 'identifiedLead' },
  [RESULT_KINDS.pending]: { tone: 'warn', glyph: ScheduleOutlinedIcon, title: 'pendingTitle', lead: 'pendingLead' },
});

/**
 * Where the verification ended, said as it is: verified, identified where a document cannot be
 * read or a face enrolled, or one step short.
 */
export const PersonVerificationResult = ({ kind, status, parts, copy, colors, onResume, onLeave = null }) => {
  const look = RESULT_LOOKS[kind] || RESULT_LOOKS[RESULT_KINDS.pending];
  const pending = firstPendingPartOf(parts);
  const isPending = kind === RESULT_KINDS.pending && Boolean(pending);
  const leave = onLeave && (
    <SecurityButton kind={isPending ? 'plain' : 'main'} colors={colors} onClick={onLeave}>
      {isPending ? copy.common.later : copy.common.done}
    </SecurityButton>
  );

  return (
    <VerificationPanel
      title={copy.result[look.title]}
      lead={copy.result[look.lead]}
      copy={copy}
      colors={colors}
      actions={
        <>
          {leave}
          {isPending && (
            <SecurityButton kind="main" colors={colors} onClick={onResume}>
              {copy.result[RESUME_LABELS[pending]]}
            </SecurityButton>
          )}
        </>
      }
    >
      <AccessMark tone={look.tone} glyph={look.glyph} />
      <PersonVerificationParts parts={parts} level={status?.level} copy={copy} colors={colors} />
      {kind === RESULT_KINDS.identified && <VerificationSmall colors={colors}>{copy.result.identifiedNote}</VerificationSmall>}
    </VerificationPanel>
  );
};

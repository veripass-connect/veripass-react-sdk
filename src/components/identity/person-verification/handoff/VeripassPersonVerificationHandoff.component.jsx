import React from 'react';
import { Box } from '@mui/material';
import SentimentSatisfiedAltOutlinedIcon from '@mui/icons-material/SentimentSatisfiedAltOutlined';
import SmartphoneOutlinedIcon from '@mui/icons-material/SmartphoneOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { VeripassSecurityProof } from '@components/security/account/proof/VeripassSecurityProof.component';
import {
  SecurityButton,
  SecurityCopyButton,
  SecurityQr,
} from '@components/security/account/shared/elements/VeripassSecurityElements.component';

import {
  VERIFICATION_NARROW,
  VerificationCentered,
  VerificationInline,
  VerificationLine,
  VerificationLines,
  VerificationPanel,
  VerificationSmall,
  VerificationWaiting,
} from '../shared/elements/VeripassVerificationElements.component';
import { useVerificationBase, useVerificationEvents, useVerificationLook } from '../shared/useVerificationBase.hook';
import { PART_STATES, VERIFICATION_EVENTS, displayLinkOf, minutesUntil } from '../shared/verification-flow';
import { HANDOFF_NOTICES, HANDOFF_PHASES, usePersonVerificationHandoff } from './usePersonVerificationHandoff.hook';

const MONOSPACE = 'ui-monospace, SFMono-Regular, Menlo, monospace';

/** The sentence of what happened to the last link, or '' when nothing did. */
export function handoffNoticeOf(notice, copy) {
  const texts = {
    [HANDOFF_NOTICES.expired]: copy.handoff.expired,
    [HANDOFF_NOTICES.cancelled]: copy.handoff.cancelled,
    [HANDOFF_NOTICES.failed]: copy.handoff.failed,
    [HANDOFF_NOTICES.limited]: copy.common.tooMany,
    [HANDOFF_NOTICES.noPage]: copy.handoff.noPage,
  };

  return texts[notice] || '';
}

function noteOf(expiresAt, copy) {
  const minutes = minutesUntil(expiresAt);

  return minutes === 1 ? copy.handoff.noteOne : fill(copy.handoff.note, { minutes: Math.max(1, minutes) });
}

const deviceOf = (device, copy) => copy.handoff.devices[device] || '';

const Link = ({ state, copy, colors }) => (
  <>
    <VerificationCentered>
      <SecurityQr value={state.link} label={copy.handoff.qr} colors={colors} cell={3} />
    </VerificationCentered>
    <Box
      className="veripass-d-flex veripass-align-items-center"
      sx={{
        gap: '10px',
        padding: '8px 8px 8px 12px',
        borderRadius: '8px',
        backgroundColor: colors.subtle,
        [VERIFICATION_NARROW]: { flexWrap: 'wrap' },
      }}
    >
      <Box
        component="span"
        aria-label={copy.handoff.linkLabel}
        sx={{
          flex: 1,
          minWidth: 0,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          '--veripass-font': MONOSPACE,
          fontFamily: MONOSPACE,
          fontSize: 13,
          lineHeight: '18px',
          color: colors.ink,
        }}
      >
        {displayLinkOf(state.link)}
      </Box>
      <SecurityCopyButton text={state.link} colors={colors} copy={copy} />
    </Box>
    <VerificationSmall colors={colors}>{noteOf(state.expiresAt, copy)}</VerificationSmall>
    <VerificationWaiting label={copy.handoff.waiting} colors={colors} />
  </>
);

/**
 * A step handed to a phone, as one screen: the link and its code, the wait while the phone works
 * and the moment it finishes. `state` is what `usePersonVerificationHandoff` answers.
 */
export const PersonVerificationHandoffStep = ({ state, copy, colors, progress = null, onContinue = null }) => {
  const device = deviceOf(state.device, copy);
  const views = {
    [HANDOFF_PHASES.waiting]: {
      title: copy.handoff.linkTitle,
      lead: copy.handoff.linkLead,
      body: <Link state={state} copy={copy} colors={colors} />,
      actions: (
        <>
          <SecurityButton colors={colors} onClick={state.leave}>
            {copy.common.back}
          </SecurityButton>
          <SecurityButton colors={colors} onClick={state.another}>
            {copy.handoff.another}
          </SecurityButton>
        </>
      ),
    },
    [HANDOFF_PHASES.opened]: {
      title: copy.handoff.openedTitle,
      lead: device ? fill(copy.handoff.openedLead, { device }) : copy.handoff.openedLeadPlain,
      body: (
        <VerificationCentered>
          <VerificationWaiting label={copy.handoff.enrolling} colors={colors} />
        </VerificationCentered>
      ),
      actions: (
        <SecurityButton kind="danger" colors={colors} onClick={state.cancel}>
          {copy.handoff.cancelLink}
        </SecurityButton>
      ),
    },
    [HANDOFF_PHASES.finished]: {
      title: copy.handoff.finishedTitle,
      lead: copy.handoff.finishedLead,
      body: (
        <VerificationLines>
          <VerificationLine
            icon={SentimentSatisfiedAltOutlinedIcon}
            title={copy.handoff.finishedFace}
            summary={device ? fill(copy.handoff.finishedSummary, { device }) : copy.handoff.finishedSummaryPlain}
            state={PART_STATES.done}
            copy={copy}
            colors={colors}
          />
        </VerificationLines>
      ),
      actions: onContinue && (
        <SecurityButton kind="main" colors={colors} onClick={onContinue}>
          {copy.common.continue}
        </SecurityButton>
      ),
    },
  };
  const view = views[state.phase];

  if (!view) {
    return null;
  }

  return (
    <VerificationPanel title={view.title} lead={view.lead} progress={progress} copy={copy} colors={colors} actions={view.actions}>
      {view.body}
    </VerificationPanel>
  );
};

/**
 * The step of the face handed to a phone, on its own: a button that creates the link, the code to
 * scan and the wait until the phone finishes.
 *
 * @component
 * @param {Object} props
 * @param {Object} [props.ui] `{ theme, copy }`.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {string} [props.continueUrl] Page of the host that mounts `VeripassPersonVerificationPhone`.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {number} [props.pollMilliseconds] How often the state of the link is asked.
 * @param {string} [props.apiKey] Key of the product, when its services ask for one.
 * @param {string} [props.environment] Environment of the services.
 * @param {Function} [props.onEvent] Called with `{ action, namespace, payload }` when a link is created and when the phone finishes.
 * @param {Function} [props.onContinue] Called when the person continues after the phone finished.
 */
export const VeripassPersonVerificationHandoff = ({
  ui = null,
  locale = 'en',
  continueUrl = '',
  pollMilliseconds = undefined,
  onEvent = null,
  onContinue = null,
  ...args
}) => {
  const look = useVerificationLook({ ui, locale });
  const { copy, colors } = look;
  const base = useVerificationBase(args);
  const emit = useVerificationEvents(onEvent);
  const state = usePersonVerificationHandoff({
    services: base.services,
    guard: base.guard,
    continueUrl,
    pollMilliseconds,
    onCreated: () => emit(VERIFICATION_EVENTS.handoffCreated),
    onFinished: () => emit(VERIFICATION_EVENTS.handoffFinished),
  });
  const notice = handoffNoticeOf(state.notice, copy);

  return (
    <VerificationInline colors={colors}>
      {state.isActive ? (
        <PersonVerificationHandoffStep state={state} copy={copy} colors={colors} onContinue={onContinue} />
      ) : (
        <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '10px' }}>
          <VerificationLine
            as="div"
            icon={SmartphoneOutlinedIcon}
            title={copy.handoff.rowTitle}
            summary={copy.handoff.rowSummary}
            copy={copy}
            colors={colors}
            action={
              <SecurityButton kind="main" colors={colors} onClick={state.create} isBusy={state.isBusy}>
                {copy.handoff.create}
              </SecurityButton>
            }
          />
          {notice && <AccessNotice tone="warn">{notice}</AccessNotice>}
        </Box>
      )}
      {base.proofDialog && <VeripassSecurityProof proof={base.proofDialog} copy={look.proofCopy} colors={colors} />}
    </VerificationInline>
  );
};

import React from 'react';
import { Box } from '@mui/material';

import { fill } from '../../shared/access.copy';
import { formatCountdown } from '../../shared/access-flow';
import {
  AccessHeading,
  AccessHint,
  AccessIdentityChip,
  AccessLink,
  AccessNotice,
  AccessPrimaryButton,
  AccessSpinner,
  AccessStack,
} from '../../shared/elements/VeripassAccessElements.component';
import { APPROVAL_WAIT_STATES } from './useSignInApprovalWait.hook';

/** The two-digit number to tap on the phone, big. */
const ApprovalNumber = ({ number, label, colors }) => (
  <Box
    role="img"
    aria-label={label}
    className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
    sx={{
      alignSelf: 'center',
      width: 148,
      height: 120,
      borderRadius: '16px',
      backgroundColor: 'var(--veripass-ui-bg-muted, #f4f6f9)',
      border: `1px solid ${colors.hair}`,
      fontSize: 72,
      lineHeight: 1,
      fontWeight: 700,
      letterSpacing: '0.04em',
      color: colors.ink,
    }}
  >
    {number}
  </Box>
);

const ApprovalCountdown = ({ text, part, colors }) => (
  <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '6px' }}>
    <Box sx={{ height: 4, borderRadius: '2px', backgroundColor: colors.hair, overflow: 'hidden' }} aria-hidden="true">
      <Box sx={{ width: `${part}%`, height: '100%', backgroundColor: colors.accent, transition: 'width 1s linear' }} />
    </Box>
    <AccessHint colors={colors} align="center" role="timer" aria-live="off">
      {text}
    </AccessHint>
  </Box>
);

/**
 * The second step while veripass.me decides: the number to tap and the time left; then, if it was not
 * approved or the request expired, the way to ask again. «Use another method» goes back to the
 * second step.
 */
export const VeripassSignInApprovalWait = ({
  approval,
  email,
  copy,
  colors,
  headingRef,
  onChangeEmail,
  onAgain,
  onOtherMethod,
  hasOtherMethods,
}) => {
  const otherMethod = hasOtherMethods && (
    <AccessHint colors={colors} align="center">
      <AccessLink colors={colors} onClick={onOtherMethod}>
        {copy.approval.otherMethod}
      </AccessLink>
    </AccessHint>
  );
  const chip = <AccessIdentityChip email={email} changeLabel={copy.common.change} onChange={onChangeEmail} colors={colors} />;
  const again = (
    <AccessPrimaryButton type="button" colors={colors} onClick={onAgain}>
      {copy.approval.again}
    </AccessPrimaryButton>
  );
  const views = {
    [APPROVAL_WAIT_STATES.idle]: () => views[APPROVAL_WAIT_STATES.requesting](),
    [APPROVAL_WAIT_STATES.requesting]: () => (
      <>
        <AccessHeading title={copy.approval.title} lead={copy.approval.lead} colors={colors} headingRef={headingRef} />
        {chip}
        <Box className="veripass-d-flex veripass-justify-content-center" sx={{ minHeight: 120, alignItems: 'center' }}>
          <AccessSpinner label={copy.approval.requesting} colors={colors} />
        </Box>
        {otherMethod}
      </>
    ),
    [APPROVAL_WAIT_STATES.waiting]: () => (
      <>
        <AccessHeading title={copy.approval.title} lead={copy.approval.lead} colors={colors} headingRef={headingRef} />
        {chip}
        <ApprovalNumber
          number={approval.number}
          label={fill(copy.approval.numberLabel, { number: approval.number })}
          colors={colors}
        />
        <ApprovalCountdown
          text={fill(copy.approval.waiting, { time: formatCountdown(approval.secondsLeft) })}
          part={approval.total ? Math.round((approval.secondsLeft / approval.total) * 100) : 0}
          colors={colors}
        />
        <AccessHint colors={colors} align="center">
          {copy.approval.closedHint}
        </AccessHint>
        {otherMethod}
      </>
    ),
    [APPROVAL_WAIT_STATES.denied]: () => (
      <>
        <AccessHeading
          title={copy.approval.deniedTitle}
          lead={copy.approval.deniedLead}
          colors={colors}
          headingRef={headingRef}
        />
        {chip}
        <AccessNotice tone="error">{copy.approval.deniedNotice}</AccessNotice>
        {again}
        {otherMethod}
      </>
    ),
    [APPROVAL_WAIT_STATES.expired]: () => (
      <>
        <AccessHeading
          title={copy.approval.expiredTitle}
          lead={copy.approval.expiredLead}
          colors={colors}
          headingRef={headingRef}
        />
        {chip}
        {again}
        {otherMethod}
      </>
    ),
    [APPROVAL_WAIT_STATES.failed]: () => (
      <>
        <AccessHeading title={copy.approval.title} lead={copy.approval.lead} colors={colors} headingRef={headingRef} />
        {chip}
        <AccessNotice tone="error">{copy.approval.failed}</AccessNotice>
        {again}
        {otherMethod}
      </>
    ),
  };

  return <AccessStack gap={20}>{views[approval.status]()}</AccessStack>;
};

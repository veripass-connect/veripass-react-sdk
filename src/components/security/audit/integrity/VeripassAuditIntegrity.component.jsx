import React, { useId } from 'react';
import { Box } from '@mui/material';
import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined';
import ExpandLessOutlinedIcon from '@mui/icons-material/ExpandLessOutlined';
import ExpandMoreOutlinedIcon from '@mui/icons-material/ExpandMoreOutlined';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import {
  SecurityActions,
  SecurityButton,
  SecurityEntry,
  SecurityFailure,
  SecurityHint,
  SecurityRow,
} from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { LIST_STATES } from '@components/security/account/shared/security-flow';
import { OrganizationCopyLine } from '@components/security/organization/shared/elements/VeripassOrganizationSecurityElements.component';
import { PeopleDialog } from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import { AuditFacts } from '../shared/elements/VeripassAuditElements.component';
import { VERIFY_STATES, brokenReasonOf, countOf, sealMomentOf } from '../shared/organization-audit-flow';
import { listTextOf, sealDayTextOf, sealSummaryOf } from '../shared/organization-audit-telling';

const RECORD_WIDTH = 760;

function summaryOf({ integrity, texts, locale }) {
  if (integrity.isVerifying) {
    return texts.running;
  }

  if (!integrity.seals.length) {
    return integrity.state === LIST_STATES.ready ? texts.noSeals : '';
  }

  return fill(integrity.broken ? texts.sealedUntilOnly : texts.sealedUntil, { day: sealDayTextOf(integrity.seals[0], locale) });
}

function verifiedTextOf({ integrity, texts, locale }) {
  const { state, result } = integrity.verification;

  if (state !== VERIFY_STATES.done || !result?.valid) {
    return '';
  }

  const text = result.seals ? texts.holds : texts.holdsUnsealed;

  return fill(result.unsealed ? text : texts.holdsSealed, {
    entries: countOf(result.entries, locale),
    seals: fill(result.seals === 1 ? texts.sealsCheckedOne : texts.sealsChecked, { count: countOf(result.seals, locale) }),
    unsealed: countOf(result.unsealed, locale),
  });
}

const Broken = ({ broken, onOpenEntry, onExport, look }) => {
  const { copy, colors, locale } = look;
  const texts = copy.audit;
  const sequence = countOf(broken.sequence, locale);

  return (
    <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '10px' }}>
      <AccessNotice tone="error">
        {fill(texts.integrity.brokenAt, { sequence, reason: texts.broken[brokenReasonOf(broken.reason)] })}
      </AccessNotice>
      <SecurityHint colors={colors}>{fill(texts.integrity.brokenNote, { sequence })}</SecurityHint>
      <SecurityActions>
        <SecurityButton colors={colors} onClick={() => onOpenEntry(broken.sequence)}>
          {fill(texts.integrity.openEntry, { sequence })}
        </SecurityButton>
        <SecurityButton colors={colors} onClick={onExport}>
          {texts.integrity.export}
        </SecurityButton>
      </SecurityActions>
    </Box>
  );
};

function noticeOf({ integrity, onOpenEntry, onExport, look }) {
  const texts = look.copy.audit;

  if (integrity.broken) {
    return <Broken broken={integrity.broken} onOpenEntry={onOpenEntry} onExport={onExport} look={look} />;
  }

  if (integrity.verification.state === VERIFY_STATES.failed) {
    return (
      <SecurityFailure
        message={texts.integrity.verifyFailed}
        retryLabel={texts.panel.retry}
        onRetry={integrity.verify}
        colors={look.colors}
      />
    );
  }

  if (integrity.state === LIST_STATES.failed) {
    return (
      <SecurityFailure
        message={texts.integrity.sealsFailed}
        retryLabel={texts.panel.retry}
        onRetry={integrity.reload}
        colors={look.colors}
      />
    );
  }

  return null;
}

/**
 * The row of the integrity of the log: until when it is sealed, the check of the whole chain and
 * the seals of its days, which open under the row.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.integrity What `useAuditIntegrity` returns.
 * @param {Object} props.open `{ isOpen, toggle }` of `useSecurityOpen`.
 * @param {Function} props.onOpenEntry Called with the number of the entry a broken chain points at.
 * @param {Function} props.onExport Opens the export.
 * @param {Object} props.look `{ copy, colors, locale }`.
 * @param {string} [props.as='div'] The element of the row.
 */
export const VeripassAuditIntegrityRow = ({ integrity, open, onOpenEntry, onExport, look, as = 'div' }) => {
  const { copy, colors, locale } = look;
  const texts = copy.audit.integrity;
  const hasSeals = integrity.seals.length > 0;
  const regionId = useId();

  return (
    <SecurityRow
      as={as}
      icon={ShieldOutlinedIcon}
      title={texts.title}
      summary={summaryOf({ integrity, texts, locale })}
      strong={verifiedTextOf({ integrity, texts, locale })}
      colors={colors}
      isOpen={open.isOpen && hasSeals}
      regionId={regionId}
      notice={noticeOf({ integrity, onOpenEntry, onExport, look })}
      action={
        <Box className="veripass-d-flex veripass-flex-wrap" sx={{ gap: '8px' }}>
          <SecurityButton
            colors={colors}
            onClick={integrity.verify}
            disabled={integrity.isVerifying}
            lead={
              integrity.isVerifying ? (
                <AccessTimeOutlinedIcon sx={{ fontSize: 16 }} />
              ) : (
                <ShieldOutlinedIcon sx={{ fontSize: 16 }} />
              )
            }
          >
            {integrity.isVerifying ? texts.verifying : texts.verify}
          </SecurityButton>
          {hasSeals && (
            <SecurityButton
              colors={colors}
              onClick={open.toggle}
              aria-expanded={open.isOpen}
              aria-controls={regionId}
              lead={
                open.isOpen ? <ExpandLessOutlinedIcon sx={{ fontSize: 16 }} /> : <ExpandMoreOutlinedIcon sx={{ fontSize: 16 }} />
              }
            >
              {open.isOpen ? copy.common.collapse : texts.seeSeals}
            </SecurityButton>
          )}
        </Box>
      }
    >
      {integrity.shownSeals.map((seal) => (
        <SecurityEntry
          key={seal.id}
          title={sealDayTextOf(seal, locale)}
          summary={sealSummaryOf(seal, copy.audit, { locale })}
          colors={colors}
          action={
            <SecurityButton
              colors={colors}
              onClick={() => integrity.openSeal(seal)}
              aria-label={fill(texts.openNamed, { day: sealDayTextOf(seal, locale) })}
            >
              {texts.open}
            </SecurityButton>
          }
        />
      ))}
      <SecurityActions>
        {integrity.hasMoreSeals && (
          <SecurityButton colors={colors} onClick={integrity.showMore}>
            {texts.olderSeals}
          </SecurityButton>
        )}
        {integrity.hasMoreSeals && (
          <SecurityHint colors={colors}>
            {fill(texts.showingSeals, {
              shown: countOf(integrity.shownSeals.length, locale),
              total: countOf(integrity.total, locale),
            })}
          </SecurityHint>
        )}
      </SecurityActions>
      <SecurityHint colors={colors}>{texts.note}</SecurityHint>
    </SecurityRow>
  );
};

/**
 * A seal of the log, opened: the entries it fixes, when it was put, what signs it and its
 * fingerprints.
 *
 * @component
 * @param {Object} props
 * @param {Object|null} props.seal The seal, or null while the dialog is closed.
 * @param {string} props.organizationName The organization, for the sentence.
 * @param {Function} props.onClose Closes the dialog.
 * @param {Object} props.look `{ copy, colors, locale }`.
 */
export const VeripassAuditSealDialog = ({ seal, organizationName, onClose, look }) => {
  const { copy, colors, locale } = look;
  const texts = copy.audit.integrity;
  const [shown, setShown] = React.useState(seal);

  React.useEffect(() => {
    if (seal) {
      setShown(seal);
    }
  }, [seal]);

  if (!shown) {
    return null;
  }

  const sealedAt = sealMomentOf(shown.sealedAt, locale);
  const facts = [
    {
      key: 'entries',
      label: texts.sealEntries,
      value: fill(texts.sealEntriesValue, {
        count: countOf(shown.count, locale),
        first: countOf(shown.first, locale),
        last: countOf(shown.last, locale),
      }),
    },
    ...(sealedAt.day ? [{ key: 'sealedAt', label: texts.sealedAt, value: fill(texts.sealedAtValue, sealedAt) }] : []),
    { key: 'signatures', label: texts.signatures, value: listTextOf(shown.algorithms, locale) },
  ];

  return (
    <PeopleDialog
      isOpen={Boolean(seal)}
      title={fill(texts.sealTitle, { day: sealDayTextOf(shown, locale) })}
      lead={organizationName ? fill(texts.sealLead, { organization: organizationName }) : texts.sealLeadNoName}
      onClose={onClose}
      width={RECORD_WIDTH}
      colors={colors}
      copy={copy}
      actions={
        <SecurityButton colors={colors} onClick={onClose}>
          {copy.common.close}
        </SecurityButton>
      }
    >
      <AuditFacts facts={facts} colors={colors} />
      <OrganizationCopyLine label={texts.sealHash} value={shown.hash} colors={colors} copy={copy} />
      <OrganizationCopyLine label={texts.lastHash} value={shown.lastHash} colors={colors} copy={copy} />
      {shown.previousSealHash && (
        <OrganizationCopyLine label={texts.previousSealHash} value={shown.previousSealHash} colors={colors} copy={copy} />
      )}
    </PeopleDialog>
  );
};

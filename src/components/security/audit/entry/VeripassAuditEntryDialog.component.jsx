import React from 'react';
import { Box } from '@mui/material';
import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined';
import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { SecurityButton } from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { OrganizationCopyLine } from '@components/security/organization/shared/elements/VeripassOrganizationSecurityElements.component';
import {
  PeopleDialog,
  PeopleEmpty,
  PeopleLink,
  PeopleSkeleton,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import { ENTRY_STATES } from '../activity/useAuditActivity.hook';
import { AuditFacts, AuditMarkedLine, AuditOutcome, AuditProof } from '../shared/elements/VeripassAuditElements.component';
import {
  FACT_KINDS,
  countOf,
  factsOf,
  isSealedBefore,
  rowMomentOf,
  sealOfEntry,
  toneOf,
} from '../shared/organization-audit-flow';
import {
  deviceTextOf,
  entryMomentTextOf,
  entryTitleOf,
  factTextOf,
  listTextOf,
  outcomeTextOf,
  sealDayTextOf,
  whereTextOf,
  whoTextOf,
} from '../shared/organization-audit-telling';

const RECORD_WIDTH = 760;
const RECORD_HEIGHT = 640;
const AFTER_WHO = 'forPerson';

function factsToShow({ entry, texts, words, look }) {
  const device = deviceTextOf(entry, texts);
  const where = whereTextOf(entry, texts, look);
  const own = factsOf(entry).map((fact) => ({
    key: fact.key,
    label: texts.facts[fact.key],
    value: factTextOf(fact, texts, { ...words, locale: look.locale }),
    isCode: fact.kind === FACT_KINDS.code,
  }));

  return [
    { key: 'who', label: texts.entry.who, value: whoTextOf(entry, texts, words) },
    ...own.filter((fact) => fact.key === AFTER_WHO),
    { key: 'where', label: texts.entry.where, value: device ? `${where}. ${device}` : where },
    {
      key: 'outcome',
      label: texts.entry.outcome,
      value: (
        <AuditOutcome tone={toneOf(entry)} colors={look.colors}>
          {outcomeTextOf(entry, texts)}
        </AuditOutcome>
      ),
    },
    ...own.filter((fact) => fact.key !== AFTER_WHO),
  ];
}

const SealLine = ({ entry, seals, onOpenSeal, look }) => {
  const { copy, colors, locale } = look;
  const texts = copy.audit.entry;
  const seal = sealOfEntry(entry, seals);

  if (seal) {
    return (
      <AuditMarkedLine
        icon={ShieldOutlinedIcon}
        colors={colors}
        action={
          <PeopleLink colors={colors} onClick={() => onOpenSeal(seal)}>
            {texts.seeSeal}
          </PeopleLink>
        }
      >
        {fill(texts.sealed, { day: sealDayTextOf(seal, locale), algorithms: listTextOf(seal.algorithms, locale) })}
      </AuditMarkedLine>
    );
  }

  return isSealedBefore(entry, seals) ? (
    <AuditMarkedLine icon={ShieldOutlinedIcon} colors={colors}>
      {texts.sealedBefore}
    </AuditMarkedLine>
  ) : (
    <AuditMarkedLine icon={AccessTimeOutlinedIcon} colors={colors}>
      {rowMomentOf(entry.at).kind === 'today' ? texts.unsealed : texts.unsealedPast}
    </AuditMarkedLine>
  );
};

/**
 * One entry of the log, opened: who did it, from where, how it ended, what it holds and the proof
 * that ties it to the chain. An entry the person may not see says so in the same dialog.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.dialog `{ isOpen, state, entry }` of `useAuditActivity`.
 * @param {Object[]} props.seals The seals known, to say which one the entry is inside of.
 * @param {Object} props.words `{ titles, names, clientNames, resourceNames }`.
 * @param {string} props.organizationName The organization, for the sentences.
 * @param {Function} props.onOpenSeal Called with the seal of the entry.
 * @param {Function} props.onClose Closes the dialog.
 * @param {Object} props.look `{ copy, colors, locale }`.
 */
export const VeripassAuditEntryDialog = ({ dialog, seals, words, organizationName, onOpenSeal, onClose, look }) => {
  const { copy, colors, locale } = look;
  const texts = copy.audit;
  const { entry } = dialog;
  const isReady = dialog.state === ENTRY_STATES.ready && Boolean(entry);
  const close = (
    <SecurityButton colors={colors} onClick={onClose}>
      {copy.common.close}
    </SecurityButton>
  );

  return (
    <PeopleDialog
      isOpen={dialog.isOpen}
      title={isReady ? entryTitleOf(entry, texts, words) : texts.entry.missingDialog}
      lead={isReady ? entryMomentTextOf(entry, texts, { locale }) : ''}
      onClose={onClose}
      width={RECORD_WIDTH}
      bodyHeight={RECORD_HEIGHT}
      colors={colors}
      copy={copy}
      actions={close}
    >
      {dialog.state === ENTRY_STATES.loading && (
        <PeopleSkeleton label={texts.entry.loading} rows={6} height={36} colors={colors} />
      )}
      {dialog.state === ENTRY_STATES.missing && (
        <Box className="veripass-d-flex veripass-flex-column veripass-justify-content-center" sx={{ flex: 1, minHeight: 0 }}>
          <PeopleEmpty
            icon={BlockOutlinedIcon}
            title={texts.entry.missingTitle}
            text={organizationName ? fill(texts.entry.missing, { organization: organizationName }) : texts.entry.missingNoName}
            colors={colors}
          />
        </Box>
      )}
      {isReady && (
        <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '20px', flex: 1, minHeight: 0, overflowY: 'auto' }}>
          <AuditFacts facts={factsToShow({ entry, texts, words, look })} colors={colors} />
          <AuditProof title={texts.entry.proof} colors={colors}>
            <AuditFacts
              facts={[{ key: 'number', label: texts.entry.number, value: countOf(entry.sequence, locale) }]}
              colors={colors}
            />
            <OrganizationCopyLine label={texts.entry.hash} value={entry.hash} colors={colors} copy={copy} />
            {entry.previousHash && (
              <OrganizationCopyLine label={texts.entry.previousHash} value={entry.previousHash} colors={colors} copy={copy} />
            )}
            <SealLine entry={entry} seals={seals} onOpenSeal={onOpenSeal} look={look} />
          </AuditProof>
        </Box>
      )}
    </PeopleDialog>
  );
};

import React, { useEffect, useId, useState } from 'react';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import LanguageOutlinedIcon from '@mui/icons-material/LanguageOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessField, AccessNotice, AccessStack } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import {
  SecurityActions,
  SecurityButton,
  SecurityDialog,
  SecurityEntry,
  SecurityFailure,
  SecurityHint,
  SecurityLoading,
  SecurityRow,
  SecurityToggle,
} from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { LIST_STATES, dayOf, sentencesOf } from '@components/security/account/shared/security-flow';
import { PeopleButton } from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import { listTextOf } from '../rules/rule-texts';
import { OrganizationCopyLine, OrganizationState } from '../shared/elements/VeripassOrganizationSecurityElements.component';
import { DOMAIN_ERRORS, DOMAIN_VIEWS } from './useOrganizationDomains.hook';

const DOMAIN_LENGTH = 253;

/** "1 proved and 2 pending", leaving out a part that counts nothing. */
export function domainCountsOf(domains, { texts, locale }) {
  const proved = domains.filter((domain) => domain.isProved).length;
  const pending = domains.length - proved;
  const count = (total, one, many) => (total === 1 ? one : fill(many, { count: total }));

  return listTextOf(
    [
      proved ? count(proved, texts.provedOne, texts.provedMany) : '',
      pending ? count(pending, texts.pendingOne, texts.pendingMany) : '',
    ].filter(Boolean),
    locale,
  );
}

function summaryOf({ state, isOpen, texts, locale }) {
  if (state.state !== LIST_STATES.ready) {
    return '';
  }

  if (isOpen) {
    return texts.opened;
  }

  return state.domains.length ? sentencesOf([domainCountsOf(state.domains, { texts, locale }), texts.only]) : texts.none;
}

const AddDialog = ({ state, texts, copy, colors }) => {
  const { dialog } = state;
  const isOpen = dialog.view === DOMAIN_VIEWS.add;
  const [name, setName] = useState('');
  const error = {
    [DOMAIN_ERRORS.invalid]: texts.invalid,
    [DOMAIN_ERRORS.public]: texts.public,
    [DOMAIN_ERRORS.full]: texts.full,
    [DOMAIN_ERRORS.failed]: copy.common.actionFailed,
  }[dialog.error];

  useEffect(() => {
    setName('');
  }, [isOpen]);

  return (
    <SecurityDialog
      isOpen={isOpen}
      title={texts.addTitle}
      lead={texts.addLead}
      width={460}
      onClose={state.close}
      onSubmit={() => name.trim() && !dialog.isBusy && state.add(name)}
      colors={colors}
      copy={copy}
      actions={
        <>
          <SecurityButton colors={colors} onClick={state.close}>
            {copy.common.cancel}
          </SecurityButton>
          <SecurityButton colors={colors} kind="main" type="submit" isBusy={dialog.isBusy} disabled={!name.trim()}>
            {copy.common.continue}
          </SecurityButton>
        </>
      }
    >
      <AccessField
        id="veripass-organization-domain"
        label={texts.field}
        placeholder={texts.placeholder}
        value={name}
        onChange={(event) => setName(event.target.value.slice(0, DOMAIN_LENGTH))}
        error={error || ''}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        autoFocus
        colors={colors}
        copy={copy}
      />
    </SecurityDialog>
  );
};

const RecordDialog = ({ state, canManage, texts, copy, colors }) => {
  const { dialog } = state;
  const isOpen = dialog.view === DOMAIN_VIEWS.record;
  const domain = dialog.domain;
  const isProved = Boolean(domain?.isProved);
  const error = {
    [DOMAIN_ERRORS.notFound]: texts.notFound,
    [DOMAIN_ERRORS.taken]: texts.taken,
    [DOMAIN_ERRORS.limited]: texts.limited,
    [DOMAIN_ERRORS.failed]: copy.common.actionFailed,
  }[dialog.error];

  return (
    <SecurityDialog
      isOpen={isOpen}
      title={fill(texts.recordTitle, { domain: domain?.domain || '' })}
      lead={texts.recordLead}
      width={560}
      onClose={state.close}
      colors={colors}
      copy={copy}
      actions={
        isProved ? (
          <SecurityButton colors={colors} kind="main" onClick={state.close}>
            {copy.common.done}
          </SecurityButton>
        ) : (
          <>
            <SecurityButton colors={colors} onClick={state.close}>
              {copy.common.close}
            </SecurityButton>
            <PeopleButton
              colors={colors}
              kind="main"
              reason={canManage ? '' : copy.organization.panel.noPermission}
              onClick={state.check}
              isBusy={dialog.isBusy}
            >
              {texts.checkNow}
            </PeopleButton>
          </>
        )
      }
    >
      <AccessStack gap={14}>
        {isProved && <AccessNotice tone="done">{texts.provedNotice}</AccessNotice>}
        {!isProved && error && (
          <AccessNotice tone={dialog.error === DOMAIN_ERRORS.notFound ? 'warn' : 'error'}>{error}</AccessNotice>
        )}
        <OrganizationCopyLine label={texts.recordName} value={domain?.recordName || ''} colors={colors} copy={copy} />
        <OrganizationCopyLine label={texts.recordValue} value={domain?.recordValue || ''} colors={colors} copy={copy} />
      </AccessStack>
    </SecurityDialog>
  );
};

/**
 * The row of the email domains of an organization, opened in its place, with its dialogs.
 * `state` is what `useOrganizationDomains` answers.
 */
export const OrganizationDomainsRow = ({ state, open, canManage, copy, colors, locale, as = 'div' }) => {
  const regionId = useId();
  const texts = copy.organization.domains;
  const reason = canManage ? '' : copy.organization.panel.noPermission;
  const isReady = state.state === LIST_STATES.ready;
  const isEmpty = isReady && !state.domains.length;
  const { dialog } = state;
  const add = (
    <PeopleButton colors={colors} reason={reason} onClick={state.openAdd} lead={<AddOutlinedIcon sx={{ fontSize: 16 }} />}>
      {texts.add}
    </PeopleButton>
  );

  return (
    <>
      <SecurityRow
        as={as}
        icon={LanguageOutlinedIcon}
        title={texts.title}
        summary={summaryOf({ state, isOpen: open.isOpen, texts, locale })}
        summaryShort={isReady && !open.isOpen && state.domains.length ? domainCountsOf(state.domains, { texts, locale }) : ''}
        isOpen={open.isOpen && !isEmpty}
        regionId={regionId}
        colors={colors}
        action={
          isEmpty ? (
            add
          ) : (
            <SecurityToggle
              isOpen={open.isOpen}
              onToggle={open.toggle}
              controls={regionId}
              copy={copy}
              colors={colors}
              label={texts.title}
            />
          )
        }
      >
        {state.state === LIST_STATES.loading && <SecurityLoading label={copy.common.loading} colors={colors} />}
        {state.state === LIST_STATES.failed && (
          <SecurityFailure
            message={copy.common.loadFailed}
            retryLabel={copy.common.retry}
            onRetry={state.reload}
            colors={colors}
          />
        )}
        {isReady &&
          state.domains.map((domain) => (
            <SecurityEntry
              key={domain.id}
              title={domain.domain}
              summary={
                domain.isProved
                  ? domain.provedAt
                    ? fill(texts.provedOn, { day: dayOf(domain.provedAt, locale) })
                    : texts.proved
                  : texts.missing
              }
              colors={colors}
              action={
                <>
                  <OrganizationState colors={colors} tone={domain.isProved ? 'done' : 'warn'}>
                    {domain.isProved ? texts.proved : texts.pending}
                  </OrganizationState>
                  {!domain.isProved && (
                    <SecurityButton colors={colors} onClick={() => state.openRecord(domain)}>
                      {texts.seeRecord}
                    </SecurityButton>
                  )}
                  <PeopleButton
                    colors={colors}
                    kind="danger"
                    reason={reason}
                    onClick={() => state.openRemove(domain)}
                    aria-label={fill(texts.removeNamed, { name: domain.domain })}
                  >
                    {texts.remove}
                  </PeopleButton>
                </>
              }
            />
          ))}
        {isReady && <SecurityActions>{add}</SecurityActions>}
        {isReady && <SecurityHint colors={colors}>{texts.note}</SecurityHint>}
      </SecurityRow>
      <AddDialog state={state} texts={texts} copy={copy} colors={colors} />
      <RecordDialog state={state} canManage={canManage} texts={texts} copy={copy} colors={colors} />
      <SecurityDialog
        isOpen={dialog.view === DOMAIN_VIEWS.remove}
        title={fill(texts.removeTitle, { name: dialog.domain?.domain || '' })}
        lead={texts.removeLead}
        onClose={state.close}
        colors={colors}
        copy={copy}
        actions={
          <>
            <SecurityButton colors={colors} onClick={state.close}>
              {copy.common.cancel}
            </SecurityButton>
            <SecurityButton colors={colors} kind="danger" onClick={state.remove} isBusy={dialog.isBusy}>
              {texts.removeAction}
            </SecurityButton>
          </>
        }
      >
        {dialog.error && dialog.view === DOMAIN_VIEWS.remove && (
          <AccessNotice tone="error">{copy.common.actionFailed}</AccessNotice>
        )}
      </SecurityDialog>
    </>
  );
};

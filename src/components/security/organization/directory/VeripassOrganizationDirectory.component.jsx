import React, { useEffect, useId, useState } from 'react';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import SyncAltOutlinedIcon from '@mui/icons-material/SyncAltOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessField, AccessNotice, AccessStack } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { AccessPicker } from '@components/auth/access/shared/picker/VeripassAccessPicker.component';
import {
  SecurityActions,
  SecurityButton,
  SecurityDialog,
  SecurityEntry,
  SecurityFailure,
  SecurityHint,
  SecurityLoading,
  SecurityRow,
  SecuritySecret,
  SecurityToggle,
} from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { LIST_STATES, dayOf, sentencesOf } from '@components/security/account/shared/security-flow';
import { PeopleButton } from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import { OrganizationCopyLine } from '../shared/elements/VeripassOrganizationSecurityElements.component';
import { DIRECTORY_KEY_LIFETIMES } from '../shared/organization-security-flow';
import { DIRECTORY_VIEWS } from './useOrganizationDirectory.hook';

const NAME_LENGTH = 80;
const YEAR_DAYS = 365;

function summaryOf({ state, isOpen, hasProvedDomain, texts }) {
  if (state.state !== LIST_STATES.ready) {
    return '';
  }

  if (!state.isEnabled) {
    return texts.unavailable;
  }

  if (isOpen) {
    return texts.opened;
  }

  if (!state.keys.length) {
    return hasProvedDomain ? texts.none : texts.needsDomain;
  }

  return state.keys.length === 1 ? texts.summaryOne : fill(texts.summary, { count: state.keys.length });
}

function lifeLabelOf(days, texts) {
  if (!days) {
    return texts.lifeNever;
  }

  return days === YEAR_DAYS ? texts.lifeYear : fill(texts.lifeDays, { count: days });
}

const CreateDialog = ({ state, organizationName, texts, copy, colors }) => {
  const { dialog } = state;
  const isOpen = dialog.view === DIRECTORY_VIEWS.create;
  const [name, setName] = useState('');
  const [days, setDays] = useState(0);

  useEffect(() => {
    setName('');
    setDays(0);
  }, [isOpen]);

  return (
    <SecurityDialog
      isOpen={isOpen}
      title={texts.createTitle}
      lead={fill(texts.createLead, { organization: organizationName })}
      width={460}
      onClose={state.close}
      onSubmit={() => name.trim() && !dialog.isBusy && state.create({ name: name.trim(), days })}
      colors={colors}
      copy={copy}
      actions={
        <>
          <SecurityButton colors={colors} onClick={state.close}>
            {copy.common.cancel}
          </SecurityButton>
          <SecurityButton colors={colors} kind="main" type="submit" isBusy={dialog.isBusy} disabled={!name.trim()}>
            {texts.createAction}
          </SecurityButton>
        </>
      }
    >
      <AccessStack gap={14}>
        {dialog.error && <AccessNotice tone="error">{texts.createFailed}</AccessNotice>}
        <AccessField
          id="veripass-organization-directory-key-name"
          label={texts.name}
          placeholder={texts.namePlaceholder}
          value={name}
          onChange={(event) => setName(event.target.value.slice(0, NAME_LENGTH))}
          autoComplete="off"
          autoFocus
          colors={colors}
          copy={copy}
        />
        <AccessPicker
          id="veripass-organization-directory-key-life"
          label={texts.life}
          value={days}
          options={DIRECTORY_KEY_LIFETIMES.map((value) => ({ value, label: lifeLabelOf(value, texts) }))}
          onChange={setDays}
          hint={texts.lifeHint}
          noOptionsText={copy.common.noOptions}
          colors={colors}
        />
      </AccessStack>
    </SecurityDialog>
  );
};

/**
 * The row of the directory of an organization (SCIM), opened in its place, with its dialogs. When
 * this service does not offer it the row stays, closed, and says so. `state` is what
 * `useOrganizationDirectory` answers.
 */
export const OrganizationDirectoryRow = ({
  state,
  open,
  canManage,
  hasProvedDomain = true,
  organizationName = '',
  copy,
  colors,
  locale,
  as = 'div',
}) => {
  const regionId = useId();
  const texts = copy.organization.directory;
  const isReady = state.state === LIST_STATES.ready;
  const isOff = isReady && !state.isEnabled;
  const isEmpty = isReady && state.isEnabled && !state.keys.length;
  const { dialog } = state;
  const createReason =
    (!canManage && copy.organization.panel.noPermission) ||
    (isOff && texts.unavailable) ||
    (!hasProvedDomain && texts.needsDomain) ||
    (state.isFull && fill(texts.full, { count: state.maxTokens })) ||
    '';
  const create = (
    <PeopleButton
      colors={colors}
      reason={createReason}
      onClick={state.openCreate}
      lead={<AddOutlinedIcon sx={{ fontSize: 16 }} />}
    >
      {texts.create}
    </PeopleButton>
  );

  return (
    <>
      <SecurityRow
        as={as}
        icon={SyncAltOutlinedIcon}
        title={texts.title}
        summary={summaryOf({ state, isOpen: open.isOpen, hasProvedDomain, texts })}
        summaryShort={
          isReady && state.isEnabled && !open.isOpen && state.keys.length
            ? state.keys.length === 1
              ? texts.summaryShortOne
              : fill(texts.summaryShort, { count: state.keys.length })
            : ''
        }
        isOpen={open.isOpen && !isOff && !isEmpty}
        regionId={regionId}
        colors={colors}
        action={
          isOff || isEmpty ? (
            create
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
        {isReady && state.isEnabled && (
          <OrganizationCopyLine label={texts.address} value={state.address} colors={colors} copy={copy} />
        )}
        {isReady &&
          state.keys.map((key) => (
            <SecurityEntry
              key={key.id}
              title={key.name}
              summary={sentencesOf([
                key.createdAt ? fill(texts.created, { day: dayOf(key.createdAt, locale) }) : '',
                key.expiresAt ? fill(texts.expires, { day: dayOf(key.expiresAt, locale) }) : texts.noExpiry,
              ])}
              colors={colors}
              action={
                <PeopleButton
                  colors={colors}
                  kind="danger"
                  reason={canManage ? '' : copy.organization.panel.noPermission}
                  onClick={() => state.openRevoke(key)}
                  aria-label={fill(texts.revokeNamed, { name: key.name })}
                >
                  {texts.revoke}
                </PeopleButton>
              }
            />
          ))}
        {isReady && <SecurityActions>{create}</SecurityActions>}
        {isReady && <SecurityHint colors={colors}>{fill(texts.note, { count: state.maxTokens })}</SecurityHint>}
      </SecurityRow>
      <CreateDialog state={state} organizationName={organizationName} texts={texts} copy={copy} colors={colors} />
      <SecurityDialog
        isOpen={dialog.view === DIRECTORY_VIEWS.created}
        title={texts.createdTitle}
        lead={texts.createdLead}
        canClose={false}
        width={480}
        colors={colors}
        copy={copy}
        actions={
          <SecurityButton colors={colors} kind="main" onClick={state.close}>
            {copy.common.done}
          </SecurityButton>
        }
      >
        <AccessStack gap={14}>
          <SecuritySecret value={dialog.key} label={texts.keyLabel} colors={colors} copy={copy} />
          <OrganizationCopyLine label={texts.address} value={state.address} colors={colors} copy={copy} />
        </AccessStack>
      </SecurityDialog>
      <SecurityDialog
        isOpen={dialog.view === DIRECTORY_VIEWS.revoke}
        title={fill(texts.revokeTitle, { name: dialog.target?.name || '' })}
        lead={texts.revokeLead}
        onClose={state.close}
        colors={colors}
        copy={copy}
        actions={
          <>
            <SecurityButton colors={colors} onClick={state.close}>
              {copy.common.cancel}
            </SecurityButton>
            <SecurityButton colors={colors} kind="danger" onClick={state.revoke} isBusy={dialog.isBusy}>
              {texts.revoke}
            </SecurityButton>
          </>
        }
      >
        {dialog.error && dialog.view === DIRECTORY_VIEWS.revoke && (
          <AccessNotice tone="error">{copy.common.actionFailed}</AccessNotice>
        )}
      </SecurityDialog>
    </>
  );
};

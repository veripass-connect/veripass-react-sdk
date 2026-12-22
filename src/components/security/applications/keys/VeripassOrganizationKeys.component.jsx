import React, { useState } from 'react';
import KeyOutlinedIcon from '@mui/icons-material/KeyOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import {
  SecurityButton,
  SecurityDialog,
  SecurityEntry,
  SecuritySecret,
} from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { dayOf, sentencesOf, whenOf } from '@components/security/account/shared/security-flow';
import { OrganizationChoice } from '@components/security/organization/shared/elements/VeripassOrganizationSecurityElements.component';
import {
  PeopleAutocomplete,
  PeopleButton,
  PeopleField,
  PeopleFormGrid,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import { ApplicationsRow } from '../shared/elements/VeripassOrganizationApplicationsRow.component';
import { KEY_KINDS, KEY_LIFETIMES } from '../shared/organization-applications-flow';
import { KEY_VIEWS } from './useOrganizationKeys.hook';

const CREATE_WIDTH = 600;
const CREATED_WIDTH = 480;
const SMALL_WIDTH = 460;
const NAME_LENGTH = 80;
const YEAR = 365;

function usedTextOf(key, { texts, locale }) {
  const when = whenOf(key.lastUsedAt, { locale });

  if (!when) {
    return texts.neverUsed;
  }

  return when.kind === 'relative' ? fill(texts.usedRelative, { when: when.text }) : fill(texts.usedDay, { day: when.text });
}

/** A key in one line: its kind, how it ends, when it was used and when it expires. */
function keySummaryOf(key, { texts, locale }) {
  const used = usedTextOf(key, { texts, locale });

  if (key.isFromBefore) {
    return sentencesOf([texts.fromBefore, used]);
  }

  const expires = key.expiresAt ? fill(texts.expires, { day: dayOf(key.expiresAt, locale) }) : texts.noExpiry;

  return sentencesOf([texts.kinds[key.kind] || key.kind, key.hint, used, expires]);
}

function lifeLabelOf(days, texts) {
  if (!days) {
    return texts.lifeNever;
  }

  return days === YEAR ? texts.lifeYear : fill(texts.lifeDays, { count: days });
}

const CreateDialog = ({ state, organizationName, copy, colors }) => {
  const texts = copy.applications.keys;
  const { isBusy, error } = state.dialog;
  const { choices } = state;
  const [draft, setDraft] = useState({ name: '', kind: KEY_KINDS.service, projectId: '', productId: '', days: 0 });
  const [problems, setProblems] = useState({});
  const projectId = draft.projectId || (choices.projects.length === 1 ? choices.projects[0].value : '');
  const products = choices.products.filter((product) => !product.projectId || !projectId || product.projectId === projectId);
  const hasNoProjects = choices.isReady && !choices.projects.length;
  const set = (changes) => {
    setDraft((current) => ({ ...current, ...changes }));
    setProblems((current) => Object.fromEntries(Object.entries(current).filter(([field]) => !(field in changes))));
  };
  const create = () => {
    const found = { ...(draft.name.trim() ? {} : { name: true }), ...(projectId ? {} : { projectId: true }) };

    if (Object.keys(found).length) {
      setProblems(found);
      return;
    }

    state.create({ ...draft, projectId });
  };

  return (
    <SecurityDialog
      isOpen
      title={texts.createTitle}
      lead={organizationName ? fill(texts.createLead, { organization: organizationName }) : texts.createLeadNoName}
      width={CREATE_WIDTH}
      canClose={!isBusy}
      colors={colors}
      copy={copy}
      onClose={state.close}
      onSubmit={create}
      actions={
        <>
          <SecurityButton colors={colors} onClick={state.close} disabled={isBusy}>
            {copy.common.cancel}
          </SecurityButton>
          <PeopleButton colors={colors} kind="main" type="submit" isBusy={isBusy} reason={hasNoProjects ? texts.noProjects : ''}>
            {texts.create}
          </PeopleButton>
        </>
      }
    >
      {error && <AccessNotice tone="error">{texts.createFailed}</AccessNotice>}
      {hasNoProjects && <AccessNotice tone="warn">{texts.noProjects}</AccessNotice>}
      <PeopleField
        label={texts.name}
        placeholder={texts.namePlaceholder}
        value={draft.name}
        onChange={(event) => set({ name: event.target.value.slice(0, NAME_LENGTH) })}
        error={problems.name ? copy.common.required : ''}
        autoComplete="off"
        autoFocus
        colors={colors}
      />
      <OrganizationChoice
        label={texts.kind}
        value={draft.kind}
        options={Object.values(KEY_KINDS).map((kind) => ({ value: kind, label: texts.kinds[kind] }))}
        onChange={(kind) => set({ kind })}
        hint={texts.kindHint}
        colors={colors}
        copy={copy}
      />
      <PeopleFormGrid>
        <OrganizationChoice
          label={texts.project}
          value={projectId}
          options={choices.projects}
          onChange={(chosen) => set({ projectId: chosen, productId: '' })}
          error={problems.projectId ? copy.common.required : ''}
          loading={!choices.isReady}
          colors={colors}
          copy={copy}
        />
        <PeopleAutocomplete
          label={texts.product}
          options={products}
          value={products.find((product) => product.value === draft.productId) || null}
          onChange={(event, chosen) => set({ productId: chosen?.value || '' })}
          getOptionLabel={(option) => option?.label || ''}
          isOptionEqualToValue={(option, chosen) => option.value === chosen.value}
          openOnFocus
          loading={!choices.isReady}
          colors={colors}
          copy={copy}
        />
      </PeopleFormGrid>
      <OrganizationChoice
        label={texts.life}
        value={draft.days}
        options={KEY_LIFETIMES.map((days) => ({ value: days, label: lifeLabelOf(days, texts) }))}
        onChange={(days) => set({ days })}
        hint={texts.lifeHint}
        colors={colors}
        copy={copy}
      />
    </SecurityDialog>
  );
};

/** The key, the only time it is shown. It closes only on purpose. */
const CreatedDialog = ({ state, copy, colors }) => {
  const texts = copy.applications.keys;
  const { key, kind } = state.dialog;

  return (
    <SecurityDialog
      isOpen
      title={texts.createdTitle}
      lead={kind === KEY_KINDS.publishable ? texts.createdLeadPublishable : texts.createdLeadService}
      width={CREATED_WIDTH}
      canClose={false}
      colors={colors}
      copy={copy}
      onClose={state.close}
      actions={
        <SecurityButton colors={colors} kind="main" onClick={state.close}>
          {copy.common.done}
        </SecurityButton>
      }
    >
      <SecuritySecret value={key} label={texts.keyLabel} colors={colors} copy={copy} />
    </SecurityDialog>
  );
};

const RevokeDialog = ({ state, copy, colors }) => {
  const texts = copy.applications.keys;
  const { target, isBusy, error } = state.dialog;

  return (
    <SecurityDialog
      isOpen
      title={fill(texts.revokeTitle, { name: target.name })}
      lead={texts.revokeLead}
      width={SMALL_WIDTH}
      canClose={!isBusy}
      colors={colors}
      copy={copy}
      onClose={state.close}
      actions={
        <>
          <SecurityButton colors={colors} onClick={state.close} disabled={isBusy}>
            {copy.common.cancel}
          </SecurityButton>
          <SecurityButton colors={colors} kind="danger" onClick={state.revoke} isBusy={isBusy}>
            {texts.revoke}
          </SecurityButton>
        </>
      }
    >
      {error && <AccessNotice tone="error">{copy.common.actionFailed}</AccessNotice>}
    </SecurityDialog>
  );
};

/**
 * The keys that identify the products of an organization to the service. A key is shown once and
 * is never rotated: a new one replaces it and the previous one is revoked.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.state What `useOrganizationKeys` answers.
 * @param {Object} props.open What `useSecurityOpen` answers.
 * @param {boolean} props.canManage Whether the person may create and revoke keys.
 * @param {boolean} props.isReadOnly Whether the person may change nothing in the panel.
 */
export const OrganizationKeysRow = ({ state, open, organizationName, canManage, isReadOnly, as, copy, colors, locale }) => {
  const texts = copy.applications.keys;
  const { view } = state.dialog;
  const noPermission = copy.applications.panel.noPermission;

  return (
    <>
      <ApplicationsRow
        as={as}
        icon={KeyOutlinedIcon}
        texts={texts}
        listState={state.state}
        count={state.keys.length}
        open={open}
        canManage={canManage}
        isReadOnly={isReadOnly}
        addLabel={texts.create}
        onAdd={state.openCreate}
        onRetry={state.reload}
        copy={copy}
        colors={colors}
      >
        {state.keys.map((key) => (
          <SecurityEntry
            key={key.id}
            title={key.name}
            summary={keySummaryOf(key, { texts, locale })}
            colors={colors}
            action={
              <PeopleButton
                colors={colors}
                kind="danger"
                reason={canManage ? '' : noPermission}
                onClick={() => state.openRevoke(key)}
                aria-label={fill(texts.revokeNamed, { name: key.name })}
              >
                {texts.revoke}
              </PeopleButton>
            }
          />
        ))}
      </ApplicationsRow>
      {view === KEY_VIEWS.create && (
        <CreateDialog state={state} organizationName={organizationName} copy={copy} colors={colors} />
      )}
      {view === KEY_VIEWS.created && <CreatedDialog state={state} copy={copy} colors={colors} />}
      {view === KEY_VIEWS.revoke && <RevokeDialog state={state} copy={copy} colors={colors} />}
    </>
  );
};

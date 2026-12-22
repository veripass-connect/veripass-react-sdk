import React, { useEffect, useMemo, useState } from 'react';
import { Box } from '@mui/material';
import GridViewOutlinedIcon from '@mui/icons-material/GridViewOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import {
  SecurityButton,
  SecurityDialog,
  SecurityEntry,
  SecurityHint,
} from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { dayOf, sentencesOf } from '@components/security/account/shared/security-flow';
import {
  OrganizationChoice,
  OrganizationTags,
} from '@components/security/organization/shared/elements/VeripassOrganizationSecurityElements.component';
import {
  PeopleButton,
  PeopleDialog,
  PeopleField,
  PeopleFormActions,
  PeopleFormGrid,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import { ApplicationsRow } from '../shared/elements/VeripassOrganizationApplicationsRow.component';
import { minutesOf, namesOf, resourceDraftOf, resourceProblemsOf, usersOf } from '../shared/organization-applications-flow';
import { RESOURCE_ERRORS, RESOURCE_VIEWS } from './useOrganizationResources.hook';

const DIALOG_WIDTH = 640;
const SMALL_WIDTH = 460;
const NAME_LENGTH = 80;

function permissionsTextOf(count, texts) {
  if (!count) {
    return texts.permissionsNone;
  }

  return count === 1 ? texts.permissionsOne : fill(texts.permissionsCount, { count });
}

function lifeTextOf(seconds, texts) {
  const minutes = minutesOf(seconds);

  if (!minutes) {
    return fill(texts.lifeSeconds, { count: seconds });
  }

  return minutes === 1 ? texts.lifeMinute : fill(texts.lifeMinutes, { count: minutes });
}

function lifeOf(seconds, texts) {
  const minutes = minutesOf(seconds);

  return minutes > 1 ? fill(texts.lifeOfMinutes, { count: minutes }) : fill(texts.lifeOfSeconds, { count: seconds });
}

/** Who uses an API, as a sentence: "Used by 1 application and 1 service." */
function usedTextOf({ apps, services }, { texts, locale }) {
  const users = [
    apps && (apps === 1 ? texts.appsOne : fill(texts.apps, { count: apps })),
    services && (services === 1 ? texts.servicesOne : fill(texts.services, { count: services })),
  ].filter(Boolean);

  if (!users.length) {
    return texts.usedByNone;
  }

  return fill(apps + services === 1 ? texts.usedByOne : texts.usedByMany, { users: namesOf(users, locale) });
}

const RecordDialog = ({ state, clients, permissions, organizationName, canManage, copy, colors, locale }) => {
  const texts = copy.applications.resources;
  const { resource, isBusy, error } = state.dialog;
  const { catalogs } = state;
  const isNew = !resource;
  const initial = useMemo(() => resourceDraftOf(resource, catalogs), [resource, catalogs]);
  const [draft, setDraft] = useState(initial);
  const [problems, setProblems] = useState({});

  useEffect(() => {
    setDraft(initial);
    setProblems({});
  }, [initial]);

  const set = (changes) => {
    setDraft((current) => ({ ...current, ...changes }));
    setProblems((current) => Object.fromEntries(Object.entries(current).filter(([field]) => !(field in changes))));
  };
  const save = () => {
    const found = resourceProblemsOf(draft, { resource, ...catalogs });

    if (Object.keys(found).length) {
      setProblems(found);
      return;
    }

    state.save(draft);
  };

  const noPermission = copy.applications.panel.noPermission;
  const hasChanges = isNew || JSON.stringify(draft) !== JSON.stringify(initial);
  const saveReason = canManage ? (hasChanges ? '' : copy.common.unsaved) : noPermission;
  const limits = { min: catalogs.minSeconds, max: catalogs.maxSeconds };
  const identifierError =
    (error === RESOURCE_ERRORS.taken && texts.problems.taken) ||
    (problems.identifier === 'identifier' && texts.problems.identifier) ||
    (problems.identifier && copy.common.required) ||
    '';
  const failure = [RESOURCE_ERRORS.refused, RESOURCE_ERRORS.failed].includes(error) ? copy.common.saveFailed : '';
  const registered = resource?.createdAt ? fill(texts.registeredOn, { day: dayOf(resource.createdAt, locale) }) : '';
  const used = isNew ? '' : usedTextOf(usersOf(resource.identifier, clients), { texts, locale });
  const newLead = organizationName ? fill(texts.newLead, { organization: organizationName }) : texts.newLeadNoName;

  return (
    <PeopleDialog
      isOpen
      title={isNew ? texts.newTitle : resource.name}
      lead={isNew ? newLead : [registered, used].filter(Boolean).join(' ')}
      icon={GridViewOutlinedIcon}
      width={DIALOG_WIDTH}
      colors={colors}
      copy={copy}
      onClose={state.close}
      onSubmit={save}
      actions={
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <PeopleFormActions
            lead={
              isNew ? null : (
                <PeopleButton
                  colors={colors}
                  kind="danger"
                  reason={canManage ? '' : noPermission}
                  onClick={() => state.openRemove(resource)}
                >
                  {texts.remove}
                </PeopleButton>
              )
            }
          >
            <PeopleButton colors={colors} onClick={state.close} disabled={isBusy}>
              {copy.common.cancel}
            </PeopleButton>
            <PeopleButton colors={colors} kind="main" type="submit" reason={saveReason} isBusy={isBusy}>
              {isNew ? texts.registerAction : copy.common.save}
            </PeopleButton>
          </PeopleFormActions>
        </Box>
      }
    >
      {failure && <AccessNotice tone="error">{failure}</AccessNotice>}
      {isNew ? (
        <PeopleField
          label={texts.identifier}
          placeholder={texts.identifierPlaceholder}
          value={draft.identifier}
          onChange={(event) => set({ identifier: event.target.value.trim() })}
          error={identifierError}
          hint={identifierError ? '' : texts.identifierHint}
          autoComplete="off"
          autoFocus
          inputMode="url"
          colors={colors}
        />
      ) : (
        <PeopleField
          label={texts.identifier}
          value={resource.identifier}
          colors={colors}
          disabled
          inputProps={{ readOnly: true }}
        />
      )}
      <PeopleField
        label={texts.name}
        placeholder={texts.namePlaceholder}
        value={draft.name}
        onChange={(event) => set({ name: event.target.value.slice(0, NAME_LENGTH) })}
        error={problems.name ? copy.common.required : ''}
        autoComplete="off"
        disabled={!canManage}
        colors={colors}
      />
      <OrganizationTags
        label={texts.permissions}
        values={draft.permissions}
        options={permissions}
        onChange={(chosen) => set({ permissions: chosen })}
        placeholder={texts.permissionsPlaceholder}
        hint={texts.permissionsHint}
        removeLabel={(name) => fill(texts.removeTag, { name })}
        disabled={!canManage}
        colors={colors}
        copy={copy}
      />
      <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '6px' }}>
        <PeopleFormGrid>
          <PeopleField
            label={texts.seconds}
            value={draft.tokenSeconds}
            onChange={(event) => set({ tokenSeconds: event.target.value.replace(/\D/g, '').slice(0, 4) })}
            error={problems.tokenSeconds ? fill(texts.problems.seconds, limits) : ''}
            inputMode="numeric"
            autoComplete="off"
            disabled={!canManage}
            colors={colors}
          />
          <OrganizationChoice
            label={texts.algorithm}
            value={draft.algorithm}
            options={catalogs.algorithms.map((algorithm) => ({ value: algorithm, label: algorithm }))}
            onChange={(algorithm) => set({ algorithm })}
            disabled={!canManage}
            colors={colors}
            copy={copy}
          />
        </PeopleFormGrid>
        <SecurityHint colors={colors}>{fill(texts.secondsHint, limits)}</SecurityHint>
      </Box>
    </PeopleDialog>
  );
};

const RemoveDialog = ({ state, copy, colors }) => {
  const texts = copy.applications.resources;
  const { resource, isBusy, error } = state.dialog;

  return (
    <SecurityDialog
      isOpen
      title={fill(texts.removeTitle, { name: resource.name })}
      lead={fill(texts.removeLead, { life: lifeOf(resource.tokenSeconds, texts) })}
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
          <SecurityButton colors={colors} kind="danger" onClick={state.remove} isBusy={isBusy}>
            {texts.removeAction}
          </SecurityButton>
        </>
      }
    >
      {error && <AccessNotice tone="error">{copy.common.actionFailed}</AccessNotice>}
    </SecurityDialog>
  );
};

/**
 * The APIs an organization protects: what an application or a service may ask a token for. Each
 * says which permissions it offers, how long its tokens last and how they are signed.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.state What `useOrganizationResources` answers.
 * @param {Object} props.open What `useSecurityOpen` answers.
 * @param {Array} props.clients The clients of the organization, to say who uses each API.
 * @param {Array} props.permissions The permissions of the catalog, as `{ value, label }`.
 * @param {boolean} props.canManage Whether the person may change them.
 * @param {boolean} props.isReadOnly Whether the person may change nothing in the panel.
 */
export const OrganizationResourcesRow = ({
  state,
  open,
  clients,
  permissions,
  organizationName,
  canManage,
  isReadOnly,
  as,
  copy,
  colors,
  locale,
}) => {
  const texts = copy.applications.resources;
  const { view } = state.dialog;

  return (
    <>
      <ApplicationsRow
        as={as}
        icon={GridViewOutlinedIcon}
        texts={texts}
        listState={state.state}
        count={state.resources.length}
        open={open}
        canManage={canManage}
        isReadOnly={isReadOnly}
        addLabel={texts.register}
        onAdd={state.openNew}
        onRetry={state.reload}
        copy={copy}
        colors={colors}
      >
        {state.resources.map((resource) => (
          <SecurityEntry
            key={resource.id}
            title={resource.name}
            summary={sentencesOf([
              resource.identifier,
              permissionsTextOf(resource.permissions.length, texts),
              lifeTextOf(resource.tokenSeconds, texts),
            ])}
            colors={colors}
            action={
              <SecurityButton
                colors={colors}
                onClick={() => state.open(resource)}
                aria-label={fill(texts.openNamed, { name: resource.name })}
              >
                {canManage ? copy.common.open : copy.common.view}
              </SecurityButton>
            }
          />
        ))}
      </ApplicationsRow>
      {view === RESOURCE_VIEWS.record && (
        <RecordDialog
          state={state}
          clients={clients}
          permissions={permissions}
          organizationName={organizationName}
          canManage={canManage}
          copy={copy}
          colors={colors}
          locale={locale}
        />
      )}
      {view === RESOURCE_VIEWS.remove && <RemoveDialog state={state} copy={copy} colors={colors} />}
    </>
  );
};

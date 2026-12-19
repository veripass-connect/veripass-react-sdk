import React, { useEffect, useId, useMemo, useState } from 'react';
import { Box } from '@mui/material';
import AppsOutlinedIcon from '@mui/icons-material/AppsOutlined';
import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import TerminalOutlinedIcon from '@mui/icons-material/TerminalOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { SecurityHint } from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { dayOf, whenOf } from '@components/security/account/shared/security-flow';
import {
  OrganizationChoice,
  OrganizationCopyLine,
  OrganizationTags,
} from '@components/security/organization/shared/elements/VeripassOrganizationSecurityElements.component';
import {
  PeopleButton,
  PeopleDialog,
  PeopleFacts,
  PeopleField,
  PeopleFormActions,
  PeopleFormGrid,
  PeopleTabs,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import { ApplicationSealed } from '../shared/elements/VeripassOrganizationApplicationsElements.component';
import {
  ADDRESS_PROBLEMS,
  APP_TABS,
  CLIENT_FAMILIES,
  MAX_ADDRESSES,
  SERVICE_TABS,
  clientDraftOf,
  clientProblemsOf,
  isOverlapping,
  kindsOf,
  momentTextOf,
  tabOfClientProblems,
  tabsOf,
  wasRotated,
} from '../shared/organization-applications-flow';
import { usePeopleNames } from '../shared/usePeopleNames.hook';
import { CLIENT_ERRORS } from './useOrganizationClients.hook';

const DIALOG_WIDTH = 760;
const DIALOG_HEIGHT = 560;
const NAME_LENGTH = 80;
const DESCRIPTION_LENGTH = 500;

/** The sentence under a list of addresses that does not serve: which one and why. */
function addressErrorOf(found, texts) {
  if (!found) {
    return '';
  }

  if (found.problem === 'required') {
    return texts.addressProblems.required;
  }

  if (found.problem === ADDRESS_PROBLEMS.tooMany) {
    return fill(texts.addressProblems.tooMany, { count: MAX_ADDRESSES });
  }

  const which = texts.ordinals[found.position] || fill(texts.ordinalOther, { position: found.position + 1 });

  return fill(texts.addressProblems[found.problem] || texts.addressProblems.notAddress, { which });
}

const Addresses = ({ form, field, label, hint, canManage, texts, copy, colors }) => (
  <OrganizationTags
    label={label}
    values={form.draft[field]}
    onChange={(values) => form.set({ [field]: values })}
    placeholder={texts.addressPlaceholder}
    hint={hint}
    error={addressErrorOf(form.problems[field], texts)}
    removeLabel={(name) => fill(texts.removeAddress, { name })}
    disabled={!canManage}
    colors={colors}
    copy={copy}
  />
);

const Apis = ({ form, label, hint, choices, canManage, texts, copy, colors }) => (
  <OrganizationTags
    label={label}
    values={form.draft.resources}
    options={choices}
    onChange={(resources) => form.set({ resources })}
    placeholder={texts.apisPlaceholder}
    hint={hint}
    removeLabel={(name) => fill(texts.removeTag, { name })}
    disabled={!canManage}
    colors={colors}
    copy={copy}
  />
);

const DataTab = ({ form, client, family, kinds, choices, registeredBy, canManage, texts, copy, colors, locale }) => {
  const isNew = !client;
  const isService = family === CLIENT_FAMILIES.service;
  const registered = client?.createdAt ? dayOf(client.createdAt, locale) : '';

  return (
    <>
      <PeopleFormGrid>
        {isNew ? (
          <OrganizationChoice
            label={isService ? texts.kindService : texts.kindApp}
            value={form.draft.kind}
            options={kinds.map((kind) => ({ value: kind, label: texts.kindChoices[kind] || kind }))}
            onChange={(kind) => form.set({ kind })}
            colors={colors}
            copy={copy}
          />
        ) : (
          <PeopleField
            label={isService ? texts.kindService : texts.kindApp}
            value={texts.kinds[client.kind] || client.kind}
            colors={colors}
            disabled
            inputProps={{ readOnly: true }}
          />
        )}
        <PeopleField
          label={texts.name}
          placeholder={isService ? texts.namePlaceholderService : texts.namePlaceholderApp}
          value={form.draft.name}
          onChange={(event) => form.set({ name: event.target.value.slice(0, NAME_LENGTH) })}
          error={form.problems.name ? copy.common.required : ''}
          autoComplete="off"
          autoFocus={isNew}
          disabled={!canManage}
          colors={colors}
        />
      </PeopleFormGrid>
      {isNew && <SecurityHint colors={colors}>{isService ? texts.kindHintService : texts.kindHintApp}</SecurityHint>}
      <PeopleField
        label={texts.description}
        placeholder={isService ? texts.descriptionPlaceholderService : texts.descriptionPlaceholderApp}
        value={form.draft.description}
        onChange={(event) => form.set({ description: event.target.value.slice(0, DESCRIPTION_LENGTH) })}
        autoComplete="off"
        disabled={!canManage}
        colors={colors}
      />
      {isNew && !isService && (
        <Addresses
          form={form}
          field="redirectUris"
          label={texts.redirect}
          hint={texts.redirectHintNew}
          canManage={canManage}
          texts={texts}
          copy={copy}
          colors={colors}
        />
      )}
      {isNew && isService && (
        <Apis
          form={form}
          label={texts.serviceApis}
          hint={texts.serviceApisHintNew}
          choices={choices}
          canManage={canManage}
          texts={texts}
          copy={copy}
          colors={colors}
        />
      )}
      {!isNew && (
        <PeopleFacts
          colors={colors}
          emptyText="—"
          facts={[
            {
              label: isService ? texts.registeredLabelService : texts.registeredLabel,
              value: registered && registeredBy ? fill(texts.registeredBy, { day: registered, name: registeredBy }) : registered,
            },
            {
              label: texts.statusLabel,
              value: isService
                ? (client.isActive && texts.activeService) || texts.inactiveService
                : (client.isActive && texts.active) || texts.inactive,
            },
          ]}
        />
      )}
    </>
  );
};

const AddressesTab = ({ form, canManage, texts, copy, colors }) => (
  <>
    <Addresses
      form={form}
      field="redirectUris"
      label={texts.redirect}
      hint={fill(texts.redirectHint, { count: MAX_ADDRESSES })}
      canManage={canManage}
      texts={texts}
      copy={copy}
      colors={colors}
    />
    <Addresses
      form={form}
      field="logoutUris"
      label={texts.logout}
      hint={texts.logoutHint}
      canManage={canManage}
      texts={texts}
      copy={copy}
      colors={colors}
    />
  </>
);

const AsksTab = ({ form, choices, canManage, texts, copy, colors }) => (
  <>
    <Apis
      form={form}
      label={texts.apis}
      hint={texts.apisHint}
      choices={choices}
      canManage={canManage}
      texts={texts}
      copy={copy}
      colors={colors}
    />
    <PeopleFacts
      colors={colors}
      facts={[
        { label: texts.howLabel, value: texts.how },
        { label: texts.renewLabel, value: texts.renew },
      ]}
    />
  </>
);

const PermissionsTab = ({ form, choices, permissions, organizationName, canManage, texts, copy, colors }) => (
  <>
    {!form.draft.resources.length && <AccessNotice tone="warn">{texts.noApi}</AccessNotice>}
    <Apis
      form={form}
      label={texts.serviceApis}
      hint={texts.serviceApisHint}
      choices={choices}
      canManage={canManage}
      texts={texts}
      copy={copy}
      colors={colors}
    />
    <OrganizationTags
      label={texts.permissions}
      values={form.draft.permissions}
      options={permissions}
      onChange={(chosen) => form.set({ permissions: chosen })}
      placeholder={texts.permissionsPlaceholder}
      hint={organizationName ? fill(texts.permissionsHint, { organization: organizationName }) : texts.permissionsHintNoName}
      removeLabel={(name) => fill(texts.removeTag, { name })}
      disabled={!canManage}
      colors={colors}
      copy={copy}
    />
  </>
);

const CredentialsTab = ({ client, family, address, canManage, onRotate, noPermission, texts, copy, colors, locale }) => {
  if (!client) {
    return <SecurityHint colors={colors}>{texts.credentialsNew}</SecurityHint>;
  }

  const day = dayOf(client.secretRotatedAt || client.createdAt, locale);
  const when = whenOf(client.secretRotatedAt, { locale });
  const rotatedText = when?.kind === 'relative' ? fill(texts.rotatedWhen, { when: when.text }) : fill(texts.rotatedOn, { day });
  const rotated = wasRotated(client) ? rotatedText : fill(texts.neverRotated, { day });
  const previous = isOverlapping(client)
    ? fill(texts.previousUntil, { moment: momentTextOf(client.previousSecretExpiresAt, locale) })
    : '';

  return (
    <>
      <OrganizationCopyLine label={texts.clientId} value={client.id} colors={colors} copy={copy} />
      {client.hasSecret ? (
        <>
          <ApplicationSealed
            label={texts.secret}
            icon={LockOutlinedIcon}
            text={client.secretHint ? fill(texts.stored, { hint: client.secretHint }) : texts.storedNoHint}
            colors={colors}
            action={
              <PeopleButton colors={colors} reason={canManage ? '' : noPermission} onClick={onRotate}>
                {texts.rotate}
              </PeopleButton>
            }
          />
          <SecurityHint colors={colors}>{[rotated, previous].filter(Boolean).join(' ')}</SecurityHint>
        </>
      ) : (
        <ApplicationSealed
          label={texts.secret}
          icon={BlockOutlinedIcon}
          text={texts.noSecret}
          colors={colors}
          action={
            <PeopleButton colors={colors} reason={texts.noSecret}>
              {texts.rotate}
            </PeopleButton>
          }
        />
      )}
      {address && (
        <OrganizationCopyLine
          label={family === CLIENT_FAMILIES.service ? texts.addressService : texts.address}
          value={address}
          colors={colors}
          copy={copy}
        />
      )}
    </>
  );
};

/**
 * The record of an application or of a service of the organization: its details, where a person
 * comes back to, what it may ask for and its credentials. The same record registers a new one.
 * The kind is chosen once; the secret is never shown here, only replaced.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.state What `useOrganizationClients` answers.
 * @param {Object} props.services The services of the panel, to name who registered it.
 * @param {Array} props.resources The APIs it can be given, as `{ value, label }`.
 * @param {Array} props.permissions The permissions of the catalog, as `{ value, label }`.
 * @param {string} props.organizationName The organization, for the sentences.
 * @param {boolean} props.canManage Whether the person may change it.
 */
export const OrganizationClientDialog = ({
  state,
  services,
  resources,
  permissions,
  organizationName,
  canManage,
  copy,
  colors,
  locale,
}) => {
  const texts = copy.applications.client;
  const idPrefix = useId();
  const { dialog } = state;
  const { client, family } = dialog;
  const isNew = !client;
  const isService = family === CLIENT_FAMILIES.service;
  const kinds = useMemo(() => kindsOf(state.catalogs, family), [state.catalogs, family]);
  const initial = useMemo(() => clientDraftOf(client, { family }), [client, family]);
  const [draft, setDraft] = useState(initial);
  const [tab, setTab] = useState(dialog.tab);
  const [problems, setProblems] = useState({});
  const names = usePeopleNames({ services, ids: client?.registeredBy ? [client.registeredBy] : [] });

  useEffect(() => {
    setDraft(initial);
    setTab(dialog.tab);
    setProblems({});
  }, [initial, dialog.tab]);

  const hasChanges = isNew || JSON.stringify(draft) !== JSON.stringify(initial);
  const form = {
    draft,
    problems,
    set: (changes) => {
      setDraft((current) => ({ ...current, ...changes }));
      setProblems((current) => Object.fromEntries(Object.entries(current).filter(([field]) => !(field in changes))));
    },
  };

  const save = () => {
    const found = clientProblemsOf(draft);

    if (Object.keys(found).length) {
      setProblems(found);
      setTab(tabOfClientProblems(found, { isNew }) || tab);
      return;
    }

    state.save(draft);
  };

  const noPermission = copy.applications.panel.noPermission;
  const saveReason = canManage ? (hasChanges ? '' : copy.common.unsaved) : noPermission;
  const error = { [CLIENT_ERRORS.refused]: texts.refused, [CLIENT_ERRORS.failed]: copy.common.saveFailed }[dialog.error];
  const kindName = texts.kinds[isNew ? draft.kind : client.kind] || '';
  const lead = isNew
    ? texts.newLead
    : client.createdAt
      ? fill(isService ? texts.leadService : texts.lead, { kind: kindName, day: dayOf(client.createdAt, locale) })
      : kindName;
  const tabs = tabsOf(family).map((key) => ({ key, label: texts.tabs[key] }));
  const isOnCredentials = tab === APP_TABS.credentials && !isNew;
  const tabProps = { form, canManage, texts, copy, colors };

  return (
    <PeopleDialog
      isOpen
      title={isNew ? (isService ? texts.newServiceTitle : texts.newAppTitle) : client.name}
      lead={lead}
      icon={isService ? TerminalOutlinedIcon : AppsOutlinedIcon}
      width={DIALOG_WIDTH}
      bodyHeight={DIALOG_HEIGHT}
      colors={colors}
      copy={copy}
      onClose={state.close}
      onSubmit={isOnCredentials ? state.close : save}
      actions={
        <Box sx={{ flex: 1, minWidth: 0 }}>
          {isOnCredentials ? (
            <PeopleFormActions
              lead={
                <PeopleButton
                  colors={colors}
                  kind="danger"
                  reason={canManage ? '' : noPermission}
                  onClick={() => state.openRetire(client)}
                >
                  {isService ? texts.retireService : texts.retireApp}
                </PeopleButton>
              }
            >
              <PeopleButton colors={colors} onClick={state.close}>
                {copy.common.close}
              </PeopleButton>
            </PeopleFormActions>
          ) : (
            <PeopleFormActions>
              <PeopleButton colors={colors} onClick={state.close} disabled={dialog.isBusy}>
                {copy.common.cancel}
              </PeopleButton>
              <PeopleButton colors={colors} kind="main" type="submit" reason={saveReason} isBusy={dialog.isBusy}>
                {isNew ? texts.registerAction : copy.common.save}
              </PeopleButton>
            </PeopleFormActions>
          )}
        </Box>
      }
    >
      <PeopleTabs tabs={tabs} current={tab} onChange={setTab} label={texts.tabsLabel} colors={colors} idPrefix={idPrefix} />
      <Box
        role="tabpanel"
        id={`${idPrefix}-panel-${tab}`}
        aria-labelledby={`${idPrefix}-tab-${tab}`}
        className="veripass-d-flex veripass-flex-column"
        sx={{ gap: '14px', flex: 1, minHeight: 0, overflowY: 'auto', padding: '6px 2px 2px 0' }}
      >
        {error && <AccessNotice tone="error">{error}</AccessNotice>}
        {tab === APP_TABS.data && (
          <DataTab
            {...tabProps}
            client={client}
            family={family}
            kinds={kinds}
            choices={resources}
            registeredBy={names[client?.registeredBy] || ''}
            locale={locale}
          />
        )}
        {tab === APP_TABS.addresses && <AddressesTab {...tabProps} />}
        {tab === APP_TABS.asks && <AsksTab {...tabProps} choices={resources} />}
        {tab === SERVICE_TABS.permissions && (
          <PermissionsTab {...tabProps} choices={resources} permissions={permissions} organizationName={organizationName} />
        )}
        {tab === APP_TABS.credentials && (
          <CredentialsTab
            client={client}
            family={family}
            address={state.address}
            canManage={canManage}
            onRotate={() => state.openRotate(client)}
            noPermission={noPermission}
            texts={texts}
            copy={copy}
            colors={colors}
            locale={locale}
          />
        )}
      </Box>
    </PeopleDialog>
  );
};

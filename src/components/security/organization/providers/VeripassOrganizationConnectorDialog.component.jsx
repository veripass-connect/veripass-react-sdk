import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Box } from '@mui/material';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import HubOutlinedIcon from '@mui/icons-material/HubOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import {
  SecurityButton,
  SecurityEntry,
  SecurityFieldError,
  SecurityHint,
} from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { dayOf } from '@components/security/account/shared/security-flow';
import {
  PeopleButton,
  PeopleDialog,
  PeopleField,
  PeopleFormActions,
  PeopleFormGrid,
  PeopleSwitchRow,
  PeopleTabs,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import {
  OrganizationChoice,
  OrganizationCopyLine,
  OrganizationSecret,
  OrganizationTags,
} from '../shared/elements/VeripassOrganizationSecurityElements.component';
import {
  AUTH_MODES,
  CLIENT_AUTHENTICATION,
  CONNECTOR_TABS,
  PROTOCOLS,
  PROVIDER_TYPES,
  connectorDraftOf,
  connectorDraftsAllowed,
  connectorProblemsOf,
  protocolOf,
  readCertificate,
  tabOfProblems,
} from '../shared/organization-security-flow';
import { CONNECTOR_ERRORS } from './useOrganizationProviders.hook';

const DIALOG_WIDTH = 760;
const DIALOG_HEIGHT = 640;
const NAME_LENGTH = 80;
const LOGIN_ATTRIBUTES = ['mail', 'sAMAccountName', 'userPrincipalName', 'uid'];
const OBJECT_CLASSES = ['person', 'user'];
const USUAL_CLAIMS = Object.freeze({
  emailClaim: 'email',
  subjectClaim: 'sub',
  nameClaim: 'name',
  givenNameClaim: 'given_name',
  familyNameClaim: 'family_name',
});
const USUAL_ATTRIBUTES = Object.freeze({ emailAttribute: 'mail', subjectAttribute: 'entryUUID', nameAttribute: 'displayName' });

/** The names the service reads when a field is left empty, to show them in its place. */
function usualNamesOf(type) {
  const protocol = protocolOf(type);

  if (protocol === PROTOCOLS.ldap) {
    return USUAL_ATTRIBUTES;
  }

  if (protocol === PROTOCOLS.saml) {
    return { subjectClaim: 'NameID' };
  }

  return type === PROVIDER_TYPES.entra ? { ...USUAL_CLAIMS, subjectClaim: 'oid' } : USUAL_CLAIMS;
}

const problemTextOf = (problem, copy) =>
  ({
    required: copy.common.required,
    https: copy.common.https,
    address: copy.common.address,
    directoryAddress: copy.organization.connector.directoryAddress,
  })[problem] || '';

function leadOf({ connector, organizationName, texts, providerTexts, locale }) {
  if (!connector) {
    return fill(texts.newLead, { organization: organizationName });
  }

  const protocol = providerTexts.protocols[connector.protocol] || '';

  if (connector.isDraft) {
    return fill(texts.isDraft, { protocol });
  }

  if (!connector.isOn) {
    return fill(texts.isOff, { protocol });
  }

  return connector.createdAt
    ? fill(texts.connectedOn, { protocol, day: dayOf(connector.createdAt, locale) })
    : fill(texts.plain, { protocol });
}

function downloadText(text, name) {
  const address = URL.createObjectURL(new Blob([text], { type: 'application/xml' }));
  const link = document.createElement('a');

  link.href = address;
  link.download = name;
  link.click();
  URL.revokeObjectURL(address);
}

const ConnectionTab = ({ form, connector, types, isNew, copy, colors }) => {
  const texts = copy.organization.connector;
  const providerTexts = copy.organization.providers;
  const { draft, set, problems, replacing, setReplacing } = form;
  const protocol = protocolOf(draft.type);
  const isWeb = protocol === PROTOCOLS.oidc || protocol === PROTOCOLS.oauth2;
  const fileInput = useRef(null);
  const [certificateError, setCertificateError] = useState('');
  const errorOf = (field) => problemTextOf(problems[field], copy);
  const text = (field, label, extra = {}) => (
    <PeopleField
      label={label}
      value={draft[field]}
      onChange={(event) => set({ [field]: event.target.value })}
      error={errorOf(field)}
      autoComplete="off"
      colors={colors}
      {...extra}
    />
  );

  const addCertificate = async (event) => {
    const [file] = event.target.files || [];

    event.target.value = '';

    if (!file) {
      return;
    }

    const certificate = readCertificate(await file.text());

    if (!certificate) {
      setCertificateError(texts.certificateInvalid);
      return;
    }

    setCertificateError('');
    set({ certificates: [...new Set([...draft.certificates, certificate])] });
  };

  return (
    <>
      <PeopleFormGrid>
        <OrganizationChoice
          label={texts.type}
          value={draft.type}
          options={types.map((type) => ({ value: type, label: providerTexts.types[type] || type }))}
          onChange={form.chooseType}
          disabled={!isNew}
          colors={colors}
          copy={copy}
        />
        {text('name', texts.name, { placeholder: texts.namePlaceholder, inputProps: { maxLength: NAME_LENGTH } })}
      </PeopleFormGrid>
      {draft.type === PROVIDER_TYPES.oidc &&
        text('issuer', texts.issuer, { placeholder: texts.issuerPlaceholder, hint: texts.issuerHint })}
      {draft.type === PROVIDER_TYPES.entra && text('tenantId', texts.tenant, { hint: texts.tenantHint })}
      {draft.type === PROVIDER_TYPES.google && text('hostedDomain', texts.hostedDomain, { hint: texts.hostedDomainHint })}
      {protocol === PROTOCOLS.oauth2 && (
        <>
          {text('authorizationEndpoint', texts.authorizationEndpoint)}
          <PeopleFormGrid>
            {text('tokenEndpoint', texts.tokenEndpoint)}
            {text('userinfoEndpoint', texts.userinfoEndpoint)}
          </PeopleFormGrid>
        </>
      )}
      {isWeb && (
        <>
          <PeopleFormGrid>
            {text('clientId', texts.clientId)}
            <OrganizationSecret
              label={texts.clientSecret}
              value={draft.clientSecret}
              onChange={(value) => set({ clientSecret: value })}
              isStored={Boolean(connector?.hasClientSecret)}
              isReplacing={replacing.clientSecret}
              onReplace={(isOn) => setReplacing((current) => ({ ...current, clientSecret: isOn }))}
              error={errorOf('clientSecret')}
              colors={colors}
              copy={copy}
            />
          </PeopleFormGrid>
          <OrganizationTags
            label={texts.scopes}
            values={draft.scopes}
            onChange={(scopes) => set({ scopes })}
            placeholder={texts.scopesPlaceholder}
            removeLabel={(name) => fill(texts.removeNamed, { name })}
            colors={colors}
            copy={copy}
          />
          <OrganizationChoice
            label={texts.clientAuth}
            value={draft.clientAuth}
            options={Object.values(CLIENT_AUTHENTICATION).map((value) => ({ value, label: texts.clientAuthOptions[value] }))}
            onChange={(clientAuth) => set({ clientAuth })}
            colors={colors}
            copy={copy}
          />
        </>
      )}
      {protocol === PROTOCOLS.saml && (
        <>
          {text('entryPoint', texts.entryPoint)}
          {text('idpIssuer', texts.idpIssuer)}
          {draft.certificates.map((certificate, index) => (
            <SecurityEntry
              key={certificate}
              title={fill(texts.certificateNumbered, { number: index + 1 })}
              summary={`${certificate.slice(0, 28)}…`}
              colors={colors}
              action={
                <SecurityButton
                  colors={colors}
                  kind="danger"
                  onClick={() => set({ certificates: draft.certificates.filter((entry) => entry !== certificate) })}
                  aria-label={fill(texts.removeNamed, { name: fill(texts.certificateNumbered, { number: index + 1 }) })}
                >
                  {texts.remove}
                </SecurityButton>
              }
            />
          ))}
          <Box className="veripass-d-flex veripass-align-items-center veripass-flex-wrap" sx={{ gap: '12px' }}>
            <SecurityButton
              colors={colors}
              onClick={() => fileInput.current?.click()}
              lead={<AddOutlinedIcon sx={{ fontSize: 16 }} />}
            >
              {texts.certificateAdd}
            </SecurityButton>
            <SecurityHint colors={colors}>{texts.certificateHint}</SecurityHint>
            <Box
              component="input"
              ref={fileInput}
              type="file"
              accept=".pem,.cer,.crt,.cert,.txt"
              onChange={addCertificate}
              aria-label={texts.certificateAdd}
              sx={{ display: 'none' }}
            />
          </Box>
          <SecurityFieldError colors={colors}>
            {certificateError || (problems.certificates ? texts.certificateRequired : '')}
          </SecurityFieldError>
          <PeopleSwitchRow
            title={texts.forceAuthn}
            summary={texts.forceAuthnHint}
            isOn={draft.forceAuthn}
            onChange={(forceAuthn) => set({ forceAuthn })}
            colors={colors}
          />
          <PeopleSwitchRow
            title={texts.signRequests}
            summary={texts.signRequestsHint}
            isOn={draft.signRequests}
            onChange={(signRequests) => set({ signRequests })}
            colors={colors}
          />
          <PeopleSwitchRow
            title={texts.decryptAssertions}
            summary={texts.decryptAssertionsHint}
            isOn={draft.decryptAssertions}
            onChange={(decryptAssertions) => set({ decryptAssertions })}
            colors={colors}
          />
        </>
      )}
      {protocol === PROTOCOLS.ldap && (
        <>
          {text('url', texts.url, { placeholder: texts.urlPlaceholder, hint: texts.urlHint })}
          {text('baseDn', texts.baseDn)}
          <PeopleFormGrid>
            {text('bindDn', texts.bindDn)}
            <OrganizationSecret
              label={texts.bindPassword}
              value={draft.bindPassword}
              onChange={(value) => set({ bindPassword: value })}
              isStored={Boolean(connector?.hasBindPassword)}
              isReplacing={replacing.bindPassword}
              onReplace={(isOn) => setReplacing((current) => ({ ...current, bindPassword: isOn }))}
              error={errorOf('bindPassword')}
              colors={colors}
              copy={copy}
            />
          </PeopleFormGrid>
          <PeopleFormGrid>
            <OrganizationChoice
              label={texts.loginAttribute}
              value={draft.loginAttribute || LOGIN_ATTRIBUTES[0]}
              options={LOGIN_ATTRIBUTES.map((value) => ({ value, label: value }))}
              onChange={(loginAttribute) => set({ loginAttribute })}
              colors={colors}
              copy={copy}
            />
            <OrganizationChoice
              label={texts.objectClass}
              value={draft.objectClass || OBJECT_CLASSES[0]}
              options={OBJECT_CLASSES.map((value) => ({ value, label: value }))}
              onChange={(objectClass) => set({ objectClass })}
              colors={colors}
              copy={copy}
            />
          </PeopleFormGrid>
        </>
      )}
      {isNew && protocol !== PROTOCOLS.ldap && <AccessNotice tone="info">{texts.returnNotice}</AccessNotice>}
    </>
  );
};

const PersonTab = ({ form, copy, colors }) => {
  const texts = copy.organization.connector;
  const { draft, set } = form;
  const protocol = protocolOf(draft.type);
  const usual = usualNamesOf(draft.type);
  const text = (field, label, extra = {}) => (
    <PeopleField
      label={label}
      value={draft[field]}
      onChange={(event) => set({ [field]: event.target.value })}
      placeholder={usual[field] ? fill(texts.usual, { name: usual[field] }) : undefined}
      autoComplete="off"
      colors={colors}
      {...extra}
    />
  );

  if (protocol === PROTOCOLS.ldap) {
    return (
      <>
        <SecurityHint colors={colors}>{texts.personLead}</SecurityHint>
        <PeopleFormGrid>
          {text('emailAttribute', texts.email)}
          {text('subjectAttribute', texts.subject)}
        </PeopleFormGrid>
        {text('nameAttribute', texts.fullName)}
        <AccessNotice tone="info">{texts.subjectNotice}</AccessNotice>
      </>
    );
  }

  return (
    <>
      <SecurityHint colors={colors}>{texts.personLead}</SecurityHint>
      <PeopleFormGrid>
        {text('emailClaim', texts.email)}
        {text('subjectClaim', texts.subject)}
      </PeopleFormGrid>
      {protocol === PROTOCOLS.saml ? (
        text('nameClaim', texts.fullName)
      ) : (
        <>
          <PeopleFormGrid>
            {text('nameClaim', texts.fullName)}
            {text('emailVerifiedClaim', texts.emailVerified, {
              placeholder: texts.emailVerifiedPlaceholder,
              disabled: protocol !== PROTOCOLS.oauth2,
            })}
          </PeopleFormGrid>
          <PeopleFormGrid>
            {text('givenNameClaim', texts.givenName)}
            {text('familyNameClaim', texts.familyName)}
          </PeopleFormGrid>
        </>
      )}
      <AccessNotice tone="info">{texts.subjectNotice}</AccessNotice>
    </>
  );
};

const AccessTab = ({ form, provedDomains, copy, colors }) => {
  const texts = copy.organization.connector;
  const { draft, set, problems } = form;
  const modes = [
    AUTH_MODES.hybrid,
    AUTH_MODES.externalOnly,
    ...(draft.mode === AUTH_MODES.localOnly ? [AUTH_MODES.localOnly] : []),
  ];
  // A domain already on the connector stays listed even when it is no longer proved: removing it is the person's call.
  const domains = [...new Set([...provedDomains, ...draft.domains])];

  return (
    <>
      <OrganizationChoice
        label={texts.mode}
        value={draft.mode}
        options={modes.map((value) => ({ value, label: texts.modes[value] }))}
        onChange={(mode) => set({ mode })}
        hint={draft.mode === AUTH_MODES.externalOnly ? texts.modeOnlyHint : texts.modeHybridHint}
        colors={colors}
        copy={copy}
      />
      <OrganizationTags
        label={texts.domains}
        values={draft.domains}
        options={domains.map((value) => ({ value, label: value }))}
        onChange={(chosen) => set({ domains: chosen })}
        placeholder={texts.domainsPlaceholder}
        hint={domains.length ? texts.domainsHint : texts.domainsNone}
        removeLabel={(name) => fill(texts.removeNamed, { name })}
        colors={colors}
        copy={copy}
      />
      {protocolOf(draft.type) !== PROTOCOLS.ldap && (
        <OrganizationTags
          label={texts.returns}
          values={draft.returns}
          onChange={(returns) => set({ returns })}
          placeholder={texts.returnsPlaceholder}
          hint={texts.returnsHint}
          error={problemTextOf(problems.returns, copy)}
          removeLabel={(name) => fill(texts.removeNamed, { name })}
          colors={colors}
          copy={copy}
        />
      )}
      <PeopleSwitchRow
        title={texts.isOn}
        summary={texts.isOnHint}
        isOn={draft.isOn}
        onChange={(isOn) => set({ isOn })}
        colors={colors}
      />
    </>
  );
};

const ProviderTab = ({ form, connector, serviceProvider, addresses, copy, colors }) => {
  const texts = copy.organization.connector;
  const protocol = protocolOf(form.draft.type);
  const stored = connector?.config?.redirect_uri || '';

  if (protocol === PROTOCOLS.ldap) {
    return <SecurityHint colors={colors}>{texts.directoryNothing}</SecurityHint>;
  }

  if (protocol === PROTOCOLS.saml) {
    const acs = serviceProvider?.acs_url || stored || addresses.acs;
    const entityId = serviceProvider?.entity_id || connector?.config?.sp_entity_id || acs;

    return (
      <>
        <SecurityHint colors={colors}>{texts.providerLead}</SecurityHint>
        <OrganizationCopyLine label={texts.entityId} value={entityId} colors={colors} copy={copy} />
        <OrganizationCopyLine label={texts.acs} value={acs} colors={colors} copy={copy} />
        <Box className="veripass-d-flex veripass-align-items-center veripass-flex-wrap" sx={{ gap: '12px' }}>
          <PeopleButton
            colors={colors}
            reason={serviceProvider?.metadata ? '' : texts.providerLeadNew}
            onClick={() => downloadText(serviceProvider.metadata, texts.metadataFile)}
            lead={<FileDownloadOutlinedIcon sx={{ fontSize: 16 }} />}
          >
            {texts.metadata}
          </PeopleButton>
          <SecurityHint colors={colors}>{texts.metadataHint}</SecurityHint>
        </Box>
      </>
    );
  }

  return (
    <>
      <SecurityHint colors={colors}>{texts.providerLead}</SecurityHint>
      <OrganizationCopyLine label={texts.callback} value={stored || addresses.callback} colors={colors} copy={copy} />
    </>
  );
};

/**
 * The record of an identity provider: its connection, where the data of a person come from, who
 * signs in through it and what the provider needs from this service. The same record connects a
 * new one. A setting it does not draw is kept as it is stored.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.state What `useOrganizationProviders` answers.
 * @param {string[]} props.provedDomains The domains the organization proved.
 * @param {string} props.organizationName The organization, for the sentence of a new provider.
 * @param {boolean} props.canManage Whether the person may change it.
 */
export const OrganizationConnectorDialog = ({ state, provedDomains, organizationName, canManage, copy, colors, locale }) => {
  const texts = copy.organization.connector;
  const providerTexts = copy.organization.providers;
  const idPrefix = useId();
  const { dialog, catalogs } = state;
  const { connector } = dialog;
  const isNew = !connector;
  const types = catalogs.types.length ? catalogs.types : Object.values(PROVIDER_TYPES);
  const initial = useMemo(() => connectorDraftOf(connector), [connector]);
  const [draft, setDraft] = useState(initial);
  const [tab, setTab] = useState(CONNECTOR_TABS.connection);
  const [problems, setProblems] = useState({});
  const [replacing, setReplacing] = useState({ clientSecret: false, bindPassword: false });

  useEffect(() => {
    setDraft(initial);
    setTab(CONNECTOR_TABS.connection);
    setProblems({});
    setReplacing({ clientSecret: false, bindPassword: false });
  }, [initial]);

  const hasChanges = isNew || JSON.stringify(draft) !== JSON.stringify(initial);
  const form = {
    draft,
    problems,
    replacing,
    setReplacing,
    set: (changes) => {
      setDraft((current) => ({ ...current, ...changes }));
      setProblems((current) => Object.fromEntries(Object.entries(current).filter(([field]) => !(field in changes))));
    },
    chooseType: (type) => {
      setDraft((current) => ({ ...connectorDraftOf(null, { type }), name: current.name }));
      setProblems({});
    },
  };

  const save = ({ asDraft = false } = {}) => {
    const found = connectorProblemsOf(draft, { connector, asDraft });

    if (Object.keys(found).length) {
      setProblems(found);
      setTab(tabOfProblems(found) || tab);
      return;
    }

    state.save(draft, { asDraft });
  };
  const canDraft = (isNew || connector.isDraft) && connectorDraftsAllowed(catalogs);
  const switchesOn = !isNew && connector.isDraft && draft.isOn;
  const mainLabel = isNew ? texts.connectAction : switchesOn ? texts.switchOnAction : copy.common.save;

  const reasonOf = (isChange) => (canManage ? (isChange ? '' : copy.common.unsaved) : copy.organization.panel.noPermission);
  const saveReason = reasonOf(hasChanges);
  const error = {
    [CONNECTOR_ERRORS.refused]: texts.refusedPlain,
    [CONNECTOR_ERRORS.failed]: copy.common.saveFailed,
    [CONNECTOR_ERRORS.catalogs]: copy.common.loadFailed,
  }[dialog.error];
  const title = isNew ? texts.newTitle : connector.name || providerTexts.types[connector.type] || connector.type;
  const tabs = Object.values(CONNECTOR_TABS).map((key) => ({ key, label: texts.tabs[key] }));

  return (
    <PeopleDialog
      isOpen
      title={title}
      lead={leadOf({ connector, organizationName, texts, providerTexts, locale })}
      icon={HubOutlinedIcon}
      width={DIALOG_WIDTH}
      bodyHeight={DIALOG_HEIGHT}
      colors={colors}
      copy={copy}
      onClose={state.close}
      onSubmit={() => save()}
      actions={
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <PeopleFormActions
            lead={
              !isNew && (
                <PeopleButton
                  colors={colors}
                  kind="danger"
                  reason={canManage ? '' : copy.organization.panel.noPermission}
                  onClick={() => state.openRemove(connector)}
                >
                  {texts.remove}
                </PeopleButton>
              )
            }
          >
            <PeopleButton colors={colors} onClick={state.close} disabled={dialog.isBusy}>
              {copy.common.cancel}
            </PeopleButton>
            {canDraft && (
              <PeopleButton colors={colors} reason={saveReason} disabled={dialog.isBusy} onClick={() => save({ asDraft: true })}>
                {texts.saveDraftAction}
              </PeopleButton>
            )}
            <PeopleButton
              colors={colors}
              kind="main"
              type="submit"
              reason={reasonOf(hasChanges || switchesOn)}
              isBusy={dialog.isBusy}
            >
              {mainLabel}
            </PeopleButton>
          </PeopleFormActions>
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
        {!error && connector?.isDraft && tab === CONNECTOR_TABS.connection && (
          <AccessNotice tone="info">{texts.draftNotice}</AccessNotice>
        )}
        {tab === CONNECTOR_TABS.connection && (
          <ConnectionTab form={form} connector={connector} types={types} isNew={isNew} copy={copy} colors={colors} />
        )}
        {tab === CONNECTOR_TABS.person && <PersonTab form={form} copy={copy} colors={colors} />}
        {tab === CONNECTOR_TABS.access && <AccessTab form={form} provedDomains={provedDomains} copy={copy} colors={colors} />}
        {tab === CONNECTOR_TABS.provider && (
          <ProviderTab
            form={form}
            connector={connector}
            serviceProvider={dialog.serviceProvider}
            addresses={state.addresses}
            copy={copy}
            colors={colors}
          />
        )}
      </Box>
    </PeopleDialog>
  );
};

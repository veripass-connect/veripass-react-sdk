import React from 'react';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import CloudOffOutlinedIcon from '@mui/icons-material/CloudOffOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { accessThemeOf } from '@components/auth/access/shared/access-theme';
import { AccessNotice, AccessStack } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { organizationsOf } from '@components/organization/OrganizationSwitcher/switcher-flow';
import { VeripassSecurityProof } from '@components/security/account/proof/VeripassSecurityProof.component';
import {
  SecurityButton,
  SecurityGroup,
  SecurityHeading,
  SecurityLoading,
  SecurityRoot,
} from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { LIST_STATES } from '@components/security/account/shared/security-flow';
import { useSecurityOpen } from '@components/security/account/shared/useSecurityBase.hook';
import { PeopleEmpty } from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';
import { useAuth } from '@hooks/useAuth.hook';

import { OrganizationClientDialogs } from './clients/VeripassOrganizationClientDialogs.component';
import { OrganizationAppsRow, OrganizationServicesRow } from './clients/VeripassOrganizationClients.component';
import { OrganizationGrantsRow } from './grants/VeripassOrganizationGrants.component';
import { OrganizationKeysRow } from './keys/VeripassOrganizationKeys.component';
import { OrganizationResourcesRow } from './resources/VeripassOrganizationResources.component';
import { APPLICATION_SECTIONS, grantsOfClient, peopleOf } from './shared/organization-applications-flow';
import { organizationApplicationsCopyOf } from './shared/organization-applications.copy';
import { useOrganizationApplications } from './useOrganizationApplications.hook';

const PANEL_WIDTH = 880;
const ALL_SECTIONS = Object.values(APPLICATION_SECTIONS);

function doneTextOf(change, texts) {
  return change ? texts[change.section]?.[change.change] || '' : '';
}

const Panel = ({ organizationId, organizationName, sections, defaultOpen, look, onChanged, ...args }) => {
  const { copy, colors, locale } = look;
  const texts = copy.applications;
  const applications = useOrganizationApplications({ organizationId, locale, onChanged, ...args });
  const opens = {
    apps: useSecurityOpen(defaultOpen === APPLICATION_SECTIONS.apps),
    services: useSecurityOpen(defaultOpen === APPLICATION_SECTIONS.services),
    resources: useSecurityOpen(defaultOpen === APPLICATION_SECTIONS.resources),
    keys: useSecurityOpen(defaultOpen === APPLICATION_SECTIONS.keys),
    grants: useSecurityOpen(defaultOpen === APPLICATION_SECTIONS.grants),
  };
  const { access, clients, resources, keys, grants, permissions, isReadOnly } = applications;
  const has = (section) => sections.includes(section);
  const hasWho = access.canRead && [APPLICATION_SECTIONS.apps, APPLICATION_SECTIONS.services].some(has);
  const hasWhat = access.canRead && has(APPLICATION_SECTIONS.resources);
  const hasKeys = access.canReadKeys && has(APPLICATION_SECTIONS.keys);
  const hasGrants = access.canRead && has(APPLICATION_SECTIONS.grants);
  const done = doneTextOf(applications.lastChange, texts);
  const resourceNames = React.useMemo(
    () => Object.fromEntries(resources.choices.map((choice) => [choice.value, choice.label])),
    [resources.choices],
  );
  const shared = { ...look, organizationName, isReadOnly };

  if (applications.hasFailed) {
    return (
      <PeopleEmpty
        icon={CloudOffOutlinedIcon}
        title={texts.panel.failedTitle}
        text={texts.panel.failedText}
        colors={colors}
        action={
          <SecurityButton colors={colors} kind="main" onClick={applications.reload}>
            {copy.common.retry}
          </SecurityButton>
        }
      />
    );
  }

  if (access.state === LIST_STATES.loading) {
    return <SecurityLoading label={copy.common.loading} colors={colors} rows={5} />;
  }

  if (!applications.canSee) {
    return <PeopleEmpty icon={AdminPanelSettingsOutlinedIcon} text={texts.panel.forbidden} colors={colors} tone="block" />;
  }

  return (
    <>
      {done && <AccessNotice tone="done">{done}</AccessNotice>}
      {isReadOnly && <AccessNotice tone="info">{texts.panel.readOnly}</AccessNotice>}
      {hasWho && (
        <SecurityGroup title={texts.panel.groupWho} colors={colors}>
          {has(APPLICATION_SECTIONS.apps) && (
            <OrganizationAppsRow as="li" state={clients} open={opens.apps} canManage={access.canManage} {...shared} />
          )}
          {has(APPLICATION_SECTIONS.services) && (
            <OrganizationServicesRow
              as="li"
              state={clients}
              open={opens.services}
              canManage={access.canManage}
              resourceNames={resourceNames}
              {...shared}
            />
          )}
        </SecurityGroup>
      )}
      {hasWhat && (
        <SecurityGroup title={texts.panel.groupWhat} colors={colors}>
          <OrganizationResourcesRow
            as="li"
            state={resources}
            open={opens.resources}
            clients={clients.clients}
            permissions={permissions.options}
            canManage={access.canManage}
            {...shared}
          />
        </SecurityGroup>
      )}
      {(hasKeys || hasGrants) && (
        <SecurityGroup title={texts.panel.groupGiven} colors={colors}>
          {hasKeys && <OrganizationKeysRow as="li" state={keys} open={opens.keys} canManage={access.canManageKeys} {...shared} />}
          {hasGrants && (
            <OrganizationGrantsRow
              as="li"
              state={grants}
              open={opens.grants}
              titles={permissions.titles}
              canManage={access.canManage}
              {...shared}
            />
          )}
        </SecurityGroup>
      )}
      {hasWho && (
        <OrganizationClientDialogs
          state={clients}
          services={applications.services}
          resources={resources.choices}
          permissions={permissions.options}
          peopleOfClient={(clientId) => peopleOf(grantsOfClient(grants.grants, clientId))}
          organizationName={organizationName}
          canManage={access.canManage}
          {...look}
        />
      )}
      <VeripassSecurityProof proof={applications.proofDialog} copy={copy} colors={colors} />
    </>
  );
};

/**
 * The applications of an organization in one panel: the applications its people sign in to, the
 * services and agents that sign in by themselves, the APIs it protects, the keys of its products
 * and what its people allowed. Each row opens in its place. Registering, rotating a secret and
 * creating a key ask the person to confirm it is them. A person who may only read sees
 * everything and cannot change it.
 *
 * The panel shows one organization: the one the person is in, taken from the session. The place
 * to change of organization is the switcher, never this panel. A host that administers another
 * organization on purpose (a platform console) names it with `organizationId`.
 *
 * @component
 * @param {Object} props
 * @param {string} [props.organizationId] The organization. By default the active one of the session.
 * @param {string} [props.organizationName] Its name, for the sentences. By default the one the session knows.
 * @param {string[]} [props.sections] Which sections it shows, of `APPLICATION_SECTIONS`. All by default.
 * @param {string} [props.defaultOpen] A section opened from the start.
 * @param {Object} [props.ui] `{ theme: { brandPrimary, brandPrimaryForeground, linkColor }, copy }`.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {boolean} [props.isFramed=true] Draws the page behind the panel. False when the host already has one.
 * @param {boolean} [props.hasHeading=true] Draws the title and its sentence. False when the host has its own.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {string} [props.apiKey] Key of the product, when its services ask for one.
 * @param {string} [props.environment] Environment of the services.
 * @param {Function} [props.onChanged] Called with `{ section, change }` after every change.
 */
export const VeripassOrganizationApplications = ({
  organizationId = '',
  organizationName = '',
  sections = ALL_SECTIONS,
  defaultOpen = '',
  ui = null,
  locale = 'en',
  isFramed = true,
  hasHeading = true,
  services = null,
  apiKey = '',
  environment = undefined,
  onChanged = null,
}) => {
  const copy = React.useMemo(() => organizationApplicationsCopyOf({ locale, copy: ui?.copy }), [locale, ui?.copy]);
  const colors = React.useMemo(() => accessThemeOf(ui?.theme), [ui?.theme]);
  const look = { copy, colors, locale };
  const texts = copy.applications.panel;
  const auth = useAuth();
  const own = React.useMemo(() => {
    const id = auth?.user?.memberships?.active?.organization_id || '';
    const found = organizationsOf(auth?.user, { defaultName: '', defaultRole: '' }).find((entry) => entry.id === id);

    return { id, name: found?.name || '' };
  }, [auth?.user]);
  const shownId = organizationId || own.id;
  const shownName = organizationName || (shownId === own.id ? own.name : '');

  return (
    <SecurityRoot colors={colors} padded={isFramed} sx={{ maxWidth: PANEL_WIDTH }}>
      <AccessStack gap={24}>
        {hasHeading && (
          <SecurityHeading
            title={texts.title}
            lead={shownName ? fill(texts.lead, { organization: shownName }) : texts.leadNoName}
            colors={colors}
          />
        )}
        {shownId ? (
          <Panel
            key={shownId}
            organizationId={shownId}
            organizationName={shownName}
            sections={sections}
            defaultOpen={defaultOpen}
            look={look}
            services={services}
            apiKey={apiKey}
            environment={environment}
            onChanged={onChanged}
          />
        ) : (
          <AccessNotice tone="info">{texts.noOrganization}</AccessNotice>
        )}
      </AccessStack>
    </SecurityRoot>
  );
};

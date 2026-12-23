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

import { OrganizationDirectoryRow } from './directory/VeripassOrganizationDirectory.component';
import { OrganizationDomainsRow } from './domains/VeripassOrganizationDomains.component';
import { OrganizationProvidersRow } from './providers/VeripassOrganizationProviders.component';
import { OrganizationRulesRow } from './rules/VeripassOrganizationRules.component';
import { OrganizationSessionsRow } from './sessions/VeripassOrganizationMemberSessions.component';
import { ORGANIZATION_SECTIONS } from './shared/organization-security-flow';
import { organizationSecurityCopyOf } from './shared/organization-security.copy';
import { OrganizationTwoStepRow } from './two-step/VeripassOrganizationTwoStep.component';
import { useOrganizationSecurity } from './useOrganizationSecurity.hook';

const PANEL_WIDTH = 880;
const ALL_SECTIONS = Object.values(ORGANIZATION_SECTIONS);

function doneTextOf(change, texts) {
  if (!change) {
    return '';
  }

  const sentences = {
    [ORGANIZATION_SECTIONS.providers]: {
      connected: texts.providers.connected,
      drafted: texts.providers.drafted,
      saved: texts.providers.saved,
      removed: texts.providers.removed,
    },
    [ORGANIZATION_SECTIONS.domains]: { proved: texts.domains.provedNotice, removed: texts.domains.removed },
    [ORGANIZATION_SECTIONS.directory]: { revoked: texts.directory.revoked },
    [ORGANIZATION_SECTIONS.twoStep]: { saved: texts.twoStep.saved },
    [ORGANIZATION_SECTIONS.rules]: { added: texts.rules.added, saved: texts.rules.saved, removed: texts.rules.removed },
  };

  return sentences[change.section]?.[change.change] || '';
}

const Panel = ({ organizationId, organizationName, sections, defaultOpen, look, onChanged, ...args }) => {
  const { copy, colors } = look;
  const texts = copy.organization;
  const security = useOrganizationSecurity({ organizationId, onChanged, ...args });
  const opens = {
    providers: useSecurityOpen(defaultOpen === ORGANIZATION_SECTIONS.providers),
    domains: useSecurityOpen(defaultOpen === ORGANIZATION_SECTIONS.domains),
    directory: useSecurityOpen(defaultOpen === ORGANIZATION_SECTIONS.directory),
    twoStep: useSecurityOpen(defaultOpen === ORGANIZATION_SECTIONS.twoStep),
    rules: useSecurityOpen(defaultOpen === ORGANIZATION_SECTIONS.rules),
    sessions: useSecurityOpen(defaultOpen === ORGANIZATION_SECTIONS.sessions),
  };
  const { access } = security;
  const has = (section) => sections.includes(section);
  const hasSignIn = [ORGANIZATION_SECTIONS.providers, ORGANIZATION_SECTIONS.domains, ORGANIZATION_SECTIONS.directory].some(has);
  const hasRequired = [ORGANIZATION_SECTIONS.twoStep, ORGANIZATION_SECTIONS.rules].some(has);
  const done = doneTextOf(security.lastChange, texts);

  if (security.hasFailed) {
    return (
      <PeopleEmpty
        icon={CloudOffOutlinedIcon}
        title={texts.panel.failedTitle}
        text={texts.panel.failedText}
        colors={colors}
        action={
          <SecurityButton colors={colors} onClick={security.reload}>
            {copy.common.retry}
          </SecurityButton>
        }
      />
    );
  }

  if (access.state === LIST_STATES.loading) {
    return <SecurityLoading label={copy.common.loading} colors={colors} rows={5} />;
  }

  if (!security.canSee) {
    return <PeopleEmpty icon={AdminPanelSettingsOutlinedIcon} text={texts.panel.forbidden} colors={colors} tone="block" />;
  }

  return (
    <>
      {done && <AccessNotice tone="done">{done}</AccessNotice>}
      {security.isReadOnly && <AccessNotice tone="info">{texts.panel.readOnly}</AccessNotice>}
      {hasSignIn && (
        <SecurityGroup title={texts.panel.groupSignIn} colors={colors}>
          {has(ORGANIZATION_SECTIONS.providers) && (
            <OrganizationProvidersRow
              as="li"
              state={security.providers}
              open={opens.providers}
              canManage={access.canManageProviders}
              provedDomains={security.domains.proved}
              organizationName={organizationName}
              {...look}
            />
          )}
          {has(ORGANIZATION_SECTIONS.domains) && (
            <OrganizationDomainsRow
              as="li"
              state={security.domains}
              open={opens.domains}
              canManage={access.canManageProviders}
              {...look}
            />
          )}
          {has(ORGANIZATION_SECTIONS.directory) && (
            <OrganizationDirectoryRow
              as="li"
              state={security.directory}
              open={opens.directory}
              canManage={access.canManageProviders}
              hasProvedDomain={security.domains.proved.length > 0}
              organizationName={organizationName}
              {...look}
            />
          )}
        </SecurityGroup>
      )}
      {hasRequired && (
        <SecurityGroup title={texts.panel.groupRequired} colors={colors}>
          {has(ORGANIZATION_SECTIONS.twoStep) && (
            <OrganizationTwoStepRow
              as="li"
              state={security.twoStep}
              open={opens.twoStep}
              canManage={access.canManagePeople}
              {...look}
            />
          )}
          {has(ORGANIZATION_SECTIONS.rules) && (
            <OrganizationRulesRow
              as="li"
              state={security.rules}
              open={opens.rules}
              canManage={access.canManagePeople}
              organizationName={organizationName}
              {...look}
            />
          )}
        </SecurityGroup>
      )}
      {has(ORGANIZATION_SECTIONS.sessions) && (
        <SecurityGroup title={texts.panel.groupInside} colors={colors}>
          <OrganizationSessionsRow
            as="li"
            state={security.sessions}
            open={opens.sessions}
            canRead={access.canReadPeople}
            organizationName={organizationName}
            {...look}
          />
        </SecurityGroup>
      )}
      <VeripassSecurityProof proof={security.proofDialog} copy={copy} colors={colors} />
    </>
  );
};

/**
 * The security of an organization in one panel: how its people sign in (identity providers,
 * domains, directory), what is asked of them (two-step verification, access rules) and who has it
 * open now (the sessions of its members, which an administrator may close). Each row
 * opens in its place and every change asks the person to confirm it is them. A person who may
 * only read sees everything and cannot change it.
 *
 * The panel shows one organization: the one the person is in, taken from the session. The place
 * to change of organization is the switcher, never this panel. A host that administers another
 * organization on purpose (a platform console) names it with `organizationId`.
 *
 * @component
 * @param {Object} props
 * @param {string} [props.organizationId] The organization. By default the active one of the session.
 * @param {string} [props.organizationName] Its name, for the sentences. By default the one the session knows.
 * @param {string[]} [props.sections] Which sections it shows, of `ORGANIZATION_SECTIONS`. All by default.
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
export const VeripassOrganizationSecurity = ({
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
  const copy = React.useMemo(() => organizationSecurityCopyOf({ locale, copy: ui?.copy }), [locale, ui?.copy]);
  const colors = React.useMemo(() => accessThemeOf(ui?.theme), [ui?.theme]);
  const look = { copy, colors, locale };
  const texts = copy.organization.panel;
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
      <AccessStack gap={16}>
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

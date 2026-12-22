import React from 'react';
import { Box } from '@mui/material';
import CloudOffOutlinedIcon from '@mui/icons-material/CloudOffOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { accessThemeOf } from '@components/auth/access/shared/access-theme';
import { AccessNotice, AccessStack } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { organizationsOf } from '@components/organization/OrganizationSwitcher/switcher-flow';
import {
  SecurityButton,
  SecurityGroup,
  SecurityHeading,
  SecurityRoot,
} from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { LIST_STATES } from '@components/security/account/shared/security-flow';
import { useSecurityOpen } from '@components/security/account/shared/useSecurityBase.hook';
import { PeopleCard, PeopleEmpty } from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';
import { useAuth } from '@hooks/useAuth.hook';

import { VeripassAuditActivity } from './activity/VeripassAuditActivity.component';
import { VeripassAuditEntryDialog } from './entry/VeripassAuditEntryDialog.component';
import { VeripassAuditExportDialog, VeripassAuditExportRow } from './export/VeripassAuditExport.component';
import { VeripassAuditIntegrityRow, VeripassAuditSealDialog } from './integrity/VeripassAuditIntegrity.component';
import { AuditSection, AuditSkeleton } from './shared/elements/VeripassAuditElements.component';
import { organizationAuditCopyOf } from './shared/organization-audit.copy';
import { useOrganizationAudit } from './useOrganizationAudit.hook';

const PAGE_WIDTH = 1076;

const Panel = ({ organizationId, organizationName, isSealsOpen, look, ...args }) => {
  const { copy, colors } = look;
  const texts = copy.audit;
  const audit = useOrganizationAudit({ organizationId, ...args });
  const sealsOpen = useSecurityOpen(isSealsOpen);
  const { access, activity, integrity, exporting } = audit;
  const words = {
    catalog: audit.catalog,
    titles: audit.titles,
    names: audit.names,
    clientNames: audit.clientNames,
    resourceNames: audit.resourceNames,
    actors: audit.actors,
  };

  if (access.state === LIST_STATES.failed) {
    return (
      <PeopleCard colors={colors}>
        <PeopleEmpty
          icon={CloudOffOutlinedIcon}
          title={texts.panel.failedTitle}
          text={texts.panel.failedText}
          colors={colors}
          action={
            <SecurityButton colors={colors} kind="main" onClick={audit.reload}>
              {texts.panel.retry}
            </SecurityButton>
          }
        />
      </PeopleCard>
    );
  }

  if (access.state === LIST_STATES.loading) {
    return <AuditSkeleton label={copy.common.loading} colors={colors} />;
  }

  if (!access.canRead) {
    return (
      <PeopleCard colors={colors}>
        <PeopleEmpty
          icon={LockOutlinedIcon}
          title={texts.panel.forbiddenTitle}
          text={organizationName ? fill(texts.panel.forbidden, { organization: organizationName }) : texts.panel.forbiddenNoName}
          colors={colors}
        />
      </PeopleCard>
    );
  }

  return (
    <>
      <SecurityGroup title={texts.panel.groupChain} colors={colors}>
        <VeripassAuditIntegrityRow
          as="li"
          integrity={integrity}
          open={sealsOpen}
          onOpenEntry={(sequence) => activity.openBy({ sequence })}
          onExport={exporting.open}
          look={look}
        />
        <VeripassAuditExportRow as="li" onExport={exporting.open} look={look} />
      </SecurityGroup>
      <AuditSection title={texts.panel.groupActivity} colors={colors}>
        <VeripassAuditActivity activity={activity} words={words} look={look} />
      </AuditSection>
      <VeripassAuditEntryDialog
        dialog={activity.dialog}
        seals={integrity.seals}
        words={words}
        organizationName={organizationName}
        onOpenSeal={(seal) => {
          activity.close();
          integrity.openSeal(seal);
        }}
        onClose={activity.close}
        look={look}
      />
      <VeripassAuditSealDialog
        seal={integrity.seal}
        organizationName={organizationName}
        onClose={integrity.closeSeal}
        look={look}
      />
      <VeripassAuditExportDialog exporting={exporting} look={look} />
    </>
  );
};

/**
 * The security log of an organization in one panel: what happened, who did it and from where.
 * The service writes it and nobody changes or deletes it. The panel reads the activity with its
 * filters, opens an entry with the proof that ties it to the chain, verifies the whole chain,
 * shows the seals of its days and exports it to be checked away from the service. Verifying and
 * exporting are themselves written in the log.
 *
 * The panel shows one organization: the one the person is in, taken from the session. The place
 * to change of organization is the switcher, never this panel. A host that administers another
 * organization on purpose (a platform console) names it with `organizationId`.
 *
 * @component
 * @param {Object} props
 * @param {string} [props.organizationId] The organization. By default the active one of the session.
 * @param {string} [props.organizationName] Its name, for the sentences. By default the one the session knows.
 * @param {boolean} [props.isSealsOpen=false] The seals opened from the start.
 * @param {Object} [props.ui] `{ theme: { brandPrimary, brandPrimaryForeground, linkColor }, copy }`.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {boolean} [props.isFramed=true] Draws the page behind the panel. False when the host already has one.
 * @param {boolean} [props.hasHeading=true] Draws the title and its sentence. False when the host has its own.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {string} [props.apiKey] Key of the product, when its services ask for one.
 * @param {string} [props.environment] Environment of the services.
 * @param {Function} [props.saveFile] Receives `{ name, text }` for each file of an export. By default it goes to the downloads.
 */
export const VeripassOrganizationAudit = ({
  organizationId = '',
  organizationName = '',
  isSealsOpen = false,
  ui = null,
  locale = 'en',
  isFramed = true,
  hasHeading = true,
  services = null,
  apiKey = '',
  environment = undefined,
  saveFile = undefined,
}) => {
  const copy = React.useMemo(() => organizationAuditCopyOf({ locale, copy: ui?.copy }), [locale, ui?.copy]);
  const colors = React.useMemo(() => accessThemeOf(ui?.theme), [ui?.theme]);
  const look = { copy, colors, locale };
  const texts = copy.audit.panel;
  const auth = useAuth();
  const own = React.useMemo(() => {
    const id = auth?.user?.memberships?.active?.organization_id || '';
    const found = organizationsOf(auth?.user, { defaultName: '', defaultRole: '' }).find((entry) => entry.id === id);

    return { id, name: found?.name || '' };
  }, [auth?.user]);
  const shownId = organizationId || own.id;
  const shownName = organizationName || (shownId === own.id ? own.name : '');

  return (
    <SecurityRoot colors={colors} padded={isFramed}>
      <Box sx={{ maxWidth: PAGE_WIDTH }}>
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
              isSealsOpen={isSealsOpen}
              look={look}
              services={services}
              apiKey={apiKey}
              environment={environment}
              saveFile={saveFile}
            />
          ) : (
            <AccessNotice tone="info">{texts.noOrganization}</AccessNotice>
          )}
        </AccessStack>
      </Box>
    </SecurityRoot>
  );
};

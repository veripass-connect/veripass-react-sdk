import React, { useMemo, useState } from 'react';
import { Box } from '@mui/material';
import CloudOffOutlinedIcon from '@mui/icons-material/CloudOffOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { accessThemeOf } from '@components/auth/access/shared/access-theme';
import { AccessNotice, AccessStack } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { organizationsOf } from '@components/organization/OrganizationSwitcher/switcher-flow';
import { AuditSection } from '@components/security/audit/shared/elements/VeripassAuditElements.component';
import {
  SecurityButton,
  SecurityHeading,
  SecurityRoot,
} from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import {
  PeopleCard,
  PeopleEmpty,
  PeopleSkeleton,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';
import { useAuth } from '@hooks/useAuth.hook';

import { VeripassKybWizard } from '../kyb-wizard/VeripassKybWizard.component';
import { VeripassVerificationCompany, VeripassVerificationDetailDialog } from './company/VeripassVerificationCompany.component';
import { VeripassVerificationPeople } from './people/VeripassVerificationPeople.component';
import { VerificationCompanySkeleton } from './shared/elements/VeripassOrganizationVerificationElements.component';
import { COMPANY_ACTIONS, LOAD_STATES, VERIFICATION_PANEL_EVENTS, companyOf } from './shared/organization-verification-flow';
import { organizationVerificationCopyOf } from './shared/organization-verification.copy';
import { useOrganizationVerification } from './useOrganizationVerification.hook';

const PAGE_WIDTH = 1076;
const CLOSED = Object.freeze({ isDetailOpen: false, isWizardOpen: false, wizardStep: '' });

const Panel = ({ organizationId, organizationName, onOpenPerson, onEvent, ui, look, services, apiKey, environment }) => {
  const { copy, colors, locale } = look;
  const texts = copy.organizationVerification;
  const auth = useAuth();
  const verification = useOrganizationVerification({ organizationId, services, apiKey, environment });
  const [open, setOpen] = useState(CLOSED);
  const { company: loaded, people } = verification;
  const company = useMemo(
    () =>
      loaded.state === LOAD_STATES.ready
        ? companyOf({ verificationCase: loaded.verificationCase, packs: loaded.packs, texts, locale })
        : null,
    [loaded.state, loaded.verificationCase, loaded.packs, texts, locale],
  );
  const wizardServices = useMemo(
    () => ({ verification: verification.services.verificationService }),
    [verification.services.verificationService],
  );

  if (loaded.state === LOAD_STATES.failed) {
    return (
      <PeopleCard colors={colors}>
        <PeopleEmpty
          icon={CloudOffOutlinedIcon}
          title={texts.panel.failedTitle}
          text={texts.panel.failedText}
          colors={colors}
          action={
            <SecurityButton colors={colors} kind="main" onClick={() => loaded.reload()}>
              {texts.panel.retry}
            </SecurityButton>
          }
        />
      </PeopleCard>
    );
  }

  if (loaded.state === LOAD_STATES.forbidden) {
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

  if (loaded.state === LOAD_STATES.loading) {
    return (
      <>
        <AuditSection title={texts.panel.groupCompany} colors={colors}>
          <VerificationCompanySkeleton label={texts.panel.loadingCompany} colors={colors} />
        </AuditSection>
        <AuditSection title={texts.panel.groupPeople} colors={colors}>
          <PeopleCard colors={colors}>
            <PeopleSkeleton label={texts.panel.loadingPeople} rows={5} height={44} colors={colors} />
          </PeopleCard>
        </AuditSection>
      </>
    );
  }

  const openWizard = (action) =>
    setOpen({ isDetailOpen: false, isWizardOpen: true, wizardStep: action === COMPANY_ACTIONS.fix ? company.firstOpenStep : '' });
  const closeWizard = () => {
    setOpen(CLOSED);
    loaded.refresh();
  };

  return (
    <>
      <AuditSection title={texts.panel.groupCompany} colors={colors}>
        <VeripassVerificationCompany
          company={company}
          onDetail={() => setOpen({ ...CLOSED, isDetailOpen: true })}
          onChange={openWizard}
          look={look}
        />
      </AuditSection>
      <AuditSection title={texts.panel.groupPeople} colors={colors}>
        <VeripassVerificationPeople
          people={people}
          organizationName={organizationName}
          onOpenPerson={onOpenPerson}
          onAsked={({ audience, userIds }) =>
            onEvent?.({
              action: VERIFICATION_PANEL_EVENTS.asked,
              payload: { organization_id: organizationId, audience, user_ids: userIds },
            })
          }
          look={look}
        />
      </AuditSection>
      <VeripassVerificationDetailDialog
        isOpen={open.isDetailOpen}
        company={company}
        organizationName={organizationName}
        onFix={() => openWizard(COMPANY_ACTIONS.fix)}
        onClose={() => setOpen(CLOSED)}
        look={look}
      />
      {open.isWizardOpen && (
        <VeripassKybWizard
          organizationId={organizationId}
          user={auth?.user || null}
          mode="dialog"
          open
          onClose={closeWizard}
          onEvent={onEvent || undefined}
          locale={locale}
          initialStep={open.wizardStep}
          services={wizardServices}
          apiKey={apiKey}
          environment={environment}
          ui={{ theme: ui?.theme }}
        />
      )}
    </>
  );
};

/**
 * The verification of an organization in one panel: what Veripass checked of the company, step by
 * step, and how far each of its people was checked. Veripass decides every level: nobody changes
 * one by hand. From here an administrator continues or fixes the verification of the company; a
 * person is verified only from their own account.
 *
 * The panel shows one organization: the one the person is in, taken from the session. The place
 * to change of organization is the switcher, never this panel. A host that administers another
 * organization on purpose (a platform console) names it with `organizationId`.
 *
 * Seeing it takes the permission to see the verification; the list of people takes, besides, the
 * permission to see the people; changing the company takes the one to manage the verification.
 *
 * @component
 * @param {Object} props
 * @param {string} [props.organizationId] The organization. By default the active one of the session.
 * @param {string} [props.organizationName] Its name, for the sentences. By default the one the session knows.
 * @param {Function} [props.onOpenPerson] Called with the id of a person to open them in the host (its user manager).
 * @param {Function} [props.onEvent] Receives the events of the assistant of the company (`KYB_WIZARD_ACTIONS`) and
 *   `VERIFICATION_PANEL_EVENTS.asked` (`{ organization_id, audience, user_ids }`) once people were asked to verify.
 * @param {Object} [props.ui] `{ theme: { brandPrimary, brandPrimaryForeground, linkColor }, copy }`.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {boolean} [props.isFramed=true] Draws the page behind the panel. False when the host already has one.
 * @param {boolean} [props.hasHeading=true] Draws the title and its sentence. False when the host has its own.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories): `{ verificationService, requestService }`.
 * @param {string} [props.apiKey] Key of the product, when its services ask for one.
 * @param {string} [props.environment] Environment of the services.
 */
export const VeripassOrganizationVerification = ({
  organizationId = '',
  organizationName = '',
  onOpenPerson = null,
  onEvent = null,
  ui = null,
  locale = 'en',
  isFramed = true,
  hasHeading = true,
  services = null,
  apiKey = '',
  environment = undefined,
}) => {
  const copy = useMemo(() => organizationVerificationCopyOf({ locale, copy: ui?.copy }), [locale, ui?.copy]);
  const colors = useMemo(() => accessThemeOf(ui?.theme), [ui?.theme]);
  const look = useMemo(() => ({ copy, colors, locale }), [copy, colors, locale]);
  const texts = copy.organizationVerification.panel;
  const auth = useAuth();
  const own = useMemo(() => {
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
              onOpenPerson={onOpenPerson}
              onEvent={onEvent}
              ui={ui}
              look={look}
              services={services}
              apiKey={apiKey}
              environment={environment}
            />
          ) : (
            <AccessNotice tone="info">{texts.noOrganization}</AccessNotice>
          )}
        </AccessStack>
      </Box>
    </SecurityRoot>
  );
};

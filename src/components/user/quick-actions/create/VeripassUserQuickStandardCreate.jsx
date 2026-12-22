import React from 'react';
import { Box } from '@mui/material';

import '@styles/bootstrap-namespaced.css';
import '@styles/fonts.css';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { SecurityHeading, SecurityRoot } from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { CREATE_ERRORS } from '@components/user/user-management/manager/user-manager-flow';
import { userManagerCopyOf } from '@components/user/user-management/manager/user-manager.copy';
import {
  PeopleButton,
  PeopleField,
  PeopleFormActions,
  PeopleFormGrid,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';
import { SAVE_OUTCOMES } from '@components/user/user-management/shared/people-flow';
import { usePeopleLook, usePeopleServices } from '@components/user/user-management/shared/usePeopleBase.hook';

import { CREATE_WARNINGS, useUserQuickCreate } from './useUserQuickCreate.hook';
import { VeripassUserCreateGuidedDialog } from './VeripassUserCreateGuidedDialog.component';

const FORM_WIDTH = 560;
// The root is a size container, so its content gives it no width: a host that sizes its popup by
// what is inside would get a popup of no width. The form says how wide it is and yields to less room.
const ROOT_SX = { width: FORM_WIDTH, maxWidth: '100%' };

const leadOf = (organization, copy) =>
  organization?.name ? fill(copy.create.lead, { organization: organization.name }) : copy.create.leadNoOrganization;

const CreateForm = ({ create, organization, look, onCancel = null }) => {
  const { copy, colors } = look;
  const texts = copy.create;
  const { draft, errors } = create;
  const errorOf = (field) => (errors[field] ? texts[CREATE_ERRORS[field]] : '');
  const fieldProps = (field) => ({
    label: texts[field],
    placeholder: texts[`${field}Placeholder`],
    value: draft[field],
    error: errorOf(field),
    colors,
    onChange: (event) => create.change({ [field]: event.target.value }),
  });
  const failure =
    { [SAVE_OUTCOMES.refused]: texts.refused, [SAVE_OUTCOMES.failed]: copy.common.actionFailed }[create.failure] || '';
  const warningTexts = {
    [CREATE_WARNINGS.email]: texts.emailFailed,
    [CREATE_WARNINGS.membership]: fill(texts.membershipFailed, { organization: organization?.name || '' }),
    [CREATE_WARNINGS.invitation]: fill(texts.invitationFailed, { organization: organization?.name || '' }),
  };

  return (
    <Box
      component="form"
      noValidate
      className="veripass-d-flex veripass-flex-column"
      sx={{ gap: '16px' }}
      onSubmit={(event) => {
        event.preventDefault();
        create.submit();
      }}
    >
      {failure && <AccessNotice tone="error">{failure}</AccessNotice>}
      {create.warnings.map((warning) => (
        <AccessNotice key={warning} tone="warn">
          {warningTexts[warning]}
        </AccessNotice>
      ))}
      {create.isExisting && <AccessNotice tone="info">{fill(texts.found, { name: create.existingName })}</AccessNotice>}
      <PeopleField
        {...fieldProps('document')}
        hint={texts.documentHint}
        inputProps={{ inputMode: 'numeric' }}
        onBlur={() => create.findExisting()}
      />
      <PeopleFormGrid>
        <PeopleField {...fieldProps('firstName')} disabled={create.isExisting} />
        <PeopleField {...fieldProps('lastName')} disabled={create.isExisting} />
        <PeopleField {...fieldProps('email')} type="email" disabled={create.isExisting} />
        <PeopleField {...fieldProps('phone')} type="tel" disabled={create.isExisting} />
      </PeopleFormGrid>
      <PeopleFormActions>
        {onCancel && (
          <PeopleButton colors={colors} onClick={onCancel} disabled={create.isSaving}>
            {copy.common.cancel}
          </PeopleButton>
        )}
        <PeopleButton colors={colors} kind="main" type="submit" isBusy={create.isSaving || create.isChecking}>
          {texts.submit}
        </PeopleButton>
      </PeopleFormActions>
    </Box>
  );
};

const useCreate = ({ ui, locale, services, apiKey, environment, organization, sendsSignInEmail, onEvent, onCreated }) => {
  const look = usePeopleLook({ ui, locale, copyOf: userManagerCopyOf });
  const resolved = usePeopleServices({ services, apiKey, environment });
  const create = useUserQuickCreate({ services: resolved, organization, sendsSignInEmail, onEvent, onCreated });

  return { look, create };
};

/**
 * "Create a person", as a form a host places where it wants: a step, a tab, a page. An account
 * that already has the document is found and used; a new one gets the email to create its password.
 *
 * @component
 * @param {Object} props
 * @param {{ showHeader: boolean, theme: Object, copy: Object }} [props.ui] `showHeader` draws the title and its sentence.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {{ id: string, name: string }} [props.organization] The organization the person is left a member of. Without
 *   it the form only creates the account and the host adds it where it belongs.
 * @param {boolean} [props.sendsSignInEmail=true] Sends a new account the link to create its password.
 * @param {Function} [props.onEvent] Called with `{ action, namespace: 'veripass', payload, error }`:
 *   `veripass-user-quick-standard::created` (`payload` is the answer of the service, the account in `payload.result`;
 *   `warnings` what could not be done after it) and `veripass-user-quick-standard::error`.
 * @param {Function} [props.setIsOpen] Called with `false` once the person was created and everything after it was done.
 *   With warnings the form stays open and shows them.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {string} [props.apiKey]
 * @param {string} [props.environment]
 */
export const VeripassUserQuickStandardCreate = ({
  ui = { showHeader: false },
  locale = 'en',
  organization = null,
  sendsSignInEmail = true,
  onEvent = null,
  setIsOpen = null,
  services = null,
  environment = 'production',
  apiKey = '',
}) => {
  const { look, create } = useCreate({
    ui,
    locale,
    services,
    apiKey,
    environment,
    organization,
    sendsSignInEmail,
    onEvent,
    onCreated: (account, { warnings }) => !warnings.length && setIsOpen?.(false),
  });
  const { copy, colors } = look;

  return (
    <SecurityRoot colors={colors} sx={ROOT_SX}>
      <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '16px' }}>
        {ui?.showHeader && <SecurityHeading title={copy.create.title} lead={leadOf(organization, copy)} colors={colors} />}
        <CreateForm create={create} organization={organization} look={look} />
      </Box>
    </SecurityRoot>
  );
};

/**
 * "Create a person" as a dialog: the guided one, with the brand banner and its steps
 * (`VeripassUserCreateGuidedDialog`). It keeps this name for the hosts that already mount it.
 */
export const VeripassUserQuickStandardCreateDialog = VeripassUserCreateGuidedDialog;

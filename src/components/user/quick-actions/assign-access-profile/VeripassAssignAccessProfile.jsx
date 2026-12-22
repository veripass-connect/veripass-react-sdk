import React from 'react';
import { Box } from '@mui/material';

import '@styles/bootstrap-namespaced.css';
import '@styles/fonts.css';

import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { SecurityHeading, SecurityRoot } from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { failureTextOf } from '@components/user/user-management/manager/shell/VeripassUserManagerShell.component';
import { userManagerCopyOf } from '@components/user/user-management/manager/user-manager.copy';
import {
  PeopleAutocomplete,
  PeopleButton,
  PeopleFormActions,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';
import { LOAD_STATES } from '@components/user/user-management/shared/people-flow';
import { usePeopleLook, usePeopleServices } from '@components/user/user-management/shared/usePeopleBase.hook';

import { useAssignAccessProfile } from './useAssignAccessProfile.hook';

const FORM_WIDTH = 520;

const reasonOf = ({ identity, profile, copy }) => {
  if (!identity) {
    return copy.assign.noPerson;
  }

  return profile ? '' : copy.assign.reason;
};

/**
 * "Assign an access profile" to a person: a profile groups several roles and gives them all at once.
 *
 * @component
 * @param {Object} props
 * @param {Object} [props.ui] `showHeader` draws the title; `labels.headers.{title,subtitle}` and
 *   `labels.buttons.assignProfile.{default,loading}` replace its texts; `theme` and `copy` as in the rest of the SDK.
 * @param {{ identity: string }} props.entitySelected The person: their identity.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {{ id: string }} [props.organization] Only the profiles of this organization.
 * @param {Function} [props.onEvent] Called with `{ action, namespace: 'veripass', payload, error }`:
 *   `veripass-assign-access-profile::assigned` and `veripass-assign-access-profile::error`.
 * @param {Function} [props.setIsOpen] Called with `false` once the profile was assigned.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {string} [props.apiKey]
 * @param {string} [props.environment]
 */
export const VeripassAssignAccessProfile = ({
  ui = null,
  entitySelected = {},
  locale = 'en',
  organization = null,
  onEvent = null,
  setIsOpen = null,
  services = null,
  environment = 'production',
  apiKey = '',
}) => {
  const { copy, colors } = usePeopleLook({ ui, locale, copyOf: userManagerCopyOf });
  const resolved = usePeopleServices({ services, apiKey, environment });
  const identity = entitySelected?.identity || '';
  const assignment = useAssignAccessProfile({
    services: resolved,
    identity,
    organizationId: organization?.id || '',
    onEvent,
    onAssigned: () => setIsOpen?.(false),
  });
  const labels = ui?.labels || {};
  const failure = failureTextOf(assignment.failure, copy);
  const reason = reasonOf({ identity, profile: assignment.profile, copy });

  return (
    <SecurityRoot colors={colors}>
      <Box
        component="form"
        noValidate
        className="veripass-d-flex veripass-flex-column"
        sx={{ gap: '16px', maxWidth: FORM_WIDTH }}
        onSubmit={(event) => {
          event.preventDefault();

          if (!reason) {
            assignment.assign();
          }
        }}
      >
        {ui?.showHeader && (
          <SecurityHeading
            title={labels.headers?.title || copy.assign.title}
            lead={labels.headers?.subtitle || copy.assign.lead}
            colors={colors}
          />
        )}
        {failure && <AccessNotice tone="error">{failure}</AccessNotice>}
        {assignment.state === LOAD_STATES.refused && <AccessNotice tone="info">{copy.access.profile.refused}</AccessNotice>}
        {assignment.state === LOAD_STATES.failed && <AccessNotice tone="error">{copy.common.loadFailed}</AccessNotice>}
        <PeopleAutocomplete
          label={copy.assign.profile}
          placeholder={copy.assign.profilePlaceholder}
          options={assignment.profiles}
          loading={assignment.state === LOAD_STATES.loading}
          loadingText={copy.common.loading}
          value={assignment.profile}
          colors={colors}
          copy={copy}
          getOptionLabel={(option) => option?.name || option?.slug || ''}
          isOptionEqualToValue={(option, value) => option.id === value.id}
          onChange={(event, chosen) => assignment.choose(chosen)}
        />
        <PeopleFormActions>
          <PeopleButton colors={colors} kind="main" type="submit" reason={reason} isBusy={assignment.isSaving}>
            {assignment.isSaving
              ? labels.buttons?.assignProfile?.loading || copy.assign.submitting
              : labels.buttons?.assignProfile?.default || copy.assign.submit}
          </PeopleButton>
        </PeopleFormActions>
      </Box>
    </SecurityRoot>
  );
};

import React, { useEffect } from 'react';

import { VeripassOrganizationStart } from '@components/organization/start/VeripassOrganizationStart.component';

const NAMESPACE = 'veripass-tenancy-onboarding';
const ACTIONS = { ALL_SET_CONTINUE: `${NAMESPACE}::all-set/continue` };
const LEGACY_STATE_KEY = 'veripass::tenancy-onboarding::state';
const PARTIAL_SESSION_KEY = 'veripass::auth::user-data';

const forget = (key) => {
  try {
    window.localStorage.removeItem(key);
  } catch (failure) {
    // A browser that keeps nothing has nothing to forget.
  }
};

/** The result hosts already read from the event, per way of starting. */
const legacyResultOf = ({ kind, result, organization }) => {
  if (kind === 'joined') {
    return { organizationId: organization?.id, organization };
  }

  if (kind === 'solo') {
    return {
      organization: { id: result?.host?.organizationId },
      applicationRoleAssignment: result?.applicationRoleAssignment,
      organizationMembership: result?.organizationMembership,
    };
  }

  return result || {};
};

/**
 * The onboarding of a person after sign-up, as hosts already mount it. It draws
 * `VeripassOrganizationStart` and keeps the contract of before: the same props, and the event
 * `veripass-tenancy-onboarding::all-set/continue` with `{ result, session }` when the person enters.
 *
 * A person who ends without a session (the service opened none) signs in again, as before: the
 * partial session the sign-up left is dropped.
 *
 * @component
 * @param {Object} props
 * @param {Object} [props.ui] `theme`, `copy`, `logo`, `heroImage`, `defaultAction` (`join-host`, `choose-organization`, `create-organization`), `defaultCreateApp`.
 * @param {{ name?: string, logoSrc?: string }} [props.organization] The product that mounts the screen.
 * @param {Object} [props.user]
 * @param {function(Object): void} [props.onEvent]
 * @param {Object} [props.services] Stand-ins for the services.
 * @param {'host'|'developer'} [props.mode='host']
 * @param {string} [props.environment='production']
 * @param {string} [props.apiKey]
 * @param {string} [props.locale='en']
 * @param {function(string, Event): void} [props.onNavigate]
 */
export const VeripassTenancyOnboardingManager = ({
  ui = null,
  organization = { name: '', logoSrc: '', slogan: '' },
  user = {},
  onEvent = null,
  services = null,
  mode = 'host',
  environment = 'production',
  apiKey = '',
  locale = 'en',
  onNavigate = null,
}) => {
  useEffect(() => {
    forget(LEGACY_STATE_KEY);
  }, []);

  const handleDone = ({ kind, result, session, organization: entered }) => {
    if (!session) {
      forget(PARTIAL_SESSION_KEY);
    }

    onEvent?.({
      action: ACTIONS.ALL_SET_CONTINUE,
      namespace: NAMESPACE,
      payload: { result: legacyResultOf({ kind, result, organization: entered }), session },
    });
  };

  return (
    <VeripassOrganizationStart
      ui={ui}
      locale={locale}
      organization={organization}
      user={user}
      mode={mode}
      environment={environment}
      apiKey={apiKey}
      services={services}
      onNavigate={onNavigate}
      onDone={handleDone}
    />
  );
};

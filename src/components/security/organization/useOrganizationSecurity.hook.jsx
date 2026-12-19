import { useCallback, useEffect, useState } from 'react';

import { LIST_STATES } from '@components/security/account/shared/security-flow';
import { useSecurityBase } from '@components/security/account/shared/useSecurityBase.hook';

import { useOrganizationDirectory } from './directory/useOrganizationDirectory.hook';
import { useOrganizationDomains } from './domains/useOrganizationDomains.hook';
import { useOrganizationProviders } from './providers/useOrganizationProviders.hook';
import { useOrganizationRules } from './rules/useOrganizationRules.hook';
import { useOrganizationMemberSessions } from './sessions/useOrganizationMemberSessions.hook';
import { ORGANIZATION_PERMISSIONS, ORGANIZATION_SECTIONS, readDecision } from './shared/organization-security-flow';
import { useOrganizationSecurityServices } from './shared/useOrganizationSecurityServices.hook';
import { useOrganizationTwoStep } from './two-step/useOrganizationTwoStep.hook';

const UNKNOWN = Object.freeze({
  state: LIST_STATES.loading,
  canReadProviders: false,
  canManageProviders: false,
  canReadPeople: false,
  canManagePeople: false,
});

/**
 * What the signed-in person may do with the security of an organization. The service decides:
 * this only asks, so the screen can say beforehand what a person cannot change.
 */
export function useOrganizationSecurityAccess({ services, organizationId }) {
  const [access, setAccess] = useState(UNKNOWN);

  const reload = useCallback(async () => {
    setAccess((current) => ({ ...current, state: LIST_STATES.loading }));

    const ask = (permission) => services.accessRuleService.evaluate({ organization_id: organizationId, permission });
    const answers = await Promise.all([
      ask(ORGANIZATION_PERMISSIONS.providersRead),
      ask(ORGANIZATION_PERMISSIONS.providersManage),
      ask(ORGANIZATION_PERMISSIONS.peopleRead),
      ask(ORGANIZATION_PERMISSIONS.peopleManage),
    ]);

    if (answers.some((answer) => !answer?.success)) {
      setAccess({ ...UNKNOWN, state: LIST_STATES.failed });
      return;
    }

    const [canReadProviders, canManageProviders, canReadPeople, canManagePeople] = answers.map(readDecision);

    setAccess({ state: LIST_STATES.ready, canReadProviders, canManageProviders, canReadPeople, canManagePeople });
  }, [services, organizationId]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { ...access, reload };
}

/**
 * The security of an organization: how its people sign in (identity providers, domains, directory)
 * what is asked of them (two steps, access rules) and who is inside now (open sessions). One guard asks the person to confirm it is
 * them before every change, whatever section it comes from.
 *
 * @param {Object} args
 * @param {string} args.organizationId The organization. The service refuses one the person does not administer.
 * @param {Object} [args.services] Stand-ins of the services (tests, stories).
 * @param {string} [args.apiKey] Key of the product, when its services ask for one.
 * @param {string} [args.environment] Environment of the services.
 * @param {Function} [args.onChanged] Called with `{ section, change }` after every change.
 */
export function useOrganizationSecurity({
  organizationId,
  services = null,
  apiKey = '',
  environment = undefined,
  onChanged = null,
}) {
  const base = useSecurityBase({ services, apiKey, environment });
  const own = useOrganizationSecurityServices({ services, apiKey, environment });
  const [lastChange, setLastChange] = useState(null);
  const access = useOrganizationSecurityAccess({ services: own, organizationId });

  const changed = useCallback(
    (section) => (change) => {
      const detail = { section, change };

      setLastChange(detail);
      onChanged?.(detail);
    },
    [onChanged],
  );
  const shared = { services: own, guard: base.guard, organizationId };

  const providers = useOrganizationProviders({ ...shared, onChanged: changed(ORGANIZATION_SECTIONS.providers) });
  const domains = useOrganizationDomains({ ...shared, onChanged: changed(ORGANIZATION_SECTIONS.domains) });
  const directory = useOrganizationDirectory({ ...shared, onChanged: changed(ORGANIZATION_SECTIONS.directory) });
  const twoStep = useOrganizationTwoStep({ ...shared, onChanged: changed(ORGANIZATION_SECTIONS.twoStep) });
  const rules = useOrganizationRules({ ...shared, onChanged: changed(ORGANIZATION_SECTIONS.rules) });
  const sessions = useOrganizationMemberSessions({
    ...shared,
    canRead: access.canReadPeople,
    onChanged: changed(ORGANIZATION_SECTIONS.sessions),
  });

  const sections = [providers, domains, directory, twoStep, rules];
  const hasAllFailed = sections.every((section) => section.state === LIST_STATES.failed);
  const isLoading = access.state === LIST_STATES.loading || sections.every((section) => section.state === LIST_STATES.loading);

  const reload = useCallback(() => {
    access.reload();
    sections.forEach((section) => section.reload());
    sessions.reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [access.reload, providers.reload, domains.reload, directory.reload, twoStep.reload, rules.reload, sessions.reload]);

  return {
    access,
    providers,
    domains,
    directory,
    twoStep,
    rules,
    sessions,
    isLoading,
    hasFailed: access.state === LIST_STATES.failed || hasAllFailed,
    canSee: access.canReadProviders || access.canReadPeople,
    isReadOnly: access.state === LIST_STATES.ready && !access.canManageProviders && !access.canManagePeople,
    lastChange,
    reload,
    proofDialog: base.proofDialog,
  };
}

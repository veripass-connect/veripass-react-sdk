import { useCallback, useEffect, useState } from 'react';

import { LIST_STATES } from '@components/security/account/shared/security-flow';
import { useSecurityBase } from '@components/security/account/shared/useSecurityBase.hook';
import { readDecision } from '@components/security/organization/shared/organization-security-flow';

import { useOrganizationClients } from './clients/useOrganizationClients.hook';
import { useOrganizationGrants } from './grants/useOrganizationGrants.hook';
import { useOrganizationKeys } from './keys/useOrganizationKeys.hook';
import { useOrganizationResources } from './resources/useOrganizationResources.hook';
import { APPLICATION_PERMISSIONS, APPLICATION_SECTIONS, readPermissionCatalog } from './shared/organization-applications-flow';
import { useOrganizationApplicationsServices } from './shared/useOrganizationApplicationsServices.hook';

const UNKNOWN = Object.freeze({
  state: LIST_STATES.loading,
  canRead: false,
  canManage: false,
  canReadKeys: false,
  canManageKeys: false,
});
const NO_PERMISSIONS = Object.freeze({ options: [], titles: {} });

/**
 * What the signed-in person may do with the applications of an organization. The service decides:
 * this only asks, so the screen can say beforehand what a person cannot change.
 */
export function useOrganizationApplicationsAccess({ services, organizationId }) {
  const [access, setAccess] = useState(UNKNOWN);

  const reload = useCallback(async () => {
    setAccess((current) => ({ ...current, state: LIST_STATES.loading }));

    const ask = (permission) => services.accessRuleService.evaluate({ organization_id: organizationId, permission });
    const answers = await Promise.all([
      ask(APPLICATION_PERMISSIONS.read),
      ask(APPLICATION_PERMISSIONS.manage),
      ask(APPLICATION_PERMISSIONS.keysRead),
      ask(APPLICATION_PERMISSIONS.keysManage),
    ]);

    if (answers.some((answer) => !answer?.success)) {
      setAccess({ ...UNKNOWN, state: LIST_STATES.failed });
      return;
    }

    const [canRead, canManage, canReadKeys, canManageKeys] = answers.map(readDecision);

    setAccess({ state: LIST_STATES.ready, canRead, canManage, canReadKeys, canManageKeys });
  }, [services, organizationId]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { ...access, reload };
}

/**
 * The applications of an organization: the ones its people sign in to, the services and agents
 * that sign in by themselves, the APIs it protects, the keys of its products and what its people
 * allowed. One guard asks the person to confirm it is them when the service requires it.
 *
 * @param {Object} args
 * @param {string} args.organizationId The organization. The service refuses one the person does not administer.
 * @param {string} [args.locale='en'] To sort the lists by name.
 * @param {Object} [args.services] Stand-ins of the services (tests, stories).
 * @param {string} [args.apiKey] Key of the product, when its services ask for one.
 * @param {string} [args.environment] Environment of the services.
 * @param {Function} [args.onChanged] Called with `{ section, change }` after every change.
 */
export function useOrganizationApplications({
  organizationId,
  locale = 'en',
  services = null,
  apiKey = '',
  environment = undefined,
  onChanged = null,
}) {
  const base = useSecurityBase({ services, apiKey, environment });
  const own = useOrganizationApplicationsServices({ services, apiKey, environment });
  const [lastChange, setLastChange] = useState(null);
  const [permissions, setPermissions] = useState(NO_PERMISSIONS);
  const access = useOrganizationApplicationsAccess({ services: own, organizationId });

  const announce = useCallback(
    (section, change) => {
      const detail = { section, change };

      setLastChange(detail);
      onChanged?.(detail);
    },
    [onChanged],
  );
  const changed = useCallback((section) => (change) => announce(section, change), [announce]);
  const shared = { services: own, guard: base.guard, organizationId, locale };

  const clients = useOrganizationClients({ ...shared, onChanged: announce });
  const resources = useOrganizationResources({ ...shared, onChanged: changed(APPLICATION_SECTIONS.resources) });
  const keys = useOrganizationKeys({ ...shared, onChanged: changed(APPLICATION_SECTIONS.keys) });
  const grants = useOrganizationGrants({ ...shared, onChanged: changed(APPLICATION_SECTIONS.grants) });

  useEffect(() => {
    let isAlive = true;

    own.claimService.getByParameters({ queryselector: 'catalogs', organization_id: organizationId }).then((answer) => {
      if (isAlive) {
        setPermissions(readPermissionCatalog(answer));
      }
    });

    return () => {
      isAlive = false;
    };
  }, [own, organizationId]);

  const sections = [clients, resources, keys, grants];
  const hasAllFailed = sections.every((section) => section.state === LIST_STATES.failed);

  const reload = useCallback(() => {
    access.reload();
    sections.forEach((section) => section.reload());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [access.reload, clients.reload, resources.reload, keys.reload, grants.reload]);

  return {
    access,
    clients,
    resources,
    keys,
    grants,
    permissions,
    services: own,
    hasFailed: access.state === LIST_STATES.failed || hasAllFailed,
    canSee: access.canRead || access.canReadKeys,
    isReadOnly: access.state === LIST_STATES.ready && !access.canManage && !access.canManageKeys,
    lastChange,
    reload,
    proofDialog: base.proofDialog,
  };
}

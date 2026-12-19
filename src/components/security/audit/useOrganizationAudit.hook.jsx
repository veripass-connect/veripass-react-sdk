import { useCallback, useEffect, useMemo, useState } from 'react';

import { LIST_STATES } from '@components/security/account/shared/security-flow';
import { usePeopleNames } from '@components/security/applications/shared/usePeopleNames.hook';
import { readPermissionCatalog } from '@components/security/applications/shared/organization-applications-flow';
import { readDecision } from '@components/security/organization/shared/organization-security-flow';

import { useAuditActivity } from './activity/useAuditActivity.hook';
import { useAuditExport } from './export/useAuditExport.hook';
import { useAuditIntegrity } from './integrity/useAuditIntegrity.hook';
import { AUDIT_PERMISSION, peopleIdsOf, readCatalog, readClientNames, readResourceNames } from './shared/organization-audit-flow';
import { useOrganizationAuditServices } from './shared/useOrganizationAuditServices.hook';

const UNKNOWN = Object.freeze({ state: LIST_STATES.loading, canRead: false });
const NO_WORDS = Object.freeze({ catalog: { actions: [], outcomes: [] }, titles: {}, clientNames: {}, resourceNames: {} });
const NAMES_PAGE = 200;

/** Whether the signed-in person may read the log of an organization. The service decides: this only asks. */
export function useOrganizationAuditAccess({ services, organizationId }) {
  const [access, setAccess] = useState(UNKNOWN);

  const reload = useCallback(async () => {
    setAccess(UNKNOWN);

    const answer = await services.accessRuleService.evaluate({ organization_id: organizationId, permission: AUDIT_PERMISSION });

    setAccess(
      answer?.success ? { state: LIST_STATES.ready, canRead: readDecision(answer) } : { ...UNKNOWN, state: LIST_STATES.failed },
    );
  }, [services, organizationId]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { ...access, reload };
}

/**
 * The words the log is told with: the names of the permissions, of the applications and of the
 * APIs of the organization. A person who may not read one of those lists gets general words.
 */
function useAuditWords({ services, organizationId, isEnabled }) {
  const [words, setWords] = useState(NO_WORDS);

  useEffect(() => {
    if (!isEnabled) {
      return undefined;
    }

    let isAlive = true;
    const ofOrganization = { queryselector: 'organization-id', search: organizationId, pageSize: NAMES_PAGE };

    Promise.all([
      services.auditService.get({ queryselector: 'catalogs', organization_id: organizationId }),
      services.claimService.getByParameters({ queryselector: 'catalogs', organization_id: organizationId }),
      services.clientService.get(ofOrganization),
      services.resourceService.get(ofOrganization),
    ]).then(([catalog, claims, clients, resources]) => {
      if (!isAlive) {
        return;
      }

      setWords({
        catalog: readCatalog(catalog),
        titles: readPermissionCatalog(claims).titles,
        clientNames: readClientNames(clients),
        resourceNames: readResourceNames(resources),
      });
    });

    return () => {
      isAlive = false;
    };
  }, [services, organizationId, isEnabled]);

  return words;
}

/**
 * The security log of an organization: whether the person may read it, its activity, the
 * integrity of its chain and its export. A host that wants its own screen uses this; the panel
 * `VeripassOrganizationAudit` is this hook with a screen.
 *
 * @param {Object} args
 * @param {string} args.organizationId The organization.
 * @param {Object} [args.services] Stand-ins of the services (tests, stories).
 * @param {string} [args.apiKey] Key of the product, when its services ask for one.
 * @param {string} [args.environment] Environment of the services.
 * @param {Function} [args.saveFile] Receives `{ name, text }` for each file of an export. By default it goes to the downloads.
 */
export function useOrganizationAudit({
  organizationId,
  services = null,
  apiKey = '',
  environment = undefined,
  saveFile = undefined,
}) {
  const own = useOrganizationAuditServices({ services, apiKey, environment });
  const access = useOrganizationAuditAccess({ services: own, organizationId });
  const isEnabled = access.state === LIST_STATES.ready && access.canRead;
  const activity = useAuditActivity({ services: own, organizationId, isEnabled });
  const integrity = useAuditIntegrity({ services: own, organizationId, isEnabled, onRead: activity.reload });
  const exporting = useAuditExport({ services: own, organizationId, saveFile, onRead: activity.reload });
  const words = useAuditWords({ services: own, organizationId, isEnabled });
  const [actors, setActors] = useState([]);

  // The people who acted in one organization are not offered as the actors of another.
  useEffect(() => {
    setActors([]);
  }, [organizationId]);

  useEffect(() => {
    setActors((current) => {
      const seen = activity.entries.map((entry) => entry.actor.userId).filter((id) => id && !current.includes(id));

      return seen.length ? [...current, ...new Set(seen)] : current;
    });
  }, [activity.entries]);

  const peopleIds = useMemo(
    () => [
      ...new Set([...actors, ...peopleIdsOf([...activity.entries, ...(activity.dialog.entry ? [activity.dialog.entry] : [])])]),
    ],
    [actors, activity.entries, activity.dialog.entry],
  );
  const names = usePeopleNames({ services: own, ids: peopleIds, scope: organizationId });

  return {
    access,
    activity,
    integrity,
    exporting,
    actors,
    names,
    ...words,
    services: own,
    reload: access.reload,
  };
}

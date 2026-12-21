import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { LIST_STATES, readActionAnswer, ACTION_OUTCOMES, readList } from '@components/security/account/shared/security-flow';
import { useSecurityBase } from '@components/security/account/shared/useSecurityBase.hook';
import { readDecision } from '@components/security/organization/shared/organization-security-flow';

import {
  ROLE_PERMISSIONS,
  ROLE_PROBLEMS,
  administratorRoleOf,
  capabilityChangesOf,
  permissionPayloadOf,
  problemOfAnswer,
  readCatalog,
  readReview,
  roleLayersOf,
} from './shared/organization-roles-flow';
import { useOrganizationRolesServices } from './shared/useOrganizationRolesServices.hook';

const WITHOUT_DELETED = 'deleted';
const PAGE = 500;
const NOTHING = Object.freeze({ roles: [], assignments: [], applications: [], claims: [], capabilities: [] });
const UNKNOWN_ACCESS = Object.freeze({ state: LIST_STATES.loading, canRead: false, canManage: false });
const NO_REVIEW = Object.freeze({ isReady: false, mode: 'report', people: [] });

const isOf = (organizationId) => (record) => !record.organization_id || record.organization_id === organizationId;
const slugOf = (name) =>
  String(name)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/** What an action answered, as the screens read it: done, cancelled by the person, or the problem the service named. */
const outcomeOf = (answer) => {
  if (answer?.isCancelled) {
    return { isDone: false, isCancelled: true, problem: '' };
  }

  if (readActionAnswer(answer).outcome === ACTION_OUTCOMES.done) {
    return { isDone: true, isCancelled: false, problem: '', result: answer.result };
  }

  return { isDone: false, isCancelled: false, problem: problemOfAnswer(answer) };
};

/**
 * The roles and permissions of an organization, in its two layers (decision 0041 of the service):
 * the roles of Veripass and the roles and permissions of each application. It asks what the
 * signed-in person may do, the lists once, and who administers only through a product. Every
 * change goes through the guard that asks the person to confirm it is them when the service requires it.
 *
 * @param {Object} args
 * @param {string} args.organizationId The organization.
 * @param {string} [args.locale='en'] To sort the lists by name.
 * @param {Object} [args.services] Stand-ins of the services (tests, stories).
 * @param {string} [args.apiKey] Key of the product, when its services ask for one.
 * @param {string} [args.environment] Environment of the services.
 * @param {Function} [args.onChanged] Called with `{ change, name }` after every change.
 */
export function useOrganizationRoles({
  organizationId,
  locale = 'en',
  services = null,
  apiKey = '',
  environment = undefined,
  onChanged = null,
}) {
  const base = useSecurityBase({ services, apiKey, environment });
  const own = useOrganizationRolesServices({ services, apiKey, environment });
  const [access, setAccess] = useState(UNKNOWN_ACCESS);
  const [lists, setLists] = useState({ state: LIST_STATES.loading, ...NOTHING });
  const [catalog, setCatalog] = useState(() => readCatalog(null));
  const [review, setReview] = useState(NO_REVIEW);
  const [lastChange, setLastChange] = useState(null);
  const round = useRef(0);

  const loadAccess = useCallback(async () => {
    const ask = (permission) => own.accessRuleService.evaluate({ organization_id: organizationId, permission });
    const answers = await Promise.all([ask(ROLE_PERMISSIONS.read), ask(ROLE_PERMISSIONS.manage)]);

    if (answers.some((answer) => !answer?.success)) {
      return { ...UNKNOWN_ACCESS, state: LIST_STATES.failed };
    }

    const [canRead, canManage] = answers.map(readDecision);

    return { state: LIST_STATES.ready, canRead, canManage };
  }, [own, organizationId]);

  const loadLists = useCallback(async () => {
    const query = { queryselector: 'organization-id', search: organizationId, exclude_status: WITHOUT_DELETED, pageSize: PAGE };
    const [roles, assignments, applications] = await Promise.all([
      own.roleService.getByParameters(query),
      own.assignmentService.getByParameters(query),
      own.productService.getByParameters(query),
    ]);
    const read = [roles, assignments, applications].map(readList);

    if (read.some((list) => !list.ok)) {
      return { state: LIST_STATES.failed, ...NOTHING };
    }

    const [roleItems, assignmentItems, applicationItems] = read.map((list) => list.items.filter(isOf(organizationId)));
    const appIds = [
      ...new Set([
        ...applicationItems.map((application) => application.id),
        ...roleItems.filter((role) => role.built_in !== true).map((role) => role.app_id),
      ]),
    ].filter(Boolean);
    const byApplication = (service) =>
      Promise.all(
        appIds.map((appId) =>
          service.getByParameters({ queryselector: 'app-id', search: appId, exclude_status: WITHOUT_DELETED, pageSize: PAGE }),
        ),
      );
    const [claims, capabilities] = await Promise.all([byApplication(own.claimService), byApplication(own.capabilityService)]);
    const itemsOf = (answers) => answers.flatMap((answer) => readList(answer).items).filter(isOf(organizationId));

    return {
      state: LIST_STATES.ready,
      roles: roleItems,
      assignments: assignmentItems,
      applications: applicationItems,
      claims: itemsOf(claims),
      capabilities: itemsOf(capabilities),
    };
  }, [own, organizationId]);

  const loadReview = useCallback(async () => {
    const answer = await own.organizationService.getByParameters({
      queryselector: 'administrators-through-application',
      search: organizationId,
    });

    return readReview(answer);
  }, [own, organizationId]);

  const reload = useCallback(async () => {
    const ticket = (round.current += 1);
    const [nextAccess, nextLists, nextReview, nextCatalog] = await Promise.all([
      loadAccess(),
      loadLists(),
      loadReview(),
      own.claimService.getByParameters({ queryselector: 'catalogs', organization_id: organizationId }),
    ]);

    if (ticket !== round.current) {
      return;
    }

    setAccess(nextAccess);
    setLists(nextLists);
    setReview(nextReview);
    setCatalog(readCatalog(nextCatalog));
  }, [own, organizationId, loadAccess, loadLists, loadReview]);

  useEffect(() => {
    setAccess(UNKNOWN_ACCESS);
    setLists({ state: LIST_STATES.loading, ...NOTHING });
    reload();

    return () => {
      round.current += 1;
    };
  }, [reload]);

  const layers = useMemo(() => roleLayersOf({ ...lists, locale }), [lists, locale]);

  const announce = useCallback(
    (change, name, extra = {}) => {
      const detail = { change, name, ...extra };

      setLastChange(detail);
      onChanged?.(detail);
    },
    [onChanged],
  );

  /** Runs one change through the guard, reloads what it touched and says what happened. */
  const act = useCallback(
    async ({ run, change, name, extra }) => {
      const outcome = outcomeOf(await base.guard(run));

      if (!outcome.isDone) {
        return outcome;
      }

      await reload();
      announce(change, name, extra);

      return outcome;
    },
    [base, reload, announce],
  );

  const createPermission = useCallback(
    ({ applicationId, draft }) =>
      act({
        run: () => own.claimService.create(permissionPayloadOf({ draft, applicationId, organizationId })),
        change: 'permissionCreated',
        name: draft.name,
      }),
    [act, own, organizationId],
  );

  const changePermission = useCallback(
    ({ permissionId, draft }) =>
      act({
        run: () => own.claimService.update({ id: permissionId, name: draft.name.trim(), description: draft.description.trim() }),
        change: 'permissionChanged',
        name: draft.name,
      }),
    [act, own],
  );

  /** Creates or saves a role of an application with exactly the permissions chosen. */
  const saveRole = useCallback(
    async ({ roleId = '', applicationId, name, chosenIds }) => {
      const trimmed = String(name || '').trim();

      if (!trimmed) {
        return { isDone: false, isCancelled: false, problem: ROLE_PROBLEMS.required };
      }

      const run = async () => {
        const saved = roleId
          ? await own.roleService.update({ id: roleId, name: trimmed })
          : await own.roleService.create({
              name: trimmed,
              slug: slugOf(trimmed),
              app_id: applicationId,
              organization_id: organizationId,
            });

        if (!saved?.success) {
          return saved;
        }

        const savedId = roleId || saved.result?.id || saved.result?.items?.[0]?.id;
        const changes = capabilityChangesOf({ roleId: savedId, chosenIds, capabilities: lists.capabilities });
        const answers = await Promise.all([
          ...changes.add.map((claimId) =>
            own.capabilityService.create({
              role_id: savedId,
              claim_id: claimId,
              app_id: applicationId,
              organization_id: organizationId,
            }),
          ),
          ...changes.remove.map((capabilityId) => own.capabilityService.delete({ id: capabilityId })),
        ]);

        return answers.find((answer) => !answer?.success) || saved;
      };

      return act({ run, change: roleId ? 'roleSaved' : 'roleCreated', name: trimmed });
    },
    [act, own, organizationId, lists.capabilities],
  );

  const deleteRole = useCallback(
    ({ roleId, name }) => act({ run: () => own.roleService.delete({ id: roleId }), change: 'roleDeleted', name }),
    [act, own],
  );

  /** The person keeps administering the organization, now through the administrator of Veripass. */
  const giveVeripassAdministrator = useCallback(
    async ({ userId, name }) => {
      const role = administratorRoleOf(layers);

      if (!role) {
        return { isDone: false, isCancelled: false, problem: ROLE_PROBLEMS.missing };
      }

      const run = async () => {
        // As when any role is given: first the person may use the application of the role (the portal).
        const entitlement = await own.entitlementService.create({
          user_id: userId,
          app_id: role.appId,
          organization_id: organizationId,
        });

        if (!entitlement?.success) {
          return entitlement;
        }

        return own.assignmentService.create({
          user_id: userId,
          role_id: role.id,
          role_slug: role.slug,
          app_id: role.appId,
          organization_id: organizationId,
        });
      };

      return act({ run, change: 'given', name });
    },
    [act, own, organizationId, layers],
  );

  /** The roles of a product that made a person administrator give permissions in that product alone, from now on. */
  const keepToApplication = useCallback(
    ({ person, name, application = '' }) =>
      act({
        run: async () => {
          const answers = await Promise.all(
            person.roles
              .filter((role) => role.assignmentId)
              .map((role) => own.assignmentService.update({ id: role.assignmentId, is_confined: true })),
          );

          return answers.find((answer) => !answer?.success) || answers[0] || { success: true, result: null };
        },
        change: 'kept',
        name,
        extra: { application },
      }),
    [act, own],
  );

  return {
    access,
    state: lists.state,
    layers,
    catalog,
    review,
    assignments: lists.assignments,
    applications: lists.applications,
    services: own,
    canSee: access.canRead,
    isReadOnly: access.state === LIST_STATES.ready && access.canRead && !access.canManage,
    hasFailed: access.state === LIST_STATES.failed || lists.state === LIST_STATES.failed,
    isLoading: access.state === LIST_STATES.loading || lists.state === LIST_STATES.loading,
    lastChange,
    reload,
    createPermission,
    changePermission,
    saveRole,
    deleteRole,
    giveVeripassAdministrator,
    keepToApplication,
    proofDialog: base.proofDialog,
  };
}

import { useCallback, useMemo, useState } from 'react';

import { LOAD_STATES, SAVE_OUTCOMES, isRefused, itemsOf, readItems, readSave } from '../../../shared/people-flow';
import { permissionsLoaderOf } from '../../../shared/role-permissions';
import { accessMapOf, organizationDetailOf } from '../../user-access-map';
import { useUserRead } from '../../useUserRead.hook';

const WITHOUT_DELETED = 'deleted';
const ROLE_PAGE = 500;

/**
 * The organizations of a person and the roles they hold in each. The list is asked once; what an
 * organization needs to be opened (its roles, applications, projects, teams and what they give) is asked the
 * first time it is opened and kept, never one request per row.
 *
 * @param {Object} args
 * @param {Object} args.services What `usePeopleServices` answers.
 * @param {Object} args.account What `useUserAccount` answers.
 * @param {string} args.locale
 * @returns {{ state: string, organizations: Array<Object>, openId: string|null, detail: Object|null, toggle: Function,
 *   reload: Function, addRole: Function, removeRole: Function, applyProfile: Function, addToOrganization: Function,
 *   loadProfiles: Function, loadPermissions: Function }}
 */
export function useUserAccess({ services, account, locale }) {
  const userId = account.account.id;
  const identity = account.account.identity || userId;
  const [openId, setOpenId] = useState(null);
  const [details, setDetails] = useState({});
  const loadPermissions = useMemo(() => permissionsLoaderOf(services), [services]);

  const load = useCallback(async () => {
    const [memberships, assignments] = await Promise.all([
      services.organizationMembershipService.getByParameters({ queryselector: 'user-id-expanded', search: userId }),
      services.applicationRoleAssignmentService.getByParameters({
        queryselector: 'user-id',
        search: userId,
        exclude_status: WITHOUT_DELETED,
        pageSize: ROLE_PAGE,
      }),
    ]);
    const failed = [readItems(memberships), readItems(assignments)].find((read) => read.state !== LOAD_STATES.ready);

    if (failed) {
      return { state: failed.state, value: [] };
    }

    return {
      state: LOAD_STATES.ready,
      value: accessMapOf({ memberships: itemsOf(memberships), assignments: itemsOf(assignments), locale }),
    };
  }, [services, userId, locale]);
  const map = useUserRead(load);

  const loadDetail = useCallback(
    async (organizationId) => {
      setDetails((current) => ({ ...current, [organizationId]: { state: LOAD_STATES.loading, value: null } }));

      const byOrganization = { queryselector: 'organization-id', search: organizationId };
      const [roles, applications, projects, teams, teamMemberships, teamRoleAssignments] = await Promise.all([
        services.roleService.getByParameters({ ...byOrganization, pageSize: ROLE_PAGE }),
        services.appManagementService.getByParameters(byOrganization),
        services.projectManagementService.getByParameters(byOrganization),
        services.teamManagementService.getByParameters({ ...byOrganization, exclude_status: WITHOUT_DELETED }),
        services.teamUserMembershipService.getByParameters({
          queryselector: 'user-id',
          search: userId,
          // The service answers teams in one organization at a time: the request names it.
          organization_id: organizationId,
          exclude_status: WITHOUT_DELETED,
        }),
        services.teamRoleAssignmentService.getByParameters({ ...byOrganization, exclude_status: WITHOUT_DELETED }),
      ]);
      // The names of the roles are what the row cannot do without; a list the person may not see is shown empty.
      const isBroken = !itemsOf(roles) && !isRefused(roles);
      const value = organizationDetailOf({
        roles: itemsOf(roles) || [],
        applications: itemsOf(applications) || [],
        projects: itemsOf(projects) || [],
        teams: itemsOf(teams) || [],
        teamMemberships: itemsOf(teamMemberships) || [],
        // A list the person may not see is shown empty: the roles held directly are still told.
        teamRoleAssignments: itemsOf(teamRoleAssignments) || [],
      });

      setDetails((current) => ({
        ...current,
        [organizationId]: isBroken ? { state: LOAD_STATES.failed, value: null } : { state: LOAD_STATES.ready, value },
      }));
    },
    [services, userId],
  );

  const toggle = useCallback(
    (organizationId) => {
      const isOpening = openId !== organizationId;

      setOpenId(isOpening ? organizationId : null);

      if (isOpening && details[organizationId]?.state !== LOAD_STATES.ready) {
        loadDetail(organizationId);
      }
    },
    [openId, details, loadDetail],
  );

  const settle = async (answer) => {
    const read = readSave(answer);

    if (read.outcome === SAVE_OUTCOMES.done) {
      await map.reload({ isQuiet: true });
    }

    return read;
  };

  const addRole = async ({ organizationId, applicationId, projectId, role, from, until }) => {
    const entitlement = readSave(
      await services.applicationEntitlementService.create({
        user_id: userId,
        app_id: applicationId,
        project_id: projectId || undefined,
        organization_id: organizationId,
      }),
    );

    if (entitlement.outcome !== SAVE_OUTCOMES.done) {
      return entitlement;
    }

    return settle(
      await services.applicationRoleAssignmentService.create({
        user_id: userId,
        app_id: applicationId,
        role_id: role.id,
        role_slug: role.slug,
        organization_id: organizationId,
        valid_from: from || undefined,
        valid_until: until || undefined,
      }),
    );
  };

  return {
    state: map.state,
    organizations: map.value || [],
    openId,
    detail: openId ? details[openId] || null : null,
    toggle,
    reload: map.reload,
    retryDetail: () => loadDetail(openId),
    addRole,
    removeRole: async (assignmentId) => settle(await services.applicationRoleAssignmentService.delete({ id: assignmentId })),
    applyProfile: async (profileId) =>
      settle(await services.userManagementService.assignAccessProfile({ identity, access_profile_id: profileId })),
    addToOrganization: async (organizationId) =>
      settle(await services.organizationMembershipService.create({ user_id: userId, organization_id: organizationId })),
    loadProfiles: async (organizationId) =>
      readItems(
        await services.accessProfileService.getByParameters({ queryselector: 'organization-id', search: organizationId }),
      ),
    loadPermissions,
  };
}

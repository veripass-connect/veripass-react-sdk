import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { organizationDetailOf } from '@components/user/user-management/manager/user-access-map';
import { LOAD_STATES, SAVE_OUTCOMES, itemsOf, readItems, readSave } from '@components/user/user-management/shared/people-flow';
import { permissionsLoaderOf } from '@components/user/user-management/shared/role-permissions';

import { TEAM_STATUSES, readPeople, roleOptionsOf, teamRolesOf, teamRowsOf } from './team-flow';

const EMPTY = Object.freeze({
  state: LOAD_STATES.loading,
  teams: [],
  memberships: [],
  people: [],
  accessState: LOAD_STATES.loading,
  assignments: [],
  detail: null,
});
const ROLE_PAGE = 500;
const WITHOUT_DELETED = TEAM_STATUSES.deleted;

/**
 * The teams of an organization, the people in them and the people that can be added. Everything is
 * asked once: the teams, every membership of the organization, its directory and the roles its
 * teams give (with the roles, applications and projects that name them). Each change is
 * sent to the service and the lists are asked again, without the screen going back to loading.
 *
 * @param {Object} args
 * @param {Object} args.services What `usePeopleServices` answers.
 * @param {string} args.organizationId The organization whose teams are shown.
 * @param {string} [args.locale='en'] The order of the names.
 * @returns {{ state: string, rows: Array, people: Array, reload: Function, createTeam: Function,
 *   saveTeam: Function, deleteTeam: Function, addMember: Function, changeRole: Function, removeMember: Function,
 *   accessState: string, roleOptionsOf: Function, giveRole: Function, takeRole: Function, loadPermissions: Function }}
 *   `accessState` is of the roles the teams give: the teams are shown even when it failed.
 */
export function useTeams({ services, organizationId, locale = 'en' }) {
  const [data, setData] = useState(EMPTY);
  const isAlive = useRef(true);
  const asked = useRef(0);
  const statuses = useRef(null);

  const load = useCallback(async () => {
    const ticket = (asked.current += 1);

    if (!organizationId) {
      setData({ ...EMPTY, state: LOAD_STATES.missing });
      return;
    }

    const byOrganization = { queryselector: 'organization-id', search: organizationId };
    const [teams, memberships, directory, assignments, roles, applications, projects] = await Promise.all([
      services.teamManagementService.getByParameters({
        queryselector: 'organization-id',
        search: organizationId,
        exclude_status: WITHOUT_DELETED,
      }),
      services.teamUserMembershipService.getByParameters({
        queryselector: 'organization-id',
        search: organizationId,
        exclude_status: WITHOUT_DELETED,
      }),
      services.userManagementService.getByParameters({ queryselector: 'directory', search: organizationId }),
      services.teamRoleAssignmentService.getByParameters({ ...byOrganization, exclude_status: WITHOUT_DELETED }),
      services.roleService.getByParameters({ ...byOrganization, pageSize: ROLE_PAGE }),
      services.appManagementService.getByParameters(byOrganization),
      services.projectManagementService.getByParameters(byOrganization),
    ]);

    if (!isAlive.current || ticket !== asked.current) {
      return;
    }

    const teamList = readItems(teams);
    const membershipList = readItems(memberships);

    if (teamList.state !== LOAD_STATES.ready || membershipList.state !== LOAD_STATES.ready) {
      const state = [teamList.state, membershipList.state].includes(LOAD_STATES.refused)
        ? LOAD_STATES.refused
        : LOAD_STATES.failed;

      setData((current) => ({ ...current, state }));
      return;
    }

    // Without the directory the teams are still shown: their people keep their place without a name.
    setData({
      state: LOAD_STATES.ready,
      teams: teamList.items,
      memberships: membershipList.items,
      people: readPeople(itemsOf(directory) || []),
      // The roles a team gives are told apart from the teams: a failure there leaves the list standing.
      accessState: readItems(assignments).state,
      assignments: itemsOf(assignments) || [],
      detail: organizationDetailOf({
        roles: itemsOf(roles) || [],
        applications: itemsOf(applications) || [],
        projects: itemsOf(projects) || [],
      }),
    });
  }, [services, organizationId]);

  useEffect(() => {
    isAlive.current = true;
    setData(EMPTY);
    load();

    return () => {
      isAlive.current = false;
    };
  }, [load]);

  const reload = useCallback(() => {
    setData((current) => ({ ...current, state: LOAD_STATES.loading }));

    return load();
  }, [load]);

  const settle = useCallback(
    async (answer) => {
      const read = readSave(answer);

      if (read.outcome === SAVE_OUTCOMES.done) {
        await load();
      }

      return read;
    },
    [load],
  );

  const statusOf = useCallback(
    async (name) => {
      if (!statuses.current) {
        const answer = await services.teamManagementService.getByParameters({ queryselector: 'status' });

        statuses.current = answer?.success ? answer.result : null;
      }

      return statuses.current?.[name] || null;
    },
    [services],
  );

  const createTeam = useCallback(
    async ({ name, slug, description, memberIds = [] }) => {
      const created = readSave(
        await services.teamManagementService.create({ organization_id: organizationId, name, slug, description }),
      );
      const teamId = created.result?.id;

      if (created.outcome !== SAVE_OUTCOMES.done || !teamId) {
        return { ...created, outcome: created.outcome === SAVE_OUTCOMES.done ? SAVE_OUTCOMES.failed : created.outcome };
      }

      const added = await Promise.all(
        memberIds.map((userId) =>
          services.teamUserMembershipService.create({ user_id: userId, team_id: teamId, organization_id: organizationId }),
        ),
      );

      await load();

      return { ...created, failedMembers: added.filter((answer) => !answer?.success).length };
    },
    [services, organizationId, load],
  );

  const saveTeam = useCallback(
    async (teamId, changes) => {
      const stored = data.teams.find((team) => team.id === teamId);
      const status = changes.status ? await statusOf(changes.status) : stored?.status;

      if (!stored || !status) {
        return { outcome: SAVE_OUTCOMES.failed, result: null };
      }

      // The service rebuilds the record from what it receives: the whole team goes, with the changes on top.
      return settle(
        await services.teamManagementService.update({
          id: stored.id,
          organization_id: stored.organization_id,
          slug: stored.slug,
          name: changes.name ?? stored.name,
          description: changes.description ?? stored.description,
          members: stored.members,
          status,
        }),
      );
    },
    [services, data.teams, statusOf, settle],
  );

  const deleteTeam = useCallback(
    async (teamId) => settle(await services.teamManagementService.delete({ id: teamId })),
    [services, settle],
  );

  const addMember = useCallback(
    async (teamId, userId) =>
      settle(
        await services.teamUserMembershipService.create({ user_id: userId, team_id: teamId, organization_id: organizationId }),
      ),
    [services, organizationId, settle],
  );

  const changeRole = useCallback(
    async (membershipId, role) => settle(await services.teamUserMembershipService.update({ id: membershipId, role })),
    [services, settle],
  );

  const removeMember = useCallback(
    async (membershipId) => settle(await services.teamUserMembershipService.delete({ id: membershipId })),
    [services, settle],
  );

  const giveRole = useCallback(
    async (teamId, roleId) =>
      settle(
        await services.teamRoleAssignmentService.create({ team_id: teamId, role_id: roleId, organization_id: organizationId }),
      ),
    [services, organizationId, settle],
  );

  const takeRole = useCallback(
    async (assignmentId) => settle(await services.teamRoleAssignmentService.delete({ id: assignmentId })),
    [services, settle],
  );

  const loadPermissions = useMemo(() => permissionsLoaderOf(services), [services]);
  const roles = useMemo(
    () => teamRolesOf({ assignments: data.assignments, detail: data.detail, locale }),
    [data.assignments, data.detail, locale],
  );
  const rows = useMemo(
    () => teamRowsOf({ teams: data.teams, memberships: data.memberships, people: data.people, roles, locale }),
    [data.teams, data.memberships, data.people, roles, locale],
  );
  const optionsOf = useCallback((given) => roleOptionsOf({ detail: data.detail, given }), [data.detail]);

  return {
    state: data.state,
    rows,
    people: data.people,
    reload,
    createTeam,
    saveTeam,
    deleteTeam,
    addMember,
    changeRole,
    removeMember,
    accessState: data.accessState,
    roleOptionsOf: optionsOf,
    giveRole,
    takeRole,
    loadPermissions,
  };
}

import { useCallback, useEffect, useRef, useState } from 'react';

import { TEAM_STATUSES } from '@components/team/shared/team-flow';
import { LOAD_STATES, readItems } from '@components/user/user-management/shared/people-flow';

import { defaultRoleOf, organizationRolesOf, teamChoicesOf } from './user-create-flow';

const ROLE_PAGE = 500;
const EMPTY = { state: LOAD_STATES.loading, roles: [], teams: [], defaultRole: null };

/**
 * The roles and the teams of an organization a new person can be left with. They are asked once,
 * when the dialog opens. One of the two lists is enough to go on: the other stays empty.
 *
 * @param {Object} args
 * @param {Object} args.services What `usePeopleServices` answers.
 * @param {string} [args.organizationId] Without it nothing is asked (`state` is `missing`).
 * @param {string} [args.locale='en']
 */
export function useUserCreateAccess({ services, organizationId = '', locale = 'en' }) {
  const [data, setData] = useState(EMPTY);
  const isAlive = useRef(true);
  const asked = useRef(0);

  const load = useCallback(async () => {
    const ticket = (asked.current += 1);

    if (!organizationId) {
      setData({ ...EMPTY, state: LOAD_STATES.missing });
      return;
    }

    const byOrganization = { queryselector: 'organization-id', search: organizationId };
    const withoutDeleted = { ...byOrganization, exclude_status: TEAM_STATUSES.deleted };
    const [roles, teams, assignments, applications, projects] = await Promise.all([
      services.roleService.getByParameters({ ...byOrganization, pageSize: ROLE_PAGE }),
      services.teamManagementService.getByParameters(withoutDeleted),
      services.teamRoleAssignmentService.getByParameters(withoutDeleted),
      services.appManagementService.getByParameters(byOrganization),
      services.projectManagementService.getByParameters(byOrganization),
    ]);

    if (!isAlive.current || ticket !== asked.current) {
      return;
    }

    const roleList = readItems(roles);
    const teamList = readItems(teams);
    const states = [roleList.state, teamList.state];

    if (!states.includes(LOAD_STATES.ready)) {
      setData({ ...EMPTY, state: states.includes(LOAD_STATES.refused) ? LOAD_STATES.refused : LOAD_STATES.failed });
      return;
    }

    const lists = { roles: roleList.items, applications: readItems(applications).items, projects: readItems(projects).items };
    const options = organizationRolesOf(lists);

    setData({
      state: LOAD_STATES.ready,
      roles: options,
      teams: teamChoicesOf({ ...lists, teams: teamList.items, assignments: readItems(assignments).items, locale }),
      defaultRole: defaultRoleOf(options),
    });
  }, [services, organizationId, locale]);

  useEffect(() => {
    isAlive.current = true;
    setData(EMPTY);
    load();

    return () => {
      isAlive.current = false;
    };
  }, [load]);

  const reload = useCallback(() => {
    setData(EMPTY);

    return load();
  }, [load]);

  return { ...data, reload };
}

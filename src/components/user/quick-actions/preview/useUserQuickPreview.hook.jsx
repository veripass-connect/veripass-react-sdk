import { useCallback } from 'react';

import { accessMapOf, humanizeSlug } from '@components/user/user-management/manager/user-access-map';
import { useUserRead } from '@components/user/user-management/manager/useUserRead.hook';
import { LOAD_STATES, itemsOf } from '@components/user/user-management/shared/people-flow';

const WITHOUT_DELETED = 'deleted';

/**
 * What the quick view of a person adds to what the host already handed: since when they are in
 * the organization, their roles there and their teams. Four lists asked once; one the person may
 * not see is left out.
 *
 * @param {Object} args
 * @param {Object} args.services What `usePeopleServices` answers.
 * @param {string} args.userId The id of the account.
 * @param {string} args.organizationId The organization of who looks.
 * @param {Object} args.builtInNames The names of the roles every organization is born with, by slug.
 */
export function useUserQuickPreview({ services, userId, organizationId, builtInNames }) {
  const load = useCallback(async () => {
    if (!userId || !organizationId) {
      return { state: LOAD_STATES.ready, value: { since: null, roles: [], teams: [] } };
    }

    const [memberships, assignments, teamMemberships, teams] = await Promise.all([
      services.organizationMembershipService.getByParameters({ queryselector: 'user-id', search: userId }),
      services.applicationRoleAssignmentService.getByParameters({
        queryselector: 'user-id',
        search: userId,
        organization_id: organizationId,
        exclude_status: WITHOUT_DELETED,
      }),
      services.teamUserMembershipService.getByParameters({
        queryselector: 'user-id',
        search: userId,
        exclude_status: WITHOUT_DELETED,
      }),
      services.teamManagementService.getByParameters({
        queryselector: 'organization-id',
        search: organizationId,
        exclude_status: WITHOUT_DELETED,
      }),
    ]);
    const organization = accessMapOf({ memberships: itemsOf(memberships) || [], assignments: itemsOf(assignments) || [] }).find(
      (known) => known.id === organizationId,
    );
    const teamIds = new Set((itemsOf(teamMemberships) || []).map((membership) => membership.team_id));

    return {
      state: LOAD_STATES.ready,
      value: {
        since: organization?.since || null,
        roles: [
          ...new Set(
            (organization?.roles || []).map((role) => builtInNames[role.roleSlug] || humanizeSlug(role.roleSlug)).filter(Boolean),
          ),
        ],
        teams: (itemsOf(teams) || []).filter((team) => teamIds.has(team.id)).map((team) => team.name || team.slug),
      },
    };
  }, [services, userId, organizationId, builtInNames]);
  const read = useUserRead(load);

  return { state: read.state, since: read.value?.since || null, roles: read.value?.roles || [], teams: read.value?.teams || [] };
}

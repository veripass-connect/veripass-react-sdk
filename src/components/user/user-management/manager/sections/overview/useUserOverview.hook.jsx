import { useCallback } from 'react';

import { readList, readOverview, twoStepSummaryOf } from '@components/security/account/shared/security-flow';
import { useSecurityServices } from '@components/security/account/shared/useSecurityServices.hook';

import { LOAD_STATES, itemsOf, readItems } from '../../../shared/people-flow';
import { accessMapOf } from '../../user-access-map';
import { readActivity, readContracts } from '../../user-manager-flow';
import { useUserRead } from '../../useUserRead.hook';

const WITHOUT_DELETED = 'deleted';
const ROLE_PAGE = 200;
const RECENT_EVENTS = 3;
const SKIPPED = Object.freeze({ state: LOAD_STATES.ready, value: null });
const stateOnly = (state) => ({ state, value: null });

/**
 * What the overview of an account says about each of its sections, each asked on its own so one
 * that fails does not hide the others. What only its owner may see is not asked for on somebody
 * else's account.
 *
 * @param {Object} args
 * @param {Object} args.services What `usePeopleServices` answers.
 * @param {Object} args.account What `useUserAccount` answers.
 * @param {{ services: Object, apiKey: string, environment: string }} args.host What the host handed the manager.
 * @param {string} args.locale
 * @param {string} [args.organizationId] The organization of who looks: it is the one shown when the person belongs to it.
 */
export function useUserOverview({ services, account, host, locale, organizationId = '' }) {
  const { id: userId, identity } = account.account;
  const { isOwn } = account;
  const securityServices = useSecurityServices({ services: host.services, apiKey: host.apiKey, environment: host.environment });

  const loadAccess = useCallback(async () => {
    const [memberships, assignments] = await Promise.all([
      services.organizationMembershipService.getByParameters({ queryselector: 'user-id-expanded', search: userId }),
      services.applicationRoleAssignmentService.getByParameters({
        queryselector: 'user-id',
        search: userId,
        exclude_status: WITHOUT_DELETED,
      }),
    ]);
    const failed = [readItems(memberships), readItems(assignments)].find((read) => read.state !== LOAD_STATES.ready);

    if (failed) {
      return stateOnly(failed.state);
    }

    const map = accessMapOf({ memberships: itemsOf(memberships), assignments: itemsOf(assignments), locale });
    const shown = map.find((organization) => organization.id === organizationId) || map[0] || null;

    // An assignment names its role by id: the overview names the roles of the organization it shows.
    if (shown?.roles.some((role) => !role.roleSlug)) {
      const roles = itemsOf(
        await services.roleService.getByParameters({ queryselector: 'organization-id', search: shown.id, pageSize: ROLE_PAGE }),
      );
      const namesById = new Map((roles || []).map((role) => [role.id, role.name || role.slug || '']));

      shown.roles = shown.roles.map((role) => ({ ...role, roleName: namesById.get(role.roleId) || '' }));
    }

    return { state: LOAD_STATES.ready, value: { shown, count: map.length } };
  }, [services, userId, locale, organizationId]);

  const loadTeams = useCallback(async () => {
    const organizations = readItems(
      await services.organizationMembershipService.getByParameters({
        queryselector: 'user-id',
        search: userId,
        exclude_status: WITHOUT_DELETED,
      }),
    );

    if (organizations.state !== LOAD_STATES.ready) {
      return stateOnly(organizations.state);
    }

    // Teams belong to an organization and the service answers them in one organization at a time:
    // a request that names none is refused. One pair of requests for each organization of the person.
    const organizationIds = [...new Set(organizations.items.map((membership) => membership.organization_id).filter(Boolean))];
    const answers = await Promise.all(
      organizationIds.map(async (organizationId) => {
        const memberships = readItems(
          await services.teamUserMembershipService.getByParameters({
            queryselector: 'user-id',
            search: userId,
            organization_id: organizationId,
            exclude_status: WITHOUT_DELETED,
          }),
        );
        const own = memberships.items.filter(
          (membership) => membership.user_id === userId && (membership.organization_id || organizationId) === organizationId,
        );

        if (memberships.state !== LOAD_STATES.ready || !own.length) {
          return { state: memberships.state, teamIds: [], names: [] };
        }

        const teamIds = [...new Set(own.map((membership) => membership.team_id))];
        const teams = await services.teamManagementService.getByParameters({
          queryselector: 'organization-id',
          search: organizationId,
          exclude_status: WITHOUT_DELETED,
        });
        const names = (itemsOf(teams) || [])
          .filter((team) => teamIds.includes(team.id))
          .map((team) => team.name || team.slug)
          .filter(Boolean);

        return { state: LOAD_STATES.ready, teamIds, names };
      }),
    );
    const read = answers.filter((answer) => answer.state === LOAD_STATES.ready);

    // Nothing could be read where the person belongs: say why, instead of "no teams".
    if (answers.length && !read.length) {
      return stateOnly(answers.some((answer) => answer.state === LOAD_STATES.refused) ? LOAD_STATES.refused : LOAD_STATES.failed);
    }

    return {
      state: LOAD_STATES.ready,
      value: { names: read.flatMap((answer) => answer.names), count: read.flatMap((answer) => answer.teamIds).length },
    };
  }, [services, userId]);

  const loadSecurity = useCallback(async () => {
    if (!isOwn) {
      return SKIPPED;
    }

    const [factors, passkeys, summary] = await Promise.all([
      securityServices.factorService.get({ queryselector: 'mine' }),
      securityServices.passkeyService.get({ queryselector: 'mine' }),
      securityServices.accountSecurityService.get({ queryselector: 'mine' }),
    ]);
    const factorList = readList(factors);
    const passkeyList = readList(passkeys);

    if (!factorList.ok || !passkeyList.ok) {
      return stateOnly(LOAD_STATES.failed);
    }

    return {
      state: LOAD_STATES.ready,
      value: {
        isTwoStepOn: twoStepSummaryOf({ factors: factorList.items }).isActive,
        passkeyCount: passkeyList.items.length,
        // Without the summary the account is taken as one that manages its own sign-in.
        isManagedByProvider: Boolean(readOverview(summary).isManagedByProvider),
      },
    };
  }, [securityServices, isOwn]);

  const loadContracts = useCallback(async () => {
    if (!isOwn) {
      return SKIPPED;
    }

    const answer = await services.identityContractService.getMine();
    const read = readItems(answer);

    if (read.state !== LOAD_STATES.ready) {
      return stateOnly(read.state);
    }

    return {
      state: LOAD_STATES.ready,
      value: { pendingCount: readContracts(read.items, [identity, userId]).filter((contract) => contract.isPending).length },
    };
  }, [services, isOwn, identity, userId]);

  const loadActivity = useCallback(async () => {
    const answer = await services.eventLoggerService.getByParameters({ queryselector: 'user-id', search: userId });
    const read = readItems(answer);

    return read.state === LOAD_STATES.ready
      ? { state: LOAD_STATES.ready, value: readActivity(read.items, { locale }).slice(0, RECENT_EVENTS) }
      : stateOnly(read.state);
  }, [services, userId, locale]);

  return {
    access: useUserRead(loadAccess),
    teams: useUserRead(loadTeams),
    security: useUserRead(loadSecurity),
    contracts: useUserRead(loadContracts),
    activity: useUserRead(loadActivity),
  };
}

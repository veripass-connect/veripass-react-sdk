import { useMemo } from 'react';
import {
  AccessProfileService,
  AppManagementService,
  ApplicationEntitlementService,
  ApplicationRoleAssignmentService,
  AuthStandardService,
  ClaimService,
  EventLoggerService,
  IdentityContractService,
  OrganizationAdmissionService,
  OrganizationMembershipService,
  ProjectManagementService,
  RoleService,
  TeamManagementService,
  TeamRoleAssignmentService,
  TeamUserMembershipService,
  UserManagementService,
} from '@services';
import { accessThemeOf } from '@components/auth/access/shared/access-theme';
import { useAuth } from '@hooks/useAuth.hook';

import { sessionOrganizationOf, sessionPersonIdsOf } from './people-flow';

/**
 * The services the team and account screens talk to. A host, a test or a story hands stand-ins
 * through `services`; any it leaves out is the real one. The stand-ins of the security family
 * travel in the same object and are read by its own screens.
 */
export function usePeopleServices({ services = null, apiKey = '', environment = undefined } = {}) {
  return useMemo(() => {
    const settings = environment ? { environment } : {};
    const build = (Service) => new Service({ apiKey, settings });

    return {
      accessProfileService: services?.accessProfileService || build(AccessProfileService),
      appManagementService: services?.appManagementService || build(AppManagementService),
      applicationEntitlementService: services?.applicationEntitlementService || build(ApplicationEntitlementService),
      applicationRoleAssignmentService: services?.applicationRoleAssignmentService || build(ApplicationRoleAssignmentService),
      authService: services?.authService || build(AuthStandardService),
      claimService: services?.claimService || build(ClaimService),
      eventLoggerService: services?.eventLoggerService || build(EventLoggerService),
      identityContractService: services?.identityContractService || build(IdentityContractService),
      organizationAdmissionService: services?.organizationAdmissionService || build(OrganizationAdmissionService),
      organizationMembershipService: services?.organizationMembershipService || build(OrganizationMembershipService),
      projectManagementService: services?.projectManagementService || build(ProjectManagementService),
      roleService: services?.roleService || build(RoleService),
      teamManagementService: services?.teamManagementService || build(TeamManagementService),
      teamRoleAssignmentService: services?.teamRoleAssignmentService || build(TeamRoleAssignmentService),
      teamUserMembershipService: services?.teamUserMembershipService || build(TeamUserMembershipService),
      userManagementService: services?.userManagementService || build(UserManagementService),
    };
  }, [services, apiKey, environment]);
}

/** The texts and the colours of a screen, from the `ui` and `locale` props of a host. */
export function usePeopleLook({ ui = null, locale = 'en', copyOf }) {
  const copy = useMemo(() => copyOf({ locale, copy: ui?.copy }), [copyOf, locale, ui?.copy]);
  const colors = useMemo(() => accessThemeOf(ui?.theme), [ui?.theme]);

  return { copy, colors, locale };
}

/**
 * Who is looking and from which organization, read from the session. A host that already knows
 * hands `organization` (`{ id, name }`) or `viewer` (`{ ids, isAdmin }`) and the session is not asked.
 */
export function usePeopleSession({ organization = null, viewer = null } = {}) {
  const auth = useAuth();
  const user = auth?.user || null;

  return useMemo(() => {
    const fromSession = sessionOrganizationOf(user);

    return {
      organization: { id: organization?.id || fromSession.id, name: organization?.name || fromSession.name },
      personIds: viewer?.ids || sessionPersonIdsOf(user),
      isAdmin: viewer?.isAdmin ?? Boolean(auth?.isAdmin),
    };
  }, [user, auth?.isAdmin, organization?.id, organization?.name, viewer?.ids, viewer?.isAdmin]);
}

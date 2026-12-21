import { useMemo } from 'react';
import {
  AccessRuleService,
  AppManagementService,
  ApplicationEntitlementService,
  ApplicationRoleAssignmentService,
  CapabilityService,
  ClaimService,
  OrganizationManagementService,
  RoleService,
  UserManagementService,
} from '@services';

/**
 * The services the roles of an organization talk to. A host, a test or a story hands stand-ins
 * through `services`; any it leaves out is the real one.
 */
export function useOrganizationRolesServices({ services = null, apiKey = '', environment = undefined } = {}) {
  return useMemo(() => {
    const settings = environment ? { environment } : {};
    const build = (Service) => new Service({ apiKey, settings });

    return {
      accessRuleService: services?.accessRuleService || build(AccessRuleService),
      roleService: services?.roleService || build(RoleService),
      claimService: services?.claimService || build(ClaimService),
      capabilityService: services?.capabilityService || build(CapabilityService),
      assignmentService: services?.assignmentService || build(ApplicationRoleAssignmentService),
      entitlementService: services?.entitlementService || build(ApplicationEntitlementService),
      productService: services?.productService || build(AppManagementService),
      organizationService: services?.organizationService || build(OrganizationManagementService),
      userService: services?.userService || build(UserManagementService),
    };
  }, [services, apiKey, environment]);
}

import { useMemo } from 'react';
import {
  AccessRuleService,
  ClaimService,
  OauthClientService,
  OauthResourceService,
  SecurityAuditService,
  UserManagementService,
} from '@services';

/**
 * The services the security log of an organization talks to. A host, a test or a story hands
 * stand-ins through `services`; any it leaves out is the real one.
 */
export function useOrganizationAuditServices({ services = null, apiKey = '', environment = undefined } = {}) {
  return useMemo(() => {
    const settings = environment ? { environment } : {};
    const build = (Service) => new Service({ apiKey, settings });

    return {
      accessRuleService: services?.accessRuleService || build(AccessRuleService),
      auditService: services?.auditService || build(SecurityAuditService),
      claimService: services?.claimService || build(ClaimService),
      clientService: services?.clientService || build(OauthClientService),
      resourceService: services?.resourceService || build(OauthResourceService),
      userService: services?.userService || build(UserManagementService),
    };
  }, [services, apiKey, environment]);
}

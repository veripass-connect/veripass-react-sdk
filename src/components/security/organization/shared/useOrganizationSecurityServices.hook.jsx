import { useMemo } from 'react';
import {
  AccessRuleService,
  ClaimService,
  MemberSessionService,
  OrganizationConnectorService,
  OrganizationDomainService,
  OrganizationPolicyService,
  RoleService,
  ScimTokenService,
} from '@services';

/**
 * The services the security of an organization talks to. A host, a test or a story hands
 * stand-ins through `services`; any it leaves out is the real one.
 */
export function useOrganizationSecurityServices({ services = null, apiKey = '', environment = undefined } = {}) {
  return useMemo(() => {
    const settings = environment ? { environment } : {};
    const build = (Service) => new Service({ apiKey, settings });

    return {
      accessRuleService: services?.accessRuleService || build(AccessRuleService),
      claimService: services?.claimService || build(ClaimService),
      connectorService: services?.connectorService || build(OrganizationConnectorService),
      domainService: services?.domainService || build(OrganizationDomainService),
      memberSessionService: services?.memberSessionService || build(MemberSessionService),
      policyService: services?.policyService || build(OrganizationPolicyService),
      roleService: services?.roleService || build(RoleService),
      scimTokenService: services?.scimTokenService || build(ScimTokenService),
    };
  }, [services, apiKey, environment]);
}

import { useMemo } from 'react';
import {
  AccessRuleService,
  ApiKeyService,
  AppManagementService,
  ClaimService,
  OauthClientService,
  OauthConsentService,
  OauthResourceService,
  ProjectManagementService,
  UserManagementService,
} from '@services';

/**
 * The services the applications of an organization talk to. A host, a test or a story hands
 * stand-ins through `services`; any it leaves out is the real one.
 */
export function useOrganizationApplicationsServices({ services = null, apiKey = '', environment = undefined } = {}) {
  return useMemo(() => {
    const settings = environment ? { environment } : {};
    const build = (Service) => new Service({ apiKey, settings });

    return {
      accessRuleService: services?.accessRuleService || build(AccessRuleService),
      claimService: services?.claimService || build(ClaimService),
      clientService: services?.clientService || build(OauthClientService),
      resourceService: services?.resourceService || build(OauthResourceService),
      consentService: services?.consentService || build(OauthConsentService),
      apiKeyService: services?.apiKeyService || build(ApiKeyService),
      projectService: services?.projectService || build(ProjectManagementService),
      productService: services?.productService || build(AppManagementService),
      userService: services?.userService || build(UserManagementService),
    };
  }, [services, apiKey, environment]);
}

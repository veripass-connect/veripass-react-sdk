import { useMemo } from 'react';
import { IdentityVerificationRequestService, IdentityVerificationService } from '@services';

/**
 * The services the verification of an organization talks to. A host, a test or a story hands
 * stand-ins through `services`; any it leaves out is the real one.
 */
export function useOrganizationVerificationServices({ services = null, apiKey = '', environment = undefined } = {}) {
  return useMemo(() => {
    const settings = environment ? { environment } : {};

    return {
      verificationService:
        services?.verificationService || new IdentityVerificationService({ apiKey, settings: { session: true, ...settings } }),
      requestService: services?.requestService || new IdentityVerificationRequestService({ apiKey, settings }),
    };
  }, [services, apiKey, environment]);
}

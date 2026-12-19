import { useMemo } from 'react';
import {
  AccountSecurityService,
  AuthStandardService,
  ConnectedApplicationService,
  FactorService,
  KnownDeviceService,
  PasskeyService,
  PersonalApiKeyService,
  RecoveryCodeService,
  SessionService,
} from '@services';
import { createPasskey, getPasskey, isPasskeySupported } from '@/utils/webauthn';

/**
 * The services the security screens talk to. A host, a test or a story hands stand-ins through
 * `services`; any it leaves out is the real one.
 */
export function useSecurityServices({ services = null, apiKey = '', environment = undefined } = {}) {
  return useMemo(() => {
    const settings = environment ? { environment } : {};
    const build = (Service) => new Service({ apiKey, settings });

    return {
      accountSecurityService: services?.accountSecurityService || build(AccountSecurityService),
      authService: services?.authService || build(AuthStandardService),
      connectedApplicationService: services?.connectedApplicationService || build(ConnectedApplicationService),
      factorService: services?.factorService || build(FactorService),
      knownDeviceService: services?.knownDeviceService || build(KnownDeviceService),
      passkeyService: services?.passkeyService || build(PasskeyService),
      personalApiKeyService: services?.personalApiKeyService || build(PersonalApiKeyService),
      recoveryCodeService: services?.recoveryCodeService || build(RecoveryCodeService),
      sessionService: services?.sessionService || build(SessionService),
      // The ceremony of the browser. A story or a test replaces it; nothing else does.
      webauthn: services?.webauthn || { createPasskey, getPasskey, isPasskeySupported },
    };
  }, [services, apiKey, environment]);
}

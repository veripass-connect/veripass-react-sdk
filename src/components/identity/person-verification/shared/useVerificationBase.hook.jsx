import { useCallback, useEffect, useMemo, useRef } from 'react';
import { accessThemeOf } from '@components/auth/access/shared/access-theme';
import { useSecurityProof } from '@components/security/account/proof/useSecurityProof.hook';
import { securityCopyOf } from '@components/security/account/shared/security.copy';
import { useSecurityServices } from '@components/security/account/shared/useSecurityServices.hook';
import { IdentityBiometricService, IdentityPersonVerificationService, IdentityVerificationRequestService } from '@services';

import { browserMedia } from './media';
import { eventOf } from './verification-flow';
import { personVerificationCopyOf } from './verification.copy';

/**
 * The services the person-verification screens talk to: the verification, the face and the voice,
 * what organizations asked of the person, and those of "Confirm it is you". A host, a test or a story hands stand-ins through `services`;
 * any it leaves out is the real one.
 */
export function useVerificationServices({ services = null, apiKey = '', environment = undefined } = {}) {
  const security = useSecurityServices({ services, apiKey, environment });

  return useMemo(() => {
    const settings = environment ? { environment } : {};
    const build = (Service) => new Service({ apiKey, settings });

    return {
      ...security,
      personVerificationService: services?.personVerificationService || build(IdentityPersonVerificationService),
      biometricService: services?.biometricService || build(IdentityBiometricService),
      verificationRequestService: services?.verificationRequestService || build(IdentityVerificationRequestService),
    };
  }, [security, services, apiKey, environment]);
}

/**
 * What every hook of the family starts from: the services and the guard that asks the person to
 * prove who they are. A component that mounts several pieces hands its own `proof` so they share
 * one dialog; a piece that stands alone gets one of its own, answered as `proofDialog`.
 */
export function useVerificationBase({ services = null, apiKey = '', environment = undefined, proof = null } = {}) {
  const resolved = useVerificationServices({ services, apiKey, environment });
  const own = useSecurityProof({ services: resolved });

  return { services: resolved, guard: proof?.guard || own.guard, proofDialog: proof ? null : own.dialog };
}

/** The texts and the colours of a screen of the family, from the `ui` and `locale` props of a host. */
export function useVerificationLook({ ui = null, locale = 'en' } = {}) {
  const copy = useMemo(() => personVerificationCopyOf({ locale, copy: ui?.copy }), [locale, ui?.copy]);
  const proofCopy = useMemo(() => securityCopyOf({ locale }), [locale]);
  const colors = useMemo(() => accessThemeOf(ui?.theme), [ui?.theme]);

  return { copy, proofCopy, colors, locale };
}

/** The camera, the microphone and the files: those of the browser, or the stand-in a story hands. */
export const mediaOf = (media) => media || browserMedia;

/** Tells a host what happened, in the shape of the events of the SDK. It keeps its identity between renders. */
export function useVerificationEvents(onEvent) {
  const handler = useRef(onEvent);

  useEffect(() => {
    handler.current = onEvent;
  }, [onEvent]);

  return useCallback((action, payload = null) => handler.current?.(eventOf(action, payload)), []);
}

/** Whether the component is still mounted, for answers that arrive late. */
export function useIsAlive() {
  const isAlive = useRef(true);

  useEffect(() => {
    isAlive.current = true;

    return () => {
      isAlive.current = false;
    };
  }, []);

  return isAlive;
}

import { useCallback, useRef, useState } from 'react';

import { useSecurityConnectedApps } from './connected-apps/useSecurityConnectedApps.hook';
import { useSecurityDevices } from './devices/useSecurityDevices.hook';
import { useSecurityPasskeys } from './passkeys/useSecurityPasskeys.hook';
import { useSecurityPassword } from './password/useSecurityPassword.hook';
import { useSecurityPersonalKeys } from './personal-keys/useSecurityPersonalKeys.hook';
import { useSecurityProof } from './proof/useSecurityProof.hook';
import { useSecurityRecoveryCodes } from './recovery-codes/useSecurityRecoveryCodes.hook';
import { useSecuritySessions } from './sessions/useSecuritySessions.hook';
import { LIST_STATES, SECURITY_SECTIONS, isPasswordOnly, twoStepSummaryOf } from './shared/security-flow';
import { useSecurityOverview } from './shared/useSecurityOverview.hook';
import { useSecurityServices } from './shared/useSecurityServices.hook';
import { useSecurityTwoStep } from './two-step/useSecurityTwoStep.hook';

/** What a change in one section makes stale in the others. */
const STALE_AFTER = Object.freeze({
  [SECURITY_SECTIONS.password]: ['overview', 'sessions'],
  [SECURITY_SECTIONS.passkeys]: ['sessions'],
  [SECURITY_SECTIONS.twoStep]: ['recoveryCodes', 'sessions'],
});

/**
 * The whole security of the signed-in person: every section of the family over the same services
 * and one "Confirm it is you" for all of them. A change in one section refreshes what it makes
 * stale in the others.
 *
 * @param {Object} [args]
 * @param {Object} [args.services] Stand-ins of the services (tests, stories).
 * @param {string} [args.apiKey] Key of the product, when its services ask for one.
 * @param {string} [args.environment] Environment of the services.
 * @param {Function} [args.onChanged] Called with `{ section, ...detail }` after every change.
 * @param {Function} [args.onSignedOut] Called once every session was closed.
 */
export function useAccountSecurity({
  services = null,
  apiKey = '',
  environment = undefined,
  onChanged = null,
  onSignedOut = null,
} = {}) {
  const resolved = useSecurityServices({ services, apiKey, environment });
  const proof = useSecurityProof({ services: resolved });
  const overview = useSecurityOverview({ services: resolved });
  const [lastChange, setLastChange] = useState(null);
  const reloaders = useRef({});
  const shared = { services: resolved, proof: { guard: proof.guard } };

  const changed = useCallback(
    (section, detail = {}) => {
      const change = { section, ...detail };

      setLastChange(change);
      (STALE_AFTER[section] || []).forEach((name) => reloaders.current[name]?.());
      onChanged?.(change);
    },
    [onChanged],
  );

  const password = useSecurityPassword({ ...shared, onChanged: () => changed(SECURITY_SECTIONS.password) });
  const passkeys = useSecurityPasskeys({ ...shared, onChanged: (change) => changed(SECURITY_SECTIONS.passkeys, { change }) });
  const twoStep = useSecurityTwoStep({ ...shared, onChanged: (detail) => changed(SECURITY_SECTIONS.twoStep, detail) });
  const recoveryCodes = useSecurityRecoveryCodes({ ...shared, onChanged: () => changed(SECURITY_SECTIONS.recoveryCodes) });
  const sessions = useSecuritySessions({ ...shared, onChanged: () => changed(SECURITY_SECTIONS.sessions), onSignedOut });
  const devices = useSecurityDevices({ ...shared, onChanged: () => changed(SECURITY_SECTIONS.devices) });
  const personalKeys = useSecurityPersonalKeys({
    ...shared,
    onChanged: (change) => changed(SECURITY_SECTIONS.personalKeys, { change }),
  });
  const connectedApps = useSecurityConnectedApps({ ...shared, onChanged: () => changed(SECURITY_SECTIONS.connectedApps) });

  reloaders.current = { overview: overview.reload, sessions: sessions.reload, recoveryCodes: recoveryCodes.reload };

  const isKnown =
    overview.state === LIST_STATES.ready && passkeys.state === LIST_STATES.ready && twoStep.state === LIST_STATES.ready;
  const isManagedByProvider = Boolean(overview.overview?.isManagedByProvider);
  // Somebody who entered with a code and has no password is not told the account enters with one.
  const hasOwnPassword = overview.overview?.password?.isSet !== false;
  const twoStepSummary = twoStepSummaryOf({
    factors: twoStep.factors,
    isRequired: Boolean(overview.overview?.organization?.isSecondStepRequired),
  });

  return {
    overview: overview.overview,
    overviewState: overview.state,
    reloadOverview: overview.reload,
    password,
    passkeys,
    twoStep,
    recoveryCodes,
    sessions,
    devices,
    personalKeys,
    connectedApps,
    proofDialog: proof.dialog,
    lastChange,
    isManagedByProvider,
    isSecondStepRequiredWithoutOwn: isKnown && !isManagedByProvider && twoStepSummary.isRequiredWithoutOwn,
    isPasswordOnly:
      isKnown &&
      !twoStepSummary.isRequiredWithoutOwn &&
      isPasswordOnly({
        factorCount: twoStep.factors.length,
        passkeyCount: passkeys.passkeys.length,
        isManagedByProvider,
        hasPassword: hasOwnPassword,
      }),
  };
}

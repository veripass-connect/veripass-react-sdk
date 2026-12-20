import { useMemo } from 'react';
import {
  TeamManagementService,
  TeamUserMembershipService,
  UserManagementService,
  VaultItemService,
  VaultKeyService,
  VaultService,
} from '@services';
import { useSecurityServices } from '@components/security/account/shared/useSecurityServices.hook';
import { useSecurityProof } from '@components/security/account/proof/useSecurityProof.hook';
import { useSecurityLook } from '@components/security/account/shared/useSecurityBase.hook';
import { accessThemeOf } from '@components/auth/access/shared/access-theme';
import { detectVaultSupport, evaluatePasskeyPrf, isPasskeyUnlockSupported } from '@/utils/vault-crypto';

import { vaultCopyOf } from './vault.copy';

/**
 * The services the vault talks to, with the ones of the security family for «Confirm it is you». A
 * host, a test or a story hands stand-ins through `services`; any it leaves out is the real one.
 * `services.vaultPlatform` stands in for what the browser provides (WebCrypto support and the PRF
 * of passkeys).
 */
export function useVaultServices({ services = null, apiKey = '', environment = undefined } = {}) {
  const security = useSecurityServices({ services, apiKey, environment });

  return useMemo(() => {
    const settings = environment ? { environment } : {};
    const build = (Service) => new Service({ apiKey, settings });

    return {
      ...security,
      vaultKeyService: services?.vaultKeyService || build(VaultKeyService),
      vaultService: services?.vaultService || build(VaultService),
      vaultItemService: services?.vaultItemService || build(VaultItemService),
      teamManagementService: services?.teamManagementService || build(TeamManagementService),
      teamUserMembershipService: services?.teamUserMembershipService || build(TeamUserMembershipService),
      userManagementService: services?.userManagementService || build(UserManagementService),
      vaultPlatform: services?.vaultPlatform || { detectVaultSupport, evaluatePasskeyPrf, isPasskeyUnlockSupported },
    };
  }, [security, services, apiKey, environment]);
}

/** The services, the guard that asks for a recent proof and the dialog it opens. */
export function useVaultBase({ services = null, apiKey = '', environment = undefined } = {}) {
  const resolved = useVaultServices({ services, apiKey, environment });
  const proof = useSecurityProof({ services: resolved });

  return { services: resolved, guard: proof.guard, proofDialog: proof.dialog };
}

/** The texts and the colours of a vault screen, from the `ui` and `locale` props of a host. */
export function useVaultLook({ ui = null, locale = 'en' } = {}) {
  const copy = useMemo(() => vaultCopyOf({ locale, copy: ui?.copy }), [locale, ui?.copy]);
  const colors = useMemo(() => accessThemeOf(ui?.theme), [ui?.theme]);
  const security = useSecurityLook({ ui: ui?.securityCopy ? { ...ui, copy: ui.securityCopy } : { theme: ui?.theme }, locale });

  return { copy, colors, locale, securityCopy: security.copy };
}

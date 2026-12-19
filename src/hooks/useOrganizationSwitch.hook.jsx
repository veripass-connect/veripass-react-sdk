import { useCallback, useMemo, useState } from 'react';
import { useAuth } from './useAuth.hook';
import AuthStandardService from '../services/security/auth-standard/auth-standard.service';
import { ORGANIZATION_EVENTS, dispatchOrganizationEvent } from '../components/organization/shared/organization-context.events';

/**
 * Moves the session to another organization of the person (Veripass re-issues it for that organization) and announces
 * `veripass::organization-switched`; the page reloads unless the host cancels that event. The organization switcher
 * uses it, and a host can call it too (to open something that belongs to another organization).
 *
 * `switchOrganization({ id, displayName })` answers `{ ok: true }` or `{ ok: false, message }`.
 * `authService` is a stand-in for the service, for tests and stories.
 */
export const useOrganizationSwitch = ({ apiKey = '', environment, authService: givenAuthService = null } = {}) => {
  const { login } = useAuth();
  const [isSwitching, setIsSwitching] = useState(false);
  const authService = useMemo(
    () => givenAuthService || new AuthStandardService({ apiKey, settings: { environment } }),
    [givenAuthService, apiKey, environment],
  );

  const switchOrganization = useCallback(
    async ({ id, displayName } = {}) => {
      if (!id) {
        return { ok: false, message: '' };
      }

      setIsSwitching(true);

      try {
        const response = await authService.switchContext({ target_organization_id: id });

        if (!response?.success || !response.result) {
          return { ok: false, message: response?.message || '' };
        }

        await login({ user: response.result });

        const shouldReload = dispatchOrganizationEvent(ORGANIZATION_EVENTS.switched, {
          organization: { id, display_name: displayName },
          session: response.result,
        });

        if (shouldReload) {
          window.location.reload();
        }

        return { ok: true };
      } catch {
        return { ok: false, message: '' };
      } finally {
        setIsSwitching(false);
      }
    },
    [authService, login],
  );

  return { switchOrganization, isSwitching };
};

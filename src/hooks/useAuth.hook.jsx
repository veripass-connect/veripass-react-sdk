import React, { createContext, useContext, useMemo, useEffect, useState, useCallback, useRef } from 'react';
import { useLocalStorage } from './useLocalStorage.hook';
import EventLoggerService from '../services/logger/event-logger/event-logger.service';
import { clearVeripassConnection } from '../config/veripass-connection';
import { clearVeripassTicket, clearVeripassTransport } from '../config/veripass-transport-store';
import AuthStandardService from '../services/security/auth-standard/auth-standard.service';
import { isPublicPath, resolveLoginUrl, resolvePublicPaths, withBasename } from './auth-paths';
import { delayUntilExpiry, isTokenExpired } from './session-expiry';
import {
  clearVeripassSessionVault,
  holdVeripassAccessToken,
  isSessionProtected,
  onVeripassAccessToken,
  readVeripassAccessToken,
} from '../config/veripass-session-vault';
import { RENEWAL, renewVeripassSession } from '../services/security/token/renew-session';
import { withoutRefreshSecrets, withoutSessionSecrets } from './session-persistence';
import { guardTargetOf, lockUrlOf, personOfSession } from './session-lock';
import { consumeReturnTo, forgetReturnTo, rememberReturnTo } from './return-to';

export { personOfSession };

// Hosts listen to it to drop whatever must not outlive the session (App Engine's offline cache, for one).
const LOGOUT_EVENT = 'veripass::logout';

const SESSION_STORAGE_KEY = 'veripass::auth::user-data';
// Who a locked session belongs to ({ name, email }, no token): the lock screen asks that one person to prove it again.
const LOCKED_PERSON_STORAGE_KEY = 'veripass::auth::locked-person';
// A protected session is renewed this long before its access token ends, and tried again this often while offline.
const RENEW_AHEAD_MILLISECONDS = 60 * 1000;
const RENEW_RETRY_MILLISECONDS = 30 * 1000;

const ADMIN_CONTEXT_HEADER = 'x-veripass-admin-context-organization';
const ADMIN_CONTEXT_AUDIT_NAMESPACE = 'veripass-admin-context';
const ADMIN_CONTEXT_ACTIVITIES = { enter: 'admin-context.enter', leave: 'admin-context.leave' };

/**
 * Authentication context used to provide user authentication data and functions.
 */
export const AuthContext = createContext();

/**
 * AuthProvider component that wraps around the application or part of it to provide authentication context.
 * It uses local storage to persist user data and provides login, logout, and token retrieval functions.
 *
 * @param {object} props - The component props.
 * @param {React.ReactNode} props.children - The children components that require access to the authentication context.
 * @param {Array<string|RegExp>} [props.publicPaths] - Extra paths reachable without a session, relative to `basename`.
 *   A string is an exact path, or a prefix when it ends in `/*`; a RegExp is tested against the full pathname.
 * @param {string} [props.loginPath='/auth/login'] - Where the guard sends a visitor without a session, relative to `basename`.
 * @param {string} [props.basename=''] - The router basename the app is mounted under.
 * @param {React.ReactNode} [props.restoringFallback=null] - What to show while a protected session is
 *   restored after a reload (one request). Only used with `configureVeripass({ protectedSession: true })`.
 * @param {string} [props.lockPath] - The lock screen, relative to `basename`. With it, a session that ends on its own
 *   (its token expired, its renewal refused) is locked instead of signed out, `lock()` locks it on demand, and while
 *   it is locked every page that is not public sends the person back to it. Without it a session that ends signs out,
 *   and only opening the lock screen itself locks it.
 * @returns {JSX.Element} The provider component for AuthContext.
 */
export const AuthProvider = ({
  children,
  debug,
  publicPaths,
  loginPath,
  basename = '',
  restoringFallback = null,
  lockPath = '',
}) => {
  const publicUrlsList = useRef(resolvePublicPaths({ publicPaths, basename })).current;
  const lockUrl = lockPath ? withBasename(basename, lockPath) : '';
  const [lockedPerson, setLockedPerson] = useLocalStorage(LOCKED_PERSON_STORAGE_KEY, null);
  const [isInitialized, setIsInitialized] = useState(false);
  const isProtected = useRef(isSessionProtected()).current;
  // Whoever signs out on purpose is not taken back to the page they left, nor is the next person to sign in here.
  const isSigningOut = useRef(false);

  // What is persisted in local storage: the whole session, or under a protected session the person without tokens.
  const [storedUser, setStoredUser] = useLocalStorage(SESSION_STORAGE_KEY, null);
  const [accessToken, setAccessToken] = useState(() => (isProtected ? readVeripassAccessToken() : null));
  const [isRestoring, setIsRestoring] = useState(
    () => isProtected && Boolean(storedUser?.has_session || storedUser?.token) && !readVeripassAccessToken(),
  );

  const user = useMemo(() => {
    if (!isProtected || !storedUser) {
      return storedUser;
    }

    return { ...withoutSessionSecrets(storedUser), ...(accessToken ? { token: accessToken } : {}) };
  }, [isProtected, storedUser, accessToken]);

  const setUser = (next) => {
    if (!isProtected) {
      setStoredUser(next ? withoutRefreshSecrets(next) : null);
      return;
    }

    holdVeripassAccessToken(next?.token || null);
    setStoredUser(next ? withoutSessionSecrets(next) : null);
  };

  // A token left by a session opened before the host asked for protection does not stay in storage,
  // and neither does a refresh token an older version of the SDK persisted.
  useEffect(() => {
    if (isProtected && storedUser?.token) {
      setStoredUser(withoutSessionSecrets(storedUser));
      return;
    }

    if (!isProtected && storedUser?.refresh_token) {
      setStoredUser(withoutRefreshSecrets(storedUser));
    }
  }, []);

  useEffect(() => (isProtected ? onVeripassAccessToken(setAccessToken) : undefined), []);

  // Administrator context lives in memory only: never in the token and never in storage, so a reload returns to Global.
  const [adminContext, setAdminContextState] = useState(null);
  const isAdmin = Boolean(user?.memberships?.is_host_admin);

  const auditAdminContext = useCallback(
    ({ activity, organization }) => {
      const hostOrganizationId = user?.host_organization?.id || user?.memberships?.active?.organization_id;

      new EventLoggerService()
        .create(
          {
            title: activity,
            namespace: ADMIN_CONTEXT_AUDIT_NAMESPACE,
            activity,
            user_id: user?.identity,
            organization_id: hostOrganizationId,
            app_id: user?.payload?.app_id,
            message: `${activity}: ${organization.display_name || organization.slug || organization.organization_id}`,
            context: { administrator: user?.identity, host_organization_id: hostOrganizationId, organization },
          },
          { session: true },
        )
        .catch((error) => console.warn('[veripass-sdk] Could not audit the administrator context change.', error));
    },
    [user],
  );

  const setAdminContext = useCallback(
    (organization) => {
      if (!isAdmin || !organization?.organization_id) {
        return;
      }

      if (adminContext) {
        auditAdminContext({ activity: ADMIN_CONTEXT_ACTIVITIES.leave, organization: adminContext });
      }

      setAdminContextState(organization);
      auditAdminContext({ activity: ADMIN_CONTEXT_ACTIVITIES.enter, organization });
    },
    [isAdmin, adminContext, auditAdminContext],
  );

  const clearAdminContext = useCallback(() => {
    if (!adminContext) {
      return;
    }

    auditAdminContext({ activity: ADMIN_CONTEXT_ACTIVITIES.leave, organization: adminContext });
    setAdminContextState(null);
  }, [adminContext, auditAdminContext]);

  useEffect(() => {
    if (!isAdmin) {
      setAdminContextState(null);
    }
  }, [isAdmin]);

  useEffect(() => {
    const extractPublicPaths = (child, parentPath = '') => {
      if (React.isValidElement(child)) {
        const currentPath = `${parentPath}${child.props.path ? `/${child.props.path}` : ''}`.replace(/\/+/g, '/');
        const publicPath = withBasename(basename, currentPath);

        if (child.props.isPublic && !publicUrlsList.includes(publicPath)) {
          publicUrlsList.push(publicPath);
        }

        if (child.props.children) {
          React.Children.forEach(child.props.children, (grandchild) => extractPublicPaths(grandchild, currentPath));
        }
      }
    };

    React.Children.forEach(children, (child) => extractPublicPaths(child));

    setIsInitialized(true);
  }, [children]);

  /**
   * Logs in the user by saving their data to local storage and navigating to the admin page.
   *
   * @param {object} user - The user data to be stored.
   */
  const login = async ({ user, redirectUrl = '' }) => {
    // A session replaces the one-use ticket that stood in for it.
    if (user?.token) {
      clearVeripassTicket();
    }

    isSigningOut.current = false;
    setUser(user);
    setLockedPerson(null);

    if (redirectUrl) {
      window.location.replace(redirectUrl);
    }
  };

  /**
   * Logs out the current user: closes the session on the service, then clears this browser's copy.
   * The request is not awaited and its failure is ignored, so signing out never waits on the network
   * and still works offline; the service closes the session whenever the request arrives.
   */
  const closeSession = () => {
    if (user?.token) {
      new AuthStandardService().logout({}).catch(() => null);
    }

    clearVeripassTransport();
    setAdminContextState(null);
    clearVeripassConnection();
    setUser(null);

    if (isProtected) {
      clearVeripassSessionVault().catch(() => null);
    }

    window.dispatchEvent(new Event(LOGOUT_EVENT));
  };

  const signOut = () => {
    setLockedPerson(null);
    closeSession();
  };

  const logout = () => {
    isSigningOut.current = true;
    forgetReturnTo();
    signOut();
  };

  const rememberPage = () => {
    const { pathname, search, hash } = window.location;

    if (!isPublicPath(pathname, publicUrlsList) && pathname !== lockUrl) {
      rememberReturnTo(`${pathname}${search}${hash}`);
    }
  };

  /**
   * Locks the session: it is closed on the service like a sign-out, but the person is remembered (name and e-mail,
   * no token) and every page that is not public sends them to the lock screen until they prove it is them again, so
   * going back in the browser does not reopen the page they left. Without `lockPath` it signs out.
   */
  const lock = () => {
    const person = personOfSession(user) || lockedPerson;

    if (!lockUrl || !person) {
      logout();
      return;
    }

    rememberPage();
    closeSession();
    setLockedPerson(person);

    if (window.location.pathname !== lockUrl) {
      window.location.replace(lockUrl);
    }
  };

  /**
   * Locks the session on the page it is on. The lock screen calls it when it opens over a session that is still open
   * (the host took the person there with a link, or never gave `lockPath`), so leaving the screen by typing another
   * address does not open the product.
   */
  const lockHere = () => {
    const person = personOfSession(user);

    if (!user?.token || !person) {
      return;
    }

    forgetReturnTo();
    closeSession();
    setLockedPerson({ ...person, lockUrl: window.location.pathname });
  };

  /** Where a person goes once they unlock: the page they were on or asked for while it was locked, else the start. */
  const takeUnlockedUrl = () => consumeReturnTo() || withBasename(basename, '/');

  // A session that ends on its own is locked when the host has a lock screen, signed out otherwise.
  const endExpiredSession = () => (lockUrl ? lock() : signOut());

  // After a reload a protected session has no access token: one renewal brings it back before anything renders.
  useEffect(() => {
    if (!isRestoring) {
      return undefined;
    }

    let isCurrent = true;

    renewVeripassSession().then((renewal) => {
      if (!isCurrent) {
        return;
      }

      if (renewal.status === RENEWAL.refused || renewal.status === RENEWAL.none) {
        endExpiredSession();
      }

      setIsRestoring(false);
    });

    return () => {
      isCurrent = false;
    };
  }, []);

  // A protected session does not end with its access token: it is renewed a minute before, and when the tab returns.
  useEffect(() => {
    if (!isProtected || !accessToken) {
      return undefined;
    }

    let timer = null;

    const renew = async () => {
      const renewal = await renewVeripassSession();

      if (renewal.status === RENEWAL.refused || renewal.status === RENEWAL.none) {
        endExpiredSession();
        return;
      }

      if (renewal.status === RENEWAL.unreachable) {
        timer = setTimeout(renew, RENEW_RETRY_MILLISECONDS);
      }
    };

    const schedule = () => {
      clearTimeout(timer);

      const delay = delayUntilExpiry(accessToken);
      if (delay !== null) {
        timer = setTimeout(renew, Math.max(delay - RENEW_AHEAD_MILLISECONDS, 0));
      }
    };

    const renewWhenVisible = () => {
      if (document.visibilityState === 'visible') {
        schedule();
      }
    };

    schedule();
    document.addEventListener('visibilitychange', renewWhenVisible);

    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', renewWhenVisible);
    };
  }, [accessToken]);

  // An expired token ends the session, so the guard below sends the person to sign in instead of leaving every
  // request refused. It is checked on load, when the token expires, and when the tab returns (timers stall while a
  // computer sleeps).
  useEffect(() => {
    const token = isProtected ? null : user?.token;
    if (!token) {
      return undefined;
    }

    let timer = null;

    const check = () => {
      clearTimeout(timer);

      if (isTokenExpired(token)) {
        endExpiredSession();
        return;
      }

      const delay = delayUntilExpiry(token);
      if (delay !== null) {
        timer = setTimeout(check, delay);
      }
    };

    const checkWhenVisible = () => {
      if (document.visibilityState === 'visible') {
        check();
      }
    };

    check();
    document.addEventListener('visibilitychange', checkWhenVisible);

    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', checkWhenVisible);
    };
  }, [user?.token]);

  /**
   * Retrieves the session of the person: from local storage, and under a protected session with the
   * access token this tab holds in memory.
   *
   * @returns {object|null} The session data, or null if there is none.
   */
  const getToken = () => {
    const stored = JSON.parse(window.localStorage.getItem(SESSION_STORAGE_KEY));

    if (!isProtected || !stored) {
      return stored;
    }

    const token = readVeripassAccessToken();

    return { ...withoutSessionSecrets(stored), ...(token ? { token } : {}) };
  };

  /**
   * Returns the backend authorization decision for the persisted session, so the host app can
   * route the user three ways without re-deriving the logic:
   *   'allow' -> enter, 'needs_organization_join' -> onboarding manager, 'needs_app_registration' -> register,
   *   'deny' -> re-authenticate. Falls back to inferring from the token for legacy sessions.
   *
   * @returns {string} One of AUTH_DECISIONS values, or 'unknown'.
   */
  const getAuthDecision = () => {
    if (!user) return 'unknown';
    return user.authorization?.decision ?? (user.token ? 'allow' : 'unknown');
  };

  const getContextAsHeaders = () => {
    if (!user) return {};

    const profile = user.payload?.profile || {};

    return {
      'x-veripass-organization-identity': user.memberships?.active?.organization_id || user.payload?.organization_id || '',
      'x-veripass-app-id': user.payload?.app_id || '',
      'x-veripass-user-identity': user.identity,
      'x-veripass-user-display-name': profile.display_name || profile.primary_email_address || user.identity,
      'x-veripass-username': profile.username || '',
      ...(adminContext ? { [ADMIN_CONTEXT_HEADER]: adminContext.organization_id } : {}),
    };
  };

  // The guard: a page that is not public needs a session, and a locked session reaches only its lock screen. It runs
  // again when the browser goes back or forward, which changes the page without changing the session. The page asked for
  // is kept for the host to go back to after the sign-in (`consumeReturnTo`).
  useEffect(() => {
    if (!isInitialized || isRestoring || debug) {
      return undefined;
    }

    const loginUrl = resolveLoginUrl({ loginPath, basename });

    const guard = () => {
      const { pathname } = window.location;
      const target = guardTargetOf({
        pathname,
        isPublic: isPublicPath(pathname, publicUrlsList),
        lockUrl: lockUrlOf({ lockUrl, lockedPerson }),
        lockedPerson,
        user,
        loginUrl,
      });

      if (!target) {
        return;
      }

      if (!isSigningOut.current) {
        rememberPage();
      }

      window.location.replace(target);
    };

    guard();
    window.addEventListener('popstate', guard);

    return () => window.removeEventListener('popstate', guard);
  }, [user, lockedPerson, isInitialized, isRestoring]);

  /**
   * Memoized value containing the user data and authentication functions.
   *
   * @typedef {object} AuthContextValue
   * @property {object|null} user - The currently authenticated user or null if not authenticated.
   * @property {function(object): Promise<void>} login - Function to log in the user.
   * @property {function(): void} logout - Function to log out the user.
   * @property {function(): void} lock - Locks the session (see `lockPath`).
   * @property {function(): void} lockHere - Locks an open session on the page it is on (the lock screen calls it).
   * @property {function(): string} takeUnlockedUrl - Where to go after unlocking. It is spent by reading it.
   * @property {{ name: string, email: string }|null} lockedPerson - Who the locked session belongs to, if it is locked.
   * @property {function(): object|null} getToken - Function to get the current user's token.
   * @property {function(): object} getContextAsHeaders - Function to get the context as headers.
   *
   * @returns {AuthContextValue} The context value with user data and authentication functions.
   */
  const value = useMemo(
    () => ({
      user,
      login,
      logout,
      lock,
      lockHere,
      takeUnlockedUrl,
      lockedPerson,
      getToken,
      getAuthDecision,
      getContextAsHeaders,
      isAdmin,
      adminContext,
      setAdminContext,
      clearAdminContext,
    }),
    [user, lockedPerson, adminContext, setAdminContext, clearAdminContext],
  );

  // The children never see a person without their token: they would call the service and be refused.
  return <AuthContext.Provider value={value}>{isRestoring ? restoringFallback : children}</AuthContext.Provider>;
};

/**
 * Custom hook to access the authentication context.
 *
 * @returns {AuthContextValue} The authentication context value, including user data, login, logout, and getToken functions.
 */
export const useAuth = () => {
  return useContext(AuthContext);
};

/**
 * Administrator context of a host administrator: `Global` (no context) or fixed inside one organization.
 * Lives in memory only. `adminContext` is `{ organization_id, identity, slug, display_name }` or `null`.
 *
 * @returns {{ isAdmin: boolean, adminContext: object|null, setAdminContext: function(object): void, clearAdminContext: function(): void }}
 */
export const useAdminContext = () => {
  const { isAdmin = false, adminContext = null, setAdminContext, clearAdminContext } = useContext(AuthContext) || {};

  return { isAdmin, adminContext, setAdminContext, clearAdminContext };
};

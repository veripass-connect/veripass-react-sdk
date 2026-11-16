import React, { createContext, useContext, useMemo, useEffect, useState, useCallback, useRef } from 'react';
import { useLocalStorage } from './useLocalStorage.hook';
import EventLoggerService from '../services/logger/event-logger/event-logger.service';
import { clearVeripassConnection } from '../config/veripass-connection';
import { isPublicPath, resolveLoginUrl, resolvePublicPaths, withBasename } from './auth-paths';
import { delayUntilExpiry, isTokenExpired } from './session-expiry';

// Hosts listen to it to drop whatever must not outlive the session (App Engine's offline cache, for one).
const LOGOUT_EVENT = 'veripass::logout';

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
 * @returns {JSX.Element} The provider component for AuthContext.
 */
export const AuthProvider = ({ children, debug, publicPaths, loginPath, basename = '' }) => {
  const publicUrlsList = useRef(resolvePublicPaths({ publicPaths, basename })).current;
  const [isInitialized, setIsInitialized] = useState(false);

  // State to manage user data, persisted in local storage
  const [user, setUser] = useLocalStorage('veripass::auth::user-data', null);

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
    setUser(user);

    if (redirectUrl) {
      window.location.replace(redirectUrl);
    }
  };

  /**
   * Logs out the current user by clearing their data from local storage.
   */
  const logout = () => {
    setAdminContextState(null);
    clearVeripassConnection();
    setUser(null);
    window.dispatchEvent(new Event(LOGOUT_EVENT));
  };

  // An expired token ends the session, so the guard below sends the person to sign in instead of leaving every
  // request refused. It is checked on load, when the token expires, and when the tab returns (timers stall while a
  // computer sleeps).
  useEffect(() => {
    const token = user?.token;
    if (!token) {
      return undefined;
    }

    let timer = null;

    const check = () => {
      clearTimeout(timer);

      if (isTokenExpired(token)) {
        logout();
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
   * Retrieves the stored user data (token) from local storage.
   *
   * @returns {object|null} The user data stored in local storage, or null if not found.
   */
  const getToken = () => {
    const value = window.localStorage.getItem('veripass::auth::user-data');
    return JSON.parse(value);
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

  // Effect to redirect if user is null
  useEffect(() => {
    if (isInitialized) {
      const currentPath = window.location.pathname;
      const isWhitelisted = isPublicPath(currentPath, publicUrlsList);

      if (user === null && !isWhitelisted) {
        if (!debug) {
          window.location.replace(resolveLoginUrl({ loginPath, basename }));
        }
      }
    }
  }, [user, isInitialized]);

  /**
   * Memoized value containing the user data and authentication functions.
   *
   * @typedef {object} AuthContextValue
   * @property {object|null} user - The currently authenticated user or null if not authenticated.
   * @property {function(object): Promise<void>} login - Function to log in the user.
   * @property {function(): void} logout - Function to log out the user.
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
      getToken,
      getAuthDecision,
      getContextAsHeaders,
      isAdmin,
      adminContext,
      setAdminContext,
      clearAdminContext,
    }),
    [user, adminContext, setAdminContext, clearAdminContext],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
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

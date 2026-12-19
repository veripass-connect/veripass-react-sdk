const REFRESH_SECRETS = ['refresh_token', 'refresh_expires_in'];
const SECRETS = ['token', 'access_token', ...REFRESH_SECRETS];

const withoutKeys = (session, keys) => Object.fromEntries(Object.entries(session).filter(([key]) => !keys.includes(key)));

/**
 * A session as a protected host persists it: the person, their memberships and the decision, never
 * a token. `has_session` says a session was open, so a reload knows it has one to restore.
 */
export function withoutSessionSecrets(session) {
  if (!session || typeof session !== 'object') {
    return session;
  }

  return { ...withoutKeys(session, SECRETS), has_session: Boolean(session.has_session || session.token) };
}

/**
 * A session as a host without protection persists it: everything but the refresh token, which
 * lives only in `sessionStorage` (token contract 2).
 */
export function withoutRefreshSecrets(session) {
  if (!session || typeof session !== 'object') {
    return session;
  }

  return withoutKeys(session, REFRESH_SECRETS);
}

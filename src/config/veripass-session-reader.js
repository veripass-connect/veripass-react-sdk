/**
 * The session as a page outside `AuthProvider` sees it: a public page that only needs to know who is
 * signed in on this browser, and to sign them out (KI-80). It reads what the provider keeps and never
 * the token: under a protected session the stored copy holds the person and no token at all.
 */
import { clearVeripassConnection } from './veripass-connection';
import { clearVeripassTransport } from './veripass-transport-store';
import { clearVeripassSessionVault, isSessionProtected } from './veripass-session-vault';
import { withoutSessionSecrets } from '../hooks/session-persistence';
import { forgetReturnTo } from '../hooks/return-to';
import AuthStandardService from '../services/security/auth-standard/auth-standard.service';

const SESSION_STORAGE_KEY = 'veripass::auth::user-data';
const LOGOUT_EVENT = 'veripass::logout';

const readStored = () => {
  try {
    return JSON.parse(window.localStorage.getItem(SESSION_STORAGE_KEY) || 'null');
  } catch (failure) {
    return null;
  }
};

/** The signed-in person (identity, profile, memberships), without any token; null when nobody is. */
export function readVeripassSessionPerson() {
  const stored = readStored();

  return stored && typeof stored === 'object' ? withoutSessionSecrets(stored) : null;
}

/** True when a session was opened on this browser and not closed. */
export function hasVeripassSession() {
  return Boolean(readVeripassSessionPerson()?.has_session);
}

/** Closes the session on the service and forgets it on this browser, as `useAuth().logout()` does. */
export async function signOutVeripass() {
  const stored = readStored();

  if (stored?.token || stored?.has_session) {
    await new AuthStandardService().logout({}).catch(() => null);
  }

  clearVeripassTransport();
  clearVeripassConnection();
  forgetReturnTo();

  try {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch (failure) {
    // Storage can be blocked: nothing of the session is left to read in it either.
  }

  if (isSessionProtected()) {
    await clearVeripassSessionVault().catch(() => null);
  }

  window.dispatchEvent(new Event(LOGOUT_EVENT));
}

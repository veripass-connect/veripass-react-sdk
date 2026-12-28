import { sameSitePathOf } from './return-to.js';

/** The person a session belongs to, as the lock screen shows them, or null when there is no e-mail to ask with. */
export const personOfSession = (user) => {
  const profile = user?.payload?.profile || user?.profile || {};
  const email = profile.primary_email_address || '';

  return email ? { name: profile.display_name || '', email } : null;
};

/**
 * The lock screen that keeps a session locked: the one the host named, else the page the session was locked on (the
 * host mounted the lock screen without naming its path), or '' when nothing is locked and nothing can lock.
 */
export const lockUrlOf = ({ lockUrl = '', lockedPerson = null } = {}) => lockUrl || sameSitePathOf(lockedPerson?.lockUrl);

/**
 * Where the guard sends the person, or null to let the page open: a public page and the lock screen always open, a
 * locked session reaches only its lock screen, and a page that is not public needs a session.
 */
export const guardTargetOf = ({ pathname, isPublic, lockUrl = '', lockedPerson = null, user = null, loginUrl }) => {
  if (isPublic || (lockUrl && pathname === lockUrl)) {
    return null;
  }

  if (lockUrl && lockedPerson && !user?.token) {
    return lockUrl;
  }

  return user === null || user === undefined ? loginUrl : null;
};

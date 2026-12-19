import { parseRecents, recentIdsOf, withRecent } from './switcher-flow.js';

/**
 * The organizations a person changed to last, kept in this browser so the switcher can offer them
 * first. One small entry: the ids of the person and of their last three organizations. Never a
 * token, a name or an address.
 */
export const RECENTS_STORAGE_KEY = 'veripass::organization-switcher::recents';

// A browser that refuses storage (private mode, a full quota) only loses the "Recent" section.
const storageOf = () => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

const readRecents = () => {
  try {
    return parseRecents(storageOf()?.getItem(RECENTS_STORAGE_KEY));
  } catch {
    return parseRecents(null);
  }
};

export function readRecentOrganizationIds(personId) {
  return recentIdsOf(readRecents(), personId);
}

/** Remembers that the person changed to the organization, and answers their recent ones. */
export function rememberRecentOrganization(personId, organizationId) {
  const recents = withRecent(readRecents(), personId, organizationId);

  try {
    storageOf()?.setItem(RECENTS_STORAGE_KEY, JSON.stringify(recents));
  } catch {
    // Not kept: the answer still serves this visit.
  }

  return recentIdsOf(recents, personId);
}

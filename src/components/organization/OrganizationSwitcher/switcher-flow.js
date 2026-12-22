/**
 * Rules of the organization switcher, with no React: which organizations are listed and in which
 * order, what a search keeps, what is remembered as recent, which key moves where and where the
 * popover opens.
 */

export const SWITCHER_WIDTH = 320;
export const LIST_MAX_HEIGHT = 360;
// The tallest the popover gets: the search, a full list and the footer.
export const POPOVER_FITS = 524;
export const RECENT_LIMIT = 3;
export const REMEMBERED_PEOPLE = 5;
export const RECENTS_VERSION = 1;
// "All" carries its count from this many organizations on: the list no longer fits without scrolling.
export const COUNT_FROM = 9;
export const MAX_PENDING = 99;

export const SECTIONS = Object.freeze({ current: 'current', recent: 'recent', all: 'all', results: 'results' });
export const SIDES = Object.freeze({ below: 'below', above: 'above', beside: 'beside' });
// Where the keyboard is when it is not on an option of the list.
export const SEARCH_INDEX = -1;

const CLOSED_STATUSES = Object.freeze(['deleted', 'inactive', 'archived']);
const PLAIN_ROLES = Object.freeze(['member', 'miembro', 'user', 'usuario', '成员', '用户']);

const plain = (text) =>
  String(text || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();

const statusOf = (entity) => plain(typeof entity?.status === 'string' ? entity.status : entity?.status?.name);
const isClosed = (entity) => CLOSED_STATUSES.includes(statusOf(entity));
const profileOf = (link) => link?.context?.organization?.profile || link?.context?.profile || link?.organization?.profile || null;
const logoOf = (profile) => profile?.logo_url || profile?.profile_ui_settings?.profile_picture_url || '';

/**
 * Whether a link of the person to an organization is one they can still work in. A deleted, switched
 * off or archived link or organization is not; a link that waits for something (pending, under
 * review) still is, as the service admits it.
 */
export function isWorkable(link) {
  if (!link?.organization_id) {
    return false;
  }

  return !isClosed(link) && !isClosed(link.context?.organization) && !isClosed(link.organization);
}

const withoutRepeats = (links) => {
  const seen = new Set();

  return links.filter((link) => {
    if (seen.has(link.organization_id)) {
      return false;
    }

    seen.add(link.organization_id);

    return true;
  });
};

/**
 * The organizations of the session a person can change to. The one the session is in is always
 * kept: the person is working in it, whatever its link says.
 */
export function organizationsOf(user, { defaultName = '', defaultRole = '' } = {}) {
  const hostOrganization = user?.host_organization;
  const activeId = user?.memberships?.active?.organization_id;
  const sessionRoles = user?.payload?.roles || [];
  const links = (user?.memberships?.items || []).filter(
    (link) => isWorkable(link) || (link?.organization_id && link.organization_id === activeId),
  );

  return withoutRepeats(links).map((link) => {
    const profile = profileOf(link);
    const isHost = link.organization_id === hostOrganization?.id;
    const sessionRole = sessionRoles.find((role) => role.organization_id === link.organization_id);

    return {
      id: link.organization_id,
      name: profile?.display_name || (isHost && hostOrganization?.profile?.display_name) || defaultName,
      roleName: link.context?.role?.name || link.context?.role_name || sessionRole?.context?.role?.name || defaultRole,
      logoSrc: logoOf(profile) || (isHost ? logoOf(hostOrganization?.profile) : ''),
    };
  });
}

/**
 * The organizations a host administrator can fix as context, read from the service. `null` when the
 * answer cannot be read. A link whose organization no longer exists comes with `organization: null`.
 */
export function adminOrganizationsOf(answer, { hostOrganizationId = null, defaultName = '' } = {}) {
  if (!answer?.success) {
    return null;
  }

  const links = (answer.result?.items || []).filter(
    (link) => isWorkable(link) && link.organization !== null && link.organization_id !== hostOrganizationId,
  );

  return withoutRepeats(links).map((link) => ({
    organization_id: link.organization_id,
    identity: link.organization?.identity,
    slug: link.organization?.slug,
    display_name: link.organization?.display_name || link.organization?.slug || defaultName,
  }));
}

/** The organization the person is in, as the trigger and the first row show it. */
export function activeOrganizationOf({ user, organizations = [], isAdmin = false, adminContext = null, copy = {} }) {
  const hostOrganization = user?.host_organization;
  const activeId = user?.memberships?.active?.organization_id;

  if (isAdmin && adminContext) {
    return {
      id: adminContext.organization_id,
      name: adminContext.display_name || adminContext.slug || copy.defaultOrganization,
      roleName: copy.fixedContextLabel,
      logoSrc: '',
    };
  }

  if (isAdmin) {
    return {
      id: hostOrganization?.id || activeId,
      name: hostOrganization?.profile?.display_name || copy.defaultOrganization,
      roleName: copy.globalAdministratorRole,
      logoSrc: logoOf(hostOrganization?.profile),
    };
  }

  const membership = organizations.find((organization) => organization.id === activeId);

  if (membership) {
    return membership;
  }

  const activeRole = (user?.payload?.roles || []).find((role) => role.organization_id === activeId);

  if (activeRole) {
    return {
      id: activeId,
      name: profileOf(activeRole)?.display_name || copy.defaultOrganization,
      roleName: activeRole.context?.role?.name || activeRole.context?.role_name || copy.defaultRole,
      logoSrc: logoOf(profileOf(activeRole)),
    };
  }

  return {
    id: activeId,
    name: user?.payload?.profile?.display_name || user?.identity || copy.myAccount,
    roleName: copy.defaultRole,
    logoSrc: '',
  };
}

/** The role as a row shows it: nothing when it only says the person is a member. */
export function roleLabelOf(roleName, plainRoles = []) {
  const role = plain(roleName);

  return !role || [...PLAIN_ROLES, ...plainRoles.map(plain)].includes(role) ? '' : String(roleName).trim();
}

/** Whether an organization matches what the person typed, without minding case or accents. */
export function matchesSearch(organization, search = '') {
  const wanted = plain(search);

  return !wanted || plain(organization?.name).includes(wanted) || plain(organization?.slug).includes(wanted);
}

const comparerOf = (locale) => {
  try {
    return new Intl.Collator(locale, { sensitivity: 'base', numeric: true });
  } catch {
    return new Intl.Collator('en', { sensitivity: 'base', numeric: true });
  }
};

/**
 * The list as it is drawn: the active organization first, then the recent ones in the order the
 * person used them, then the rest by name. A search gives one list in that same order, with no titles.
 */
export function sectionsOf({ organizations = [], activeId = null, recentIds = [], search = '', locale = 'en' }) {
  const byId = new Map(organizations.map((organization) => [organization.id, organization]));
  const comparer = comparerOf(locale);
  const current = byId.has(activeId) ? [byId.get(activeId)] : [];
  const recent = [...new Set(recentIds)]
    .filter((id) => id !== activeId && byId.has(id))
    .slice(0, RECENT_LIMIT)
    .map((id) => byId.get(id));
  const taken = new Set([...current, ...recent].map((organization) => organization.id));
  const rest = organizations
    .filter((organization) => !taken.has(organization.id))
    .sort((first, second) => comparer.compare(first.name, second.name));
  const total = byId.size;

  if (plain(search)) {
    const items = [...current, ...recent, ...rest].filter((organization) => matchesSearch(organization, search));

    return { isSearching: true, total, sections: items.length ? [{ kind: SECTIONS.results, items, count: null }] : [] };
  }

  return {
    isSearching: false,
    total,
    sections: [
      { kind: SECTIONS.current, items: current, count: null },
      { kind: SECTIONS.recent, items: recent, count: null },
      { kind: SECTIONS.all, items: rest, count: total >= COUNT_FROM ? total : null },
    ].filter((section) => section.items.length),
  };
}

/** A filled text reads as it was written: a name that ends in a full stop does not double the one after it. */
export const sentenceOf = (text) => String(text || '').replace(/(?<!\.)\.\.(?=\s|$)/g, '.');

/** The colour of the letters of an organization without a logo: always the same for the same id. */
export function avatarColorOf(id, hues = []) {
  if (!hues.length) {
    return '';
  }

  const sum = [...String(id ?? '')].reduce((total, character) => (total * 31 + character.codePointAt(0)) % 2147483647, 7);

  return hues[sum % hues.length];
}

export const pendingOf = (badges, id) => Math.max(Math.floor(Number(badges?.[id]) || 0), 0);
export const pendingLabelOf = (count) => (count > MAX_PENDING ? `${MAX_PENDING}+` : String(count));

const isId = (value) => typeof value === 'string' && value.length > 0;
const emptyRecents = () => ({ version: RECENTS_VERSION, people: {} });

/** What the browser remembers, read from its text. Anything of another version or shape is dropped. */
export function parseRecents(text) {
  let stored = null;

  try {
    stored = JSON.parse(text);
  } catch {
    return emptyRecents();
  }

  if (stored?.version !== RECENTS_VERSION || !stored.people || typeof stored.people !== 'object') {
    return emptyRecents();
  }

  const people = Object.entries(stored.people)
    .filter(([personId, ids]) => isId(personId) && Array.isArray(ids))
    .map(([personId, ids]) => [personId, [...new Set(ids.filter(isId))].slice(0, RECENT_LIMIT)]);

  return { version: RECENTS_VERSION, people: Object.fromEntries(people) };
}

export const recentIdsOf = (recents, personId) => recents?.people?.[personId] || [];

/**
 * What is remembered once a person changed to an organization: their last three, the newest first.
 * Only ids. The people remembered in one browser are few; the one who changed longest ago leaves.
 */
export function withRecent(recents, personId, organizationId) {
  if (!isId(personId) || !isId(organizationId)) {
    return recents;
  }

  const ids = [organizationId, ...recentIdsOf(recents, personId).filter((id) => id !== organizationId)].slice(0, RECENT_LIMIT);
  const others = Object.entries(recents?.people || {}).filter(([otherId]) => otherId !== personId);

  return {
    version: RECENTS_VERSION,
    people: Object.fromEntries([...others, [personId, ids]].slice(-REMEMBERED_PEOPLE)),
  };
}

/**
 * Where a key takes the keyboard, by the index of the option that has the focus (`SEARCH_INDEX`
 * when it is on the search). `null` when the key moves nothing.
 */
export function nextOptionOf({ key, index = SEARCH_INDEX, count = 0 }) {
  if (!count) {
    return null;
  }

  if (key === 'ArrowDown') {
    return Math.min(index + 1, count - 1);
  }

  if (index === SEARCH_INDEX) {
    return null;
  }

  if (key === 'ArrowUp') {
    return index - 1;
  }

  if (key === 'Home') {
    return 0;
  }

  if (key === 'End') {
    return count - 1;
  }

  return null;
}

/**
 * Where the popover opens, in the coordinates of the window. Under the trigger when it fits there or
 * there is more room than above; above otherwise. A condensed trigger opens it to the side, towards
 * where there is room, hanging from the top of the trigger or standing on its bottom.
 */
export function placementOf({
  trigger,
  viewport,
  isCondensed = false,
  width = SWITCHER_WIDTH,
  fits = POPOVER_FITS,
  gap = 8,
  margin = 8,
}) {
  const paperWidth = Math.max(Math.min(width, viewport.width - margin * 2), 0);
  const within = (left) => Math.max(Math.min(left, viewport.width - paperWidth - margin), margin);

  if (isCondensed) {
    const roomRight = viewport.width - trigger.right - gap - margin;
    const roomLeft = trigger.left - gap - margin;
    const left = roomRight >= paperWidth || roomRight >= roomLeft ? trigger.right + gap : trigger.left - gap - paperWidth;
    const roomDown = viewport.height - trigger.top - margin;
    const roomUp = trigger.bottom - margin;
    const hangs = roomDown >= fits || roomDown >= roomUp;

    return {
      side: SIDES.beside,
      width: paperWidth,
      maxHeight: Math.max(hangs ? roomDown : roomUp, 0),
      position: hangs
        ? { left: within(left), top: trigger.top }
        : { left: within(left), bottom: viewport.height - trigger.bottom },
    };
  }

  const roomBelow = viewport.height - trigger.bottom - gap - margin;
  const roomAbove = trigger.top - gap - margin;
  const opensBelow = roomBelow >= fits || roomBelow >= roomAbove;

  return {
    side: opensBelow ? SIDES.below : SIDES.above,
    width: paperWidth,
    maxHeight: Math.max(opensBelow ? roomBelow : roomAbove, 0),
    position: opensBelow
      ? { left: within(trigger.left), top: trigger.bottom + gap }
      : { left: within(trigger.left), bottom: viewport.height - trigger.top + gap },
  };
}

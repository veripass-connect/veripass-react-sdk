/**
 * Pure rules of the roles and permissions of an organization (decision 0041 of the service): the
 * roles of Veripass, which come with it and administer the organization, and the roles and
 * permissions of each application, which the organization creates and only that application
 * receives. No React and no network here.
 */

/** The roles of Veripass, in the order they are shown. The first ones are shown at once. */
export const VERIPASS_ROLE_ORDER = Object.freeze([
  'organization_owner',
  'organization_admin',
  'organization_security_admin',
  'organization_auditor',
  'organization_staff',
  'member',
]);
export const VERIPASS_ROLES_SHOWN = 4;
export const ADMINISTRATOR_ROLE_SLUG = 'organization_admin';

/** The permissions that decide what the signed-in person may do on this screen. */
export const ROLE_PERMISSIONS = Object.freeze({ read: 'roles.read', manage: 'roles.manage' });

/** How the service names a permission of an application: resource and action, in lower case. */
export const PERMISSION_NAME = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/;

/** The problems the service names in `result.problem`, and the ones this screen finds first. */
export const ROLE_PROBLEMS = Object.freeze({
  builtIn: 'built_in',
  veripassCatalog: 'veripass_catalog',
  reserved: 'reserved_name',
  invalid: 'invalid_name',
  fixed: 'fixed_field',
  missing: 'not_found',
  otherApplication: 'other_application',
  applicationRequired: 'application_required',
  veripassRole: 'veripass_role',
  repeated: 'repeated',
  required: 'required',
  failed: 'failed',
});

export const REVIEW_MODES = Object.freeze({ report: 'report', enforce: 'enforce' });

const DELETED = 'deleted';
const statusNameOf = (record) => (typeof record?.status === 'string' ? record.status : record?.status?.name || '');
export const isLive = (record) => Boolean(record) && statusNameOf(record) !== DELETED;
const textOf = (value) => (typeof value === 'string' ? value.trim() : '');
const byName = (locale) => (left, right) => left.name.localeCompare(right.name, locale, { sensitivity: 'base' });

/** The catalog of the permissions of Veripass, as the service answers it (`claim` selector `catalogs`). */
export function readCatalog(answer) {
  const result = answer?.success ? answer.result : null;
  const listed = Array.isArray(result?.permissions) ? result.permissions : Object.values(result?.permissions || {});
  const permissions = listed
    .filter((entry) => textOf(entry?.name))
    .map((entry) => ({ name: entry.name, title: textOf(entry.title) || entry.name, description: textOf(entry.description) }));

  return {
    isReady: Boolean(result),
    permissions,
    rolePermissions: result?.role_permissions && typeof result.role_permissions === 'object' ? result.role_permissions : {},
    names: new Set(permissions.map((entry) => entry.name)),
  };
}

/** How many people hold each role: one per person, whatever number of assignments they have. */
export function peopleByRoleOf(assignments = []) {
  const people = new Map();

  assignments.filter(isLive).forEach((assignment) => {
    const holders = people.get(assignment.role_id) || new Set();

    holders.add(assignment.user_id);
    people.set(assignment.role_id, holders);
  });

  return people;
}

const permissionOf = (claim) => ({
  id: claim.id,
  slug: claim.slug || '',
  name: textOf(claim.name) || claim.slug || '',
  description: textOf(claim.description),
});

/**
 * The two layers of an organization: the roles of Veripass, in their order, and the applications
 * with their own permissions and roles. A role is of Veripass when the service says it is built in.
 */
export function roleLayersOf({
  roles = [],
  assignments = [],
  applications = [],
  claims = [],
  capabilities = [],
  locale = 'en',
} = {}) {
  const people = peopleByRoleOf(assignments);
  const holdersOf = (roleId) => [...(people.get(roleId) || [])];
  const liveClaims = claims.filter(isLive);
  const claimsById = new Map(liveClaims.map((claim) => [claim.id, claim]));
  const claimIdsOfRole = new Map();

  capabilities.filter(isLive).forEach((capability) => {
    const ids = claimIdsOfRole.get(capability.role_id) || [];

    ids.push(capability.claim_id);
    claimIdsOfRole.set(capability.role_id, ids);
  });

  const liveRoles = roles.filter(isLive);
  const veripass = liveRoles
    .filter((role) => role.built_in === true)
    .map((role) => ({
      id: role.id,
      slug: role.slug,
      name: textOf(role.name),
      appId: role.app_id || '',
      people: holdersOf(role.id),
    }))
    .sort((left, right) => rankOf(left.slug) - rankOf(right.slug));
  const names = new Map(
    applications.filter(isLive).map((application) => [application.id, textOf(application.name) || application.slug || '']),
  );
  const groups = new Map();
  const groupOf = (appId) => {
    const group = groups.get(appId) || { id: appId, name: names.get(appId) || '', permissions: [], roles: [] };

    groups.set(appId, group);

    return group;
  };

  // Every application of the organization has its place, so its first role or permission can be created.
  names.forEach((_name, appId) => groupOf(appId));
  liveClaims.filter((claim) => claim.app_id).forEach((claim) => groupOf(claim.app_id).permissions.push(permissionOf(claim)));
  liveRoles
    .filter((role) => role.built_in !== true && role.app_id)
    .forEach((role) => {
      const permissions = (claimIdsOfRole.get(role.id) || [])
        .map((claimId) => claimsById.get(claimId))
        .filter((claim) => claim && claim.app_id === role.app_id)
        .map(permissionOf);

      groupOf(role.app_id).roles.push({
        id: role.id,
        slug: role.slug,
        name: textOf(role.name) || role.slug,
        appId: role.app_id,
        permissions,
        people: holdersOf(role.id),
      });
    });

  const sorter = byName(locale);
  // The application of the portal is Veripass itself: its roles are the first layer, never an application.
  const veripassAppIds = new Set(veripass.map((role) => role.appId).filter(Boolean));
  const applicationsShown = [...groups.values()]
    .filter((group) => !veripassAppIds.has(group.id))
    .map((group) => ({ ...group, roles: [...group.roles].sort(sorter), permissions: [...group.permissions].sort(sorter) }))
    .sort((left, right) => (left.name || left.id).localeCompare(right.name || right.id, locale, { sensitivity: 'base' }));

  return { veripass, applications: applicationsShown, veripassApplicationIds: [...veripassAppIds] };
}

/** The place of one application that has no role nor permission yet, or that the organization does not list. */
export function emptyApplicationOf({ id, name = '' }) {
  return { id, name, permissions: [], roles: [] };
}

/** A bold title that runs into its sentence, closed with the full stop of its language. */
export const titleStopOf = (text) => {
  const value = String(text || '');

  return /[\u3000-\u9fff\uff00-\uffef]$/.test(value) ? `${value}。` : `${value}.`;
};

/** Writes the first letter in capitals, for a sentence that starts with a name. */
export function sentenceOf(text) {
  const value = String(text || '');

  return value ? value.charAt(0).toLocaleUpperCase() + value.slice(1) : value;
}

function rankOf(slug) {
  const rank = VERIPASS_ROLE_ORDER.indexOf(slug);

  return rank === -1 ? VERIPASS_ROLE_ORDER.length : rank;
}

/** The permissions of a role of Veripass, grouped by what they act on, with the titles of the catalog. */
export function permissionGroupsOf({ slug, catalog }) {
  const names = catalog?.rolePermissions?.[slug] || [];
  const titles = new Map((catalog?.permissions || []).map((entry) => [entry.name, entry.title]));
  const groups = new Map();

  names.forEach((name) => {
    const resource = name.split('.')[0];
    const group = groups.get(resource) || { resource, titles: [] };

    group.titles.push(titles.get(name) || name);
    groups.set(resource, group);
  });

  return [...groups.values()];
}

/**
 * What a new permission of an application cannot be called, before asking the service: a name the
 * service would refuse (`invalid_name`), one of Veripass (`reserved_name`) or one the application has.
 */
export function permissionDraftProblemsOf({ draft, catalog, existing = [] }) {
  const problems = {};
  const slug = textOf(draft?.slug);

  if (!textOf(draft?.name)) {
    problems.name = ROLE_PROBLEMS.required;
  }

  if (!slug) {
    problems.slug = ROLE_PROBLEMS.required;
    return problems;
  }

  if (!PERMISSION_NAME.test(slug)) {
    problems.slug = ROLE_PROBLEMS.invalid;
    return problems;
  }

  if (catalog?.names?.has(slug)) {
    problems.slug = ROLE_PROBLEMS.reserved;
    return problems;
  }

  if (existing.some((permission) => permission.slug === slug)) {
    problems.slug = ROLE_PROBLEMS.repeated;
  }

  return problems;
}

/** A name that suggests the form of an identifier, from what the person typed as its name. */
export function slugSuggestionOf(name = '') {
  const words = String(name)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);

  if (words.length < 2) {
    return '';
  }

  const [action, ...rest] = words;

  return `${rest.join('_')}.${action}`;
}

/** The problem the service named in an answer that refused a change, or `failed`. */
export function problemOfAnswer(answer) {
  const named = textOf(answer?.result?.problem);

  if (named && Object.values(ROLE_PROBLEMS).includes(named)) {
    return named;
  }

  return ROLE_PROBLEMS.failed;
}

/** The payload that creates a permission of an application. The identifier never changes after. */
export function permissionPayloadOf({ draft, applicationId, organizationId }) {
  const description = textOf(draft.description);

  return {
    name: textOf(draft.name),
    slug: textOf(draft.slug),
    ...(description ? { description } : {}),
    app_id: applicationId,
    organization_id: organizationId,
  };
}

/** The capabilities to add and to remove so a role holds exactly the permissions chosen. */
export function capabilityChangesOf({ roleId, chosenIds = [], capabilities = [] }) {
  const current = capabilities.filter((capability) => isLive(capability) && capability.role_id === roleId);
  const currentIds = new Set(current.map((capability) => capability.claim_id));
  const chosen = new Set(chosenIds);

  return {
    add: [...chosen].filter((claimId) => !currentIds.has(claimId)),
    remove: current.filter((capability) => !chosen.has(capability.claim_id)).map((capability) => capability.id),
  };
}

/** Who administers the organization only through the role of a product, as the service answers it. */
export function readReview(answer) {
  if (!answer?.success) {
    return { isReady: false, mode: REVIEW_MODES.report, people: [] };
  }

  const items = Array.isArray(answer.result?.items) ? answer.result.items : [];

  return {
    isReady: true,
    mode: answer.result?.mode === REVIEW_MODES.enforce ? REVIEW_MODES.enforce : REVIEW_MODES.report,
    people: items
      .filter((item) => textOf(item?.user_id))
      .map((item) => ({
        userId: item.user_id,
        roles: (Array.isArray(item.roles) ? item.roles : []).map((role) => ({
          assignmentId: role.assignment_id || '',
          roleId: role.role_id || '',
          roleName: textOf(role.role_name) || role.role_slug || '',
          appId: role.app_id || '',
        })),
      })),
  };
}

/** The role of Veripass a person is given to keep administering: the administrator of the portal. */
export const administratorRoleOf = (layers) => layers?.veripass?.find((role) => role.slug === ADMINISTRATOR_ROLE_SLUG) || null;

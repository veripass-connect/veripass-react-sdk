/**
 * What the team screens decide, without React: how teams, their memberships and the people of an
 * organization are put together, who leads, who can still be added and what a new team needs.
 */
import { intlLocaleOf } from '../../../i18n/locale.js';
import { foldText, matchesText } from '../../user/user-management/shared/people-flow.js';
import { SCOPE_KINDS, roleNameOf, roleScopeOf } from '../../user/user-management/manager/user-access-map.js';

export const TEAM_ROLES = Object.freeze({ lead: 'lead', member: 'member' });
export const TEAM_STATUSES = Object.freeze({
  active: 'active',
  inactive: 'inactive',
  archived: 'archived',
  pending: 'pending',
  review: 'review',
  deleted: 'deleted',
});
/** The statuses a person can give a team from its data tab. */
export const EDITABLE_STATUSES = Object.freeze([TEAM_STATUSES.active, TEAM_STATUSES.inactive, TEAM_STATUSES.archived]);
export const TEAM_TABS = Object.freeze({ members: 'members', access: 'access', data: 'data' });
export const TEAM_EVENTS = Object.freeze({
  created: 'veripass-team::created',
  updated: 'veripass-team::updated',
  deleted: 'veripass-team::deleted',
  memberAdded: 'veripass-team::member-added',
  memberRemoved: 'veripass-team::member-removed',
  memberRoleChanged: 'veripass-team::member-role-changed',
  roleGiven: 'veripass-team::role-given',
  roleRemoved: 'veripass-team::role-removed',
});
export const TEAM_ERRORS = Object.freeze({
  nameRequired: 'nameRequired',
  slugRequired: 'slugRequired',
  slugInvalid: 'slugInvalid',
  slugTaken: 'slugTaken',
});

export const MEMBERS_SHOWN = 5;
export const MY_TEAM_SHOWN = 4;

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const statusNameOf = (record) => (typeof record?.status === 'string' ? record.status : record?.status?.name || '');
const isLive = (record) => statusNameOf(record) !== TEAM_STATUSES.deleted;

/** The identifier a name suggests: lower case, no accents, words joined by hyphens. */
export const slugOf = (name) =>
  foldText(name)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/** A person of the organization as the directory of the service tells them. */
export function readPerson(entry) {
  const names = [entry?.first_name, entry?.last_name].filter(Boolean).join(' ');

  return {
    id: entry?.veripass_identity || entry?.id || '',
    name: entry?.display_name || names || entry?.username || entry?.email || '',
    email: entry?.email || '',
    avatarUrl: entry?.avatar_url || '',
  };
}

export const readPeople = (entries = []) => entries.map(readPerson).filter((person) => person.id);

/** The members of a team: its leaders first, then by name. A person the directory does not list keeps their place without a name. */
export function membersOf({ teamId, memberships = [], people = [], locale = 'en' }) {
  const byId = new Map(people.map((person) => [person.id, person]));

  return memberships
    .filter((membership) => membership?.team_id === teamId && isLive(membership))
    .map((membership) => ({
      membershipId: membership.id,
      role: membership.role === TEAM_ROLES.lead ? TEAM_ROLES.lead : TEAM_ROLES.member,
      person: byId.get(membership.user_id) || { id: membership.user_id, name: '', email: '', avatarUrl: '' },
    }))
    .sort(
      (left, right) =>
        Number(right.role === TEAM_ROLES.lead) - Number(left.role === TEAM_ROLES.lead) ||
        left.person.name.localeCompare(right.person.name, intlLocaleOf(locale), { sensitivity: 'base' }),
    );
}

/**
 * The roles each team gives to its members, by team and by name. `detail` is the lookup of the
 * organization (`organizationDetailOf`): without it a role keeps its place, named after its slug.
 */
export function teamRolesOf({ assignments = [], detail = null, locale = 'en' } = {}) {
  const byTeam = new Map();

  assignments.filter(isLive).forEach((assignment) => {
    const role = {
      id: assignment.id,
      roleId: assignment.role_id,
      roleSlug: assignment.role_slug || detail?.rolesById.get(assignment.role_id)?.slug || '',
      appId: assignment.app_id || '',
    };

    byTeam.set(assignment.team_id, [
      ...(byTeam.get(assignment.team_id) || []),
      { ...role, name: roleNameOf(role, detail), scope: roleScopeOf(role, detail) },
    ]);
  });

  byTeam.forEach((roles) =>
    roles.sort((left, right) => left.name.localeCompare(right.name, intlLocaleOf(locale), { sensitivity: 'base' })),
  );

  return byTeam;
}

/** The roles of the organization a team can be given: the ones it already gives are listed, marked and cannot be chosen. */
export function roleOptionsOf({ detail = null, given = [] } = {}) {
  const givenIds = new Set(given.map((role) => role.roleId));

  return (detail?.roles || []).map((stored) => {
    const role = { roleId: stored.id, roleSlug: stored.slug || '', appId: stored.app_id || '' };

    return {
      ...role,
      id: stored.id,
      name: roleNameOf(role, detail),
      scope: roleScopeOf(role, detail),
      isGiven: givenIds.has(stored.id),
    };
  });
}

/** Several things in one phrase: "a", "a and b", "a, b and c". */
export const listTextOf = (items = [], and = 'and') =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} ${and} ${items[items.length - 1]}`;

/** What a team gives, as one phrase: each role with its application when it reaches only one. */
export function givenTextOf({
  roles = [],
  nameOf = (role) => role.name,
  inApplication = '{role} ({application})',
  and = 'and',
} = {}) {
  return listTextOf(
    roles.map((role) =>
      role.scope?.kind === SCOPE_KINDS.application && role.scope.application
        ? inApplication.replace('{role}', nameOf(role)).replace('{application}', role.scope.application)
        : nameOf(role),
    ),
    and,
  );
}

/** The teams of an organization as the list draws them, by name. */
export function teamRowsOf({ teams = [], memberships = [], people = [], roles = new Map(), locale = 'en' }) {
  return teams
    .filter(isLive)
    .map((team) => {
      const members = membersOf({ teamId: team.id, memberships, people, locale });

      return {
        id: team.id,
        name: team.name || team.slug || '',
        slug: team.slug || '',
        description: team.description || '',
        status: statusNameOf(team) || TEAM_STATUSES.active,
        members,
        memberCount: members.length,
        roles: roles.get(team.id) || [],
        leader: members.find((member) => member.role === TEAM_ROLES.lead)?.person || null,
      };
    })
    .sort((left, right) => left.name.localeCompare(right.name, intlLocaleOf(locale), { sensitivity: 'base' }));
}

export const matchesTeam = (row, search = '') => matchesText([row.name, row.slug, row.description], search);

/** The people that can be offered to a team: who is already in it is listed, marked and cannot be chosen. */
export function candidatesOf({ people = [], members = [] }) {
  const memberIds = new Set(members.map((member) => member.person.id));

  return people.map((person) => ({ ...person, isMember: memberIds.has(person.id) }));
}

export const matchesPerson = (person, search = '') => matchesText([person.name, person.email], search);

/** What is wrong with a new team, by field. Empty when it can be created. */
export function validateTeam({ name = '', slug = '', takenSlugs = [] } = {}) {
  const errors = {};
  const cleanedSlug = String(slug).trim();

  if (!String(name).trim()) {
    errors.name = TEAM_ERRORS.nameRequired;
  }

  if (!cleanedSlug) {
    errors.slug = TEAM_ERRORS.slugRequired;
  } else if (!SLUG_PATTERN.test(cleanedSlug)) {
    errors.slug = TEAM_ERRORS.slugInvalid;
  } else if (takenSlugs.includes(cleanedSlug)) {
    errors.slug = TEAM_ERRORS.slugTaken;
  }

  return errors;
}

/** The teams a person belongs to, with their members, by name. */
export function myTeamsOf({ rows = [], personIds = [] }) {
  const mine = new Set(personIds);

  return rows.filter((row) => row.members.some((member) => mine.has(member.person.id)));
}

/** What changed in the data of a team: only the fields that differ are sent. */
export function teamChangesOf(row, draft) {
  const next = {
    name: String(draft.name ?? '').trim(),
    description: String(draft.description ?? '').trim(),
    status: draft.status,
  };

  return Object.fromEntries(Object.entries(next).filter(([field, value]) => value !== row[field]));
}

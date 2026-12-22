/**
 * What a person can do and why, without React: their organizations, the roles they hold in each
 * and what a role allows. Everything is read from lists asked once, never one request per row.
 */
import { intlLocaleOf } from '../../../../i18n/locale.js';
import { momentOf } from '../shared/people-flow.js';

/** The roles every organization is born with: they reach the whole organization, not one application. */
export const BUILT_IN_ROLES = Object.freeze([
  'organization_owner',
  'organization_admin',
  'organization_security_admin',
  'organization_auditor',
  'organization_staff',
  'member',
]);
export const SCOPE_KINDS = Object.freeze({ organization: 'organization', application: 'application', unknown: 'unknown' });

const DELETED = 'deleted';
const statusNameOf = (record) => (typeof record?.status === 'string' ? record.status : record?.status?.name || '');
const isLive = (record) => statusNameOf(record) !== DELETED;
const byId = (records = []) => new Map(records.map((record) => [record.id, record]));

/** A slug as words ("organization_admin" is "Organization admin"), for a role whose name was not asked yet. */
export const humanizeSlug = (slug = '') => {
  const words = String(slug).replace(/[_-]+/g, ' ').trim();

  return words.charAt(0).toUpperCase() + words.slice(1);
};

const organizationNameOf = (organization) =>
  organization?.profile?.display_name || organization?.name || organization?.slug || '';

/** The organizations of a person with the roles they hold in each, by name. One without a membership still lists its roles. */
export function accessMapOf({ memberships = [], assignments = [], locale = 'en' } = {}) {
  const organizations = new Map();

  memberships.filter(isLive).forEach((membership) => {
    organizations.set(membership.organization_id, {
      id: membership.organization_id,
      name: organizationNameOf(membership.organization),
      logoSrc: membership.organization?.profile?.logo_url || '',
      membershipId: membership.id,
      since: momentOf(membership.created),
      roles: [],
    });
  });

  assignments.filter(isLive).forEach((assignment) => {
    const organization = organizations.get(assignment.organization_id) || {
      id: assignment.organization_id,
      name: '',
      logoSrc: '',
      membershipId: null,
      since: null,
      roles: [],
    };

    organization.roles.push({
      id: assignment.id,
      roleId: assignment.role_id,
      roleSlug: assignment.role_slug || '',
      appId: assignment.app_id || '',
      isConfined: assignment.is_confined === true,
      since: momentOf(assignment.valid_from) || momentOf(assignment.created),
      until: momentOf(assignment.valid_until),
    });
    organizations.set(assignment.organization_id, organization);
  });

  return [...organizations.values()]
    .filter((organization) => organization.id)
    .sort((left, right) => left.name.localeCompare(right.name, intlLocaleOf(locale), { sensitivity: 'base' }));
}

/** How many roles a person holds in an organization and in how many applications. */
export function accessSummaryOf(organization) {
  const roles = organization?.roles || [];

  return {
    roleCount: roles.length,
    applicationCount: new Set(roles.map((role) => role.appId).filter(Boolean)).size,
    onlyRole: roles.length === 1 ? roles[0] : null,
  };
}

/** The roles a person holds through their teams: one row per role, with the teams that give it. */
export function teamRolesOfPerson({ assignments = [], teams = [], teamIds = new Set() } = {}) {
  const teamsById = byId(teams.filter(isLive));
  const byRole = new Map();

  assignments
    .filter((assignment) => isLive(assignment) && teamIds.has(assignment.team_id) && teamsById.has(assignment.team_id))
    .forEach((assignment) => {
      const team = teamsById.get(assignment.team_id);
      const row = byRole.get(assignment.role_id) || {
        id: `team-${assignment.role_id}`,
        roleId: assignment.role_id,
        roleSlug: assignment.role_slug || '',
        appId: assignment.app_id || '',
        teams: [],
      };

      row.teams.push({ id: team.id, name: team.name || team.slug || '' });
      byRole.set(assignment.role_id, row);
    });

  return [...byRole.values()];
}

/** What an opened organization needs, as lookups: its roles, applications, projects and teams. */
export function organizationDetailOf({
  roles = [],
  applications = [],
  projects = [],
  teams = [],
  teamMemberships = [],
  teamRoleAssignments = [],
} = {}) {
  const teamIds = new Set(teamMemberships.filter(isLive).map((membership) => membership.team_id));

  return {
    roles: roles.filter(isLive),
    applications: applications.filter(isLive),
    projects: projects.filter(isLive),
    rolesById: byId(roles),
    applicationsById: byId(applications),
    projectsById: byId(projects),
    teamRoles: teamRolesOfPerson({ assignments: teamRoleAssignments, teams, teamIds }),
    teamNames: teams
      .filter((team) => isLive(team) && teamIds.has(team.id))
      .map((team) => team.name || team.slug)
      .filter(Boolean),
  };
}

export const roleNameOf = (role, detail = null) =>
  role.roleName ||
  detail?.rolesById.get(role.roleId)?.name ||
  humanizeSlug(role.roleSlug || detail?.rolesById.get(role.roleId)?.slug || '');

/** Where a role reaches: the whole organization, or one application and its project. */
export function roleScopeOf(role, detail = null) {
  const stored = detail?.rolesById.get(role.roleId);
  const slug = role.roleSlug || stored?.slug || '';

  // The service says which roles are of Veripass; a product may have its own role with the same slug.
  const isVeripass = typeof stored?.built_in === 'boolean' ? stored.built_in : BUILT_IN_ROLES.includes(slug);

  if (isVeripass || !role.appId) {
    return { kind: SCOPE_KINDS.organization };
  }

  const application = detail?.applicationsById.get(role.appId);

  if (!application) {
    return { kind: SCOPE_KINDS.unknown };
  }

  const project = detail.projectsById.get(application.project_id || stored?.project_id);

  return {
    kind: SCOPE_KINDS.application,
    application: application.name || application.slug || '',
    project: project?.name || project?.slug || '',
  };
}

/** The roles that make a person administrator of an organization, in Veripass or in a product. */
export const ADMINISTRATOR_SLUGS = Object.freeze(['organization_owner', 'organization_admin']);

const slugOfRole = (role, detail) => role.roleSlug || detail?.rolesById.get(role.roleId)?.slug || '';

/**
 * The roles of a person in an organization in its two layers (decision 0041 of the service): those
 * of Veripass and those of the applications, held directly and through teams. `throughProduct`
 * names the role of a product that still makes them administrator of the organization when they
 * hold no administrator role of Veripass: today Veripass counts it, and when the rule applies it will not.
 */
export function accessLayersOf({ roles = [], teamRoles = [], detail = null } = {}) {
  const isOfVeripass = (role) => roleScopeOf(role, detail).kind === SCOPE_KINDS.organization;
  const isAdministrator = (role) => ADMINISTRATOR_SLUGS.includes(slugOfRole(role, detail));
  const veripass = roles.filter(isOfVeripass);
  const teamVeripass = teamRoles.filter(isOfVeripass);
  const applications = roles.filter((role) => !isOfVeripass(role));
  const teamApplications = teamRoles.filter((role) => !isOfVeripass(role));
  const administersInVeripass = [...veripass, ...teamVeripass].some(isAdministrator);
  const productRole = administersInVeripass ? null : applications.find((role) => isAdministrator(role) && !role.isConfined);
  const scope = productRole ? roleScopeOf(productRole, detail) : null;

  return {
    veripass,
    teamVeripass,
    applications,
    teamApplications,
    throughProduct: productRole ? { role: productRole, application: scope.application || '' } : null,
  };
}

/**
 * The permissions a role gives, as names of the catalog. A role every organization is born with
 * reads them from the catalog; one an organization created, from its own claims.
 */
export function permissionNamesOf({ slug = '', catalogs = null, claims = [] } = {}) {
  const builtIn = catalogs?.role_permissions?.[slug];

  if (Array.isArray(builtIn)) {
    return builtIn;
  }

  return claims
    .filter(isLive)
    .map((claim) => claim.name || claim.slug)
    .filter(Boolean);
}

/** The roles an "add a role" dialog offers for an application: its own and the ones of the organization. */
export const rolesForApplication = (detail, applicationId) =>
  (detail?.roles || []).filter((role) => !role.app_id || !applicationId || role.app_id === applicationId);

export const applicationsForProject = (detail, projectId) =>
  (detail?.applications || []).filter((application) => !projectId || application.project_id === projectId);

/** The roles an access profile gives, as its dialog previews them. */
export function profileBindingsOf(profile, detail = null, builtInNames = {}) {
  return (profile?.bindings || []).map((binding, index) => {
    const role = { roleId: binding.role_id, roleSlug: '', appId: binding.app_id || profile.app_id || '' };
    const slug = detail?.rolesById.get(binding.role_id)?.slug || '';

    return {
      key: `${binding.role_id}-${index}`,
      roleName: builtInNames[slug] || roleNameOf(role, detail) || binding.role_id,
      scope: roleScopeOf(role, detail),
    };
  });
}

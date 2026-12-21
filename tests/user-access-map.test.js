import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  BUILT_IN_ROLES,
  SCOPE_KINDS,
  accessLayersOf,
  accessMapOf,
  accessSummaryOf,
  applicationsForProject,
  humanizeSlug,
  organizationDetailOf,
  permissionNamesOf,
  profileBindingsOf,
  roleNameOf,
  roleScopeOf,
  rolesForApplication,
  teamRolesOfPerson,
} from '../src/components/user/user-management/manager/user-access-map.js';
import { USER_MANAGER_COPY } from '../src/components/user/user-management/manager/user-manager.copy.js';

const FROM = new Date(2026, 11, 3).getTime();
const MEMBERSHIPS = [
  { id: 'om-2', organization_id: 'org-boreal', created: { timestamp: FROM }, organization: { name: 'Boreal Estudio' } },
  {
    id: 'om-1',
    organization_id: 'org-acme',
    created: { timestamp: FROM },
    organization: { name: 'acme', profile: { display_name: 'Acme S.A.S.', logo_url: 'https://cdn.example/acme.png' } },
  },
  { id: 'om-3', organization_id: 'org-gone', status: { name: 'deleted' }, organization: { name: 'Gone' } },
];
const ASSIGNMENTS = [
  { id: 'ra-1', organization_id: 'org-acme', role_id: 'role-admin', role_slug: 'organization_admin', valid_from: FROM },
  {
    id: 'ra-2',
    organization_id: 'org-acme',
    role_id: 'role-treasurer',
    role_slug: 'tesorera',
    app_id: 'app-payments',
    created: { timestamp: FROM },
  },
  { id: 'ra-3', organization_id: 'org-acme', role_id: 'role-old', role_slug: 'old', status: 'deleted' },
  { id: 'ra-4', organization_id: 'org-andina', role_id: 'role-member', role_slug: 'member' },
  { id: 'ra-5', organization_id: '', role_id: 'role-x' },
];
const DETAIL = organizationDetailOf({
  roles: [
    { id: 'role-admin', name: 'Organization admin', slug: 'organization_admin' },
    { id: 'role-treasurer', name: 'Tesorera', slug: 'tesorera', app_id: 'app-payments' },
    { id: 'role-reader', name: 'Lectora', slug: 'lectora', app_id: 'app-accounting' },
    { id: 'role-gone', name: 'Gone', slug: 'gone', status: { name: 'deleted' } },
  ],
  applications: [
    { id: 'app-payments', name: 'Pagos', project_id: 'project-operation' },
    { id: 'app-accounting', name: 'Contabilidad', project_id: 'project-backoffice' },
  ],
  projects: [
    { id: 'project-operation', name: 'Operación' },
    { id: 'project-backoffice', name: 'Administración' },
  ],
  teams: [
    { id: 'team-finance', name: 'Finanzas' },
    { id: 'team-operations', name: 'Operaciones' },
    { id: 'team-legal', name: 'Jurídica' },
  ],
  teamMemberships: [
    { team_id: 'team-finance' },
    { team_id: 'team-operations' },
    { team_id: 'team-legal', status: { name: 'deleted' } },
  ],
});

test('the organizations of a person come with their roles, by name, from two lists', () => {
  const map = accessMapOf({ memberships: MEMBERSHIPS, assignments: ASSIGNMENTS, locale: 'es' });

  assert.deepEqual(
    map.map((organization) => [organization.id, organization.name, organization.roles.length]),
    [
      ['org-andina', '', 1],
      ['org-acme', 'Acme S.A.S.', 2],
      ['org-boreal', 'Boreal Estudio', 0],
    ],
  );
  assert.equal(map[1].logoSrc, 'https://cdn.example/acme.png');
  assert.equal(map[1].membershipId, 'om-1');
  assert.equal(map[1].roles[0].since, FROM);
  assert.equal(map[1].roles[1].since, FROM);
  assert.equal(map[1].roles[1].appId, 'app-payments');
  assert.equal(map[0].membershipId, null);
  assert.deepEqual(accessMapOf(), []);
});

test('the summary of an organization counts roles and applications', () => {
  const [andina, acme, boreal] = accessMapOf({ memberships: MEMBERSHIPS, assignments: ASSIGNMENTS, locale: 'es' });

  assert.deepEqual({ ...accessSummaryOf(acme), onlyRole: null }, { roleCount: 2, applicationCount: 1, onlyRole: null });
  assert.equal(accessSummaryOf(andina).onlyRole.roleSlug, 'member');
  assert.deepEqual(accessSummaryOf(boreal), { roleCount: 0, applicationCount: 0, onlyRole: null });
  assert.deepEqual(accessSummaryOf(null), { roleCount: 0, applicationCount: 0, onlyRole: null });
});

test('an opened organization answers names without another request', () => {
  assert.deepEqual(DETAIL.teamNames, ['Finanzas', 'Operaciones']);
  assert.equal(DETAIL.roles.length, 3);
  assert.equal(roleNameOf({ roleId: 'role-treasurer', roleSlug: 'tesorera' }, DETAIL), 'Tesorera');
  assert.equal(roleNameOf({ roleId: 'role-unknown', roleSlug: 'organization_auditor' }, DETAIL), 'Organization auditor');
  assert.equal(roleNameOf({ roleId: 'role-unknown', roleSlug: 'organization_auditor' }), 'Organization auditor');
  assert.equal(humanizeSlug('billing-reader_v2'), 'Billing reader v2');
});

test('a role reaches the whole organization, or one application and its project', () => {
  assert.deepEqual(roleScopeOf({ roleId: 'role-admin', roleSlug: 'organization_admin', appId: 'app-payments' }, DETAIL), {
    kind: SCOPE_KINDS.organization,
  });
  assert.deepEqual(roleScopeOf({ roleId: 'role-x', roleSlug: 'custom', appId: '' }, DETAIL), { kind: SCOPE_KINDS.organization });
  assert.deepEqual(roleScopeOf({ roleId: 'role-treasurer', roleSlug: 'tesorera', appId: 'app-payments' }, DETAIL), {
    kind: SCOPE_KINDS.application,
    application: 'Pagos',
    project: 'Operación',
  });
  assert.deepEqual(roleScopeOf({ roleId: 'role-treasurer', roleSlug: 'tesorera', appId: 'app-unknown' }, DETAIL), {
    kind: SCOPE_KINDS.unknown,
  });
  assert.deepEqual(roleScopeOf({ roleId: 'role-treasurer', roleSlug: 'tesorera', appId: 'app-payments' }), {
    kind: SCOPE_KINDS.unknown,
  });
});

test('a role every organization is born with reads its permissions from the catalog; another, from its claims', () => {
  const catalogs = { role_permissions: { member: ['organization.read', 'members.read', 'teams.read'] } };
  const claims = [
    { name: 'payments.read' },
    { slug: 'payments.approve' },
    { name: 'payments.old', status: { name: 'deleted' } },
    {},
  ];

  assert.deepEqual(permissionNamesOf({ slug: 'member', catalogs, claims }), ['organization.read', 'members.read', 'teams.read']);
  assert.deepEqual(permissionNamesOf({ slug: 'tesorera', catalogs, claims }), ['payments.read', 'payments.approve']);
  assert.deepEqual(permissionNamesOf(), []);
});

test('the roles every organization is born with are named in both languages', () => {
  [USER_MANAGER_COPY.en, USER_MANAGER_COPY.es].forEach((copy) => {
    assert.deepEqual(Object.keys(copy.access.builtInRoles).sort(), [...BUILT_IN_ROLES].sort());
  });
});

test('"add a role" offers the applications of a project and the roles of an application', () => {
  assert.deepEqual(
    applicationsForProject(DETAIL, 'project-operation').map((application) => application.id),
    ['app-payments'],
  );
  assert.equal(applicationsForProject(DETAIL, '').length, 2);
  assert.deepEqual(
    rolesForApplication(DETAIL, 'app-payments').map((role) => role.id),
    ['role-admin', 'role-treasurer'],
  );
  assert.equal(rolesForApplication(DETAIL, '').length, 3);
  assert.deepEqual(rolesForApplication(null, 'app-payments'), []);
});

test('an access profile previews the roles it gives', () => {
  const profile = {
    bindings: [
      { project_id: 'project-operation', app_id: 'app-payments', role_id: 'role-treasurer' },
      { role_id: 'role-admin' },
      { app_id: 'app-accounting', role_id: 'role-nowhere' },
    ],
  };

  assert.deepEqual(profileBindingsOf(profile, DETAIL, { organization_admin: 'Administrador' }), [
    {
      key: 'role-treasurer-0',
      roleName: 'Tesorera',
      scope: { kind: SCOPE_KINDS.application, application: 'Pagos', project: 'Operación' },
    },
    { key: 'role-admin-1', roleName: 'Administrador', scope: { kind: SCOPE_KINDS.organization } },
    {
      key: 'role-nowhere-2',
      roleName: 'role-nowhere',
      scope: { kind: SCOPE_KINDS.application, application: 'Contabilidad', project: 'Administración' },
    },
  ]);
  assert.deepEqual(profileBindingsOf(null), []);
});

test('the roles a person holds through their teams: one row per role, only from their live teams', () => {
  const teams = [
    { id: 'team-finance', name: 'Finanzas' },
    { id: 'team-operations', name: 'Operaciones' },
    { id: 'team-legal', name: 'Jurídica' },
    { id: 'team-gone', name: 'Antiguo', status: { name: 'deleted' } },
  ];
  const assignments = [
    { id: 'tr-1', team_id: 'team-finance', role_id: 'role-approver', role_slug: 'aprobadora', app_id: 'app-payments' },
    { id: 'tr-2', team_id: 'team-finance', role_id: 'role-staff', role_slug: 'organization_staff' },
    { id: 'tr-3', team_id: 'team-operations', role_id: 'role-staff', role_slug: 'organization_staff' },
    { id: 'tr-4', team_id: 'team-legal', role_id: 'role-auditor', role_slug: 'organization_auditor' },
    { id: 'tr-5', team_id: 'team-gone', role_id: 'role-admin', role_slug: 'organization_admin' },
    { id: 'tr-6', team_id: 'team-finance', role_id: 'role-admin', status: { name: 'deleted' } },
  ];
  const teamIds = new Set(['team-finance', 'team-operations', 'team-gone']);
  const rows = teamRolesOfPerson({ assignments, teams, teamIds });

  assert.deepEqual(
    rows.map((row) => [row.roleId, row.appId, row.teams.map((team) => team.name)]),
    [
      ['role-approver', 'app-payments', ['Finanzas']],
      ['role-staff', '', ['Finanzas', 'Operaciones']],
    ],
  );
  assert.deepEqual(teamRolesOfPerson(), []);

  const detail = organizationDetailOf({
    teams,
    teamMemberships: [{ team_id: 'team-finance' }, { team_id: 'team-legal', status: { name: 'deleted' } }],
    teamRoleAssignments: assignments,
  });

  assert.deepEqual(
    detail.teamRoles.map((row) => row.roleId),
    ['role-approver', 'role-staff'],
  );
  assert.deepEqual(organizationDetailOf().teamRoles, []);
});

test('A role of a product with the slug of a role of Veripass reaches only that product', () => {
  const detail = organizationDetailOf({
    roles: [
      { id: 'r-veripass', slug: 'organization_admin', built_in: true, app_id: 'app-portal' },
      { id: 'r-retail', slug: 'organization_admin', built_in: false, app_id: 'app-retail', name: 'Administrador de Mi Retail' },
    ],
    applications: [{ id: 'app-retail', name: 'Mi Retail' }],
  });

  assert.equal(roleScopeOf({ roleId: 'r-veripass', appId: 'app-portal' }, detail).kind, SCOPE_KINDS.organization);
  assert.deepEqual(roleScopeOf({ roleId: 'r-retail', appId: 'app-retail' }, detail), {
    kind: SCOPE_KINDS.application,
    application: 'Mi Retail',
    project: '',
  });
});

test('The access of a person comes in two layers, and names the product that still makes them administrator', () => {
  const detail = organizationDetailOf({
    roles: [
      { id: 'r-veripass', slug: 'organization_admin', built_in: true, app_id: 'app-portal' },
      { id: 'r-retail', slug: 'organization_admin', built_in: false, app_id: 'app-retail', name: 'Administrador de Mi Retail' },
      { id: 'r-member', slug: 'member', built_in: true, app_id: 'app-portal' },
    ],
    applications: [{ id: 'app-retail', name: 'Mi Retail' }],
  });
  const member = { id: 'a1', roleId: 'r-member', appId: 'app-portal' };
  const retail = { id: 'a2', roleId: 'r-retail', appId: 'app-retail' };
  const layers = accessLayersOf({ roles: [member, retail], detail });

  assert.deepEqual(layers.veripass, [member]);
  assert.deepEqual(layers.applications, [retail]);
  assert.equal(layers.throughProduct.application, 'Mi Retail');
  // Kept to its product, or with the administrator of Veripass, nothing is pending.
  assert.equal(accessLayersOf({ roles: [member, { ...retail, isConfined: true }], detail }).throughProduct, null);
  assert.equal(
    accessLayersOf({ roles: [{ id: 'a3', roleId: 'r-veripass', appId: 'app-portal' }, retail], detail }).throughProduct,
    null,
  );
});

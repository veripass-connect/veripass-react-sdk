import assert from 'node:assert/strict';
import test from 'node:test';

import {
  CREATE_VIEWS,
  STEP_STATES,
  createStepsOf,
  defaultRoleOf,
  organizationRolesOf,
  reviewFactsOf,
  teamChoicesOf,
} from '../src/components/user/quick-actions/create/user-create-flow.js';
import { userManagerCopyOf } from '../src/components/user/user-management/manager/user-manager.copy.js';

const active = { name: 'active' };
const ROLES = [
  { id: 'role-admin', slug: 'organization_admin', name: 'Organization admin', app_id: 'app-host', status: active },
  { id: 'role-member', slug: 'member', name: 'Member', app_id: 'app-host', is_default: true, status: active },
  { id: 'role-member-own', slug: 'member', name: 'Member', app_id: 'app-payments', is_default: true, status: active },
  { id: 'role-treasurer', slug: 'tesorera', name: 'Tesorera', app_id: 'app-payments', status: active },
  { id: 'role-gone', slug: 'organization_auditor', name: 'Auditor', app_id: 'app-host', status: { name: 'deleted' } },
];
const APPLICATIONS = [{ id: 'app-payments', name: 'Pagos', status: active }];
const TEAMS = [
  { id: 'team-ops', name: 'Operaciones', status: active },
  { id: 'team-finance', name: 'Finanzas', status: active },
  { id: 'team-gone', name: 'Archivo', status: { name: 'deleted' } },
];
const ASSIGNMENTS = [
  {
    id: 'tr-1',
    team_id: 'team-finance',
    role_id: 'role-treasurer',
    role_slug: 'tesorera',
    app_id: 'app-payments',
    status: active,
  },
];
const texts = userManagerCopyOf({ locale: 'es' }).create.guided;

test('only the roles of the whole organization are offered, one per kind', () => {
  const roles = organizationRolesOf({ roles: ROLES, applications: APPLICATIONS });

  assert.deepEqual(
    roles.map((role) => role.id),
    ['role-admin', 'role-member'],
  );
  assert.equal(roles[0].appId, 'app-host');
});

test('a role that names no application is not offered: the service could not give it', () => {
  const older = { id: 'role-older', slug: 'basic-member-default', name: 'Basic member', is_default: true, status: active };
  const roles = organizationRolesOf({ roles: [older, ...ROLES], applications: APPLICATIONS });

  assert.equal(
    roles.some((role) => role.id === 'role-older'),
    false,
  );
  assert.equal(defaultRoleOf(roles).id, 'role-member');
});

test('the role a person starts with is the default of the organization', () => {
  const roles = organizationRolesOf({ roles: ROLES, applications: APPLICATIONS });

  assert.equal(defaultRoleOf(roles).id, 'role-member');
  assert.equal(defaultRoleOf(roles.filter((role) => !role.isDefault)), null);
  assert.equal(defaultRoleOf([]), null);
});

test('the teams are listed by name, without the deleted ones, each with the roles it gives', () => {
  const teams = teamChoicesOf({ teams: TEAMS, assignments: ASSIGNMENTS, roles: ROLES, applications: APPLICATIONS, locale: 'es' });

  assert.deepEqual(
    teams.map((team) => team.name),
    ['Finanzas', 'Operaciones'],
  );
  assert.equal(teams[0].roles.length, 1);
  assert.equal(teams[0].roles[0].name, 'Tesorera');
  assert.equal(teams[0].roles[0].scope.application, 'Pagos');
  assert.deepEqual(teams[1].roles, []);
});

test('the banner has three steps with an organization and two without', () => {
  const withOrganization = createStepsOf({ view: CREATE_VIEWS.access, hasAccessStep: true, texts });

  assert.deepEqual(
    withOrganization.steps.map((step) => [step.name, step.state]),
    [
      ['Quién es', STEP_STATES.done],
      ['Qué puede hacer', STEP_STATES.todo],
      ['Revisar', STEP_STATES.todo],
    ],
  );
  assert.equal(withOrganization.current, CREATE_VIEWS.access);
  assert.equal(withOrganization.position, 2);
  assert.equal(withOrganization.total, 3);

  const alone = createStepsOf({ view: CREATE_VIEWS.review, hasAccessStep: false, texts });

  assert.equal(alone.total, 2);
  assert.equal(alone.position, 2);
});

test('once the person was created every step is done and none is the current one', () => {
  const done = createStepsOf({ view: CREATE_VIEWS.done, hasAccessStep: true, texts });

  assert.equal(done.current, '');
  assert.ok(done.steps.every((step) => step.state === STEP_STATES.done && step.stateText === 'Listo'));
});

const labels = { name: 'Nombre', document: 'Documento', email: 'Correo', phone: 'Teléfono', role: 'Rol', teams: 'Equipos' };
const draft = { document: ' 1032456789 ', firstName: 'Marta', lastName: 'Cano', email: 'marta.cano@acme.co', phone: '' };

test('the review tells what was written, the role and the teams', () => {
  const facts = reviewFactsOf({
    draft,
    role: { name: 'Colaborador' },
    teams: [{ name: 'Finanzas' }, { name: 'Operaciones' }],
    hasAccessStep: true,
    labels,
  });

  assert.deepEqual(
    facts.map((fact) => [fact.label, fact.value]),
    [
      ['Nombre', 'Marta Cano'],
      ['Documento', '1032456789'],
      ['Correo', 'marta.cano@acme.co'],
      ['Teléfono', ''],
      ['Rol', 'Colaborador'],
      ['Equipos', 'Finanzas, Operaciones'],
    ],
  );
});

test('of a person who already has an account the review shows the name only', () => {
  const facts = reviewFactsOf({ draft: { document: '52418807' }, existingName: 'Carlos Peña', hasAccessStep: true, labels });

  assert.deepEqual(
    facts.map((fact) => fact.key),
    ['name', 'document', 'role', 'teams'],
  );
  assert.equal(facts[0].value, 'Carlos Peña');
});

test('without an organization the review has no role and no teams', () => {
  const facts = reviewFactsOf({ draft, hasAccessStep: false, labels });

  assert.deepEqual(
    facts.map((fact) => fact.key),
    ['name', 'document', 'email', 'phone'],
  );
});

test('every built-in role has its name and what it allows, in both languages', () => {
  ['en', 'es'].forEach((locale) => {
    const copy = userManagerCopyOf({ locale });

    Object.keys(copy.create.guided.roleHints).forEach((slug) => {
      assert.ok(copy.access.builtInRoles[slug], `${locale}: ${slug} has no name`);
      assert.ok(!copy.create.guided.roleHints[slug].includes('·'));
    });
  });
});

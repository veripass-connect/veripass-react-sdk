import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  ROLE_PROBLEMS,
  REVIEW_MODES,
  administratorRoleOf,
  capabilityChangesOf,
  permissionDraftProblemsOf,
  permissionGroupsOf,
  permissionPayloadOf,
  problemOfAnswer,
  readCatalog,
  readReview,
  roleLayersOf,
  sentenceOf,
  slugSuggestionOf,
} from '../src/components/security/roles/shared/organization-roles-flow.js';
import {
  ORGANIZATION_ROLES_COPY,
  organizationRolesCopyOf,
} from '../src/components/security/roles/shared/organization-roles.copy.js';

const ACTIVE = { name: 'active' };
const PORTAL = 'app-portal';
const PAYMENTS = 'app-payments';

const catalog = readCatalog({
  success: true,
  result: {
    permissions: [
      { name: 'members.read', title: 'See members' },
      { name: 'members.manage', title: 'Manage members' },
      { name: 'roles.manage', title: 'Manage roles' },
    ],
    role_permissions: { organization_admin: ['members.read', 'members.manage', 'roles.manage'], member: [] },
  },
});

const data = {
  roles: [
    { id: 'r-member', slug: 'member', built_in: true, app_id: PORTAL, status: ACTIVE },
    { id: 'r-owner', slug: 'organization_owner', built_in: true, app_id: PORTAL, status: ACTIVE },
    { id: 'r-admin', slug: 'organization_admin', built_in: true, app_id: PORTAL, status: ACTIVE },
    { id: 'r-treasurer', slug: 'treasurer', name: 'Tesorera', app_id: PAYMENTS, status: ACTIVE },
    { id: 'r-approver', slug: 'approver', name: 'Aprobador', app_id: PAYMENTS, status: ACTIVE },
    { id: 'r-gone', slug: 'gone', name: 'Gone', app_id: PAYMENTS, status: { name: 'deleted' } },
  ],
  assignments: [
    { id: 'a1', user_id: 'u1', role_id: 'r-treasurer', status: ACTIVE },
    { id: 'a2', user_id: 'u1', role_id: 'r-treasurer', status: ACTIVE },
    { id: 'a3', user_id: 'u2', role_id: 'r-treasurer', status: ACTIVE },
    { id: 'a4', user_id: 'u3', role_id: 'r-owner', status: ACTIVE },
    { id: 'a5', user_id: 'u4', role_id: 'r-treasurer', status: { name: 'deleted' } },
  ],
  applications: [
    { id: PAYMENTS, name: 'Pagos', status: ACTIVE },
    { id: PORTAL, name: 'Veripass', status: ACTIVE },
    { id: 'app-empty', name: 'Agenda', status: ACTIVE },
  ],
  claims: [
    { id: 'c-read', slug: 'invoices.read', name: 'Ver facturas', app_id: PAYMENTS, status: ACTIVE },
    { id: 'c-approve', slug: 'invoices.approve', name: 'Aprobar facturas', app_id: PAYMENTS, status: ACTIVE },
    { id: 'c-veripass', slug: 'members.read', name: 'See members', app_id: PORTAL, status: ACTIVE },
  ],
  capabilities: [
    { id: 'k1', role_id: 'r-treasurer', claim_id: 'c-read', status: ACTIVE },
    { id: 'k2', role_id: 'r-treasurer', claim_id: 'c-approve', status: ACTIVE },
    { id: 'k3', role_id: 'r-approver', claim_id: 'c-veripass', status: ACTIVE },
  ],
};

test('The roles of Veripass come first, in their order, and only when the service says they are built in', () => {
  const layers = roleLayersOf(data);

  assert.deepEqual(
    layers.veripass.map((role) => role.slug),
    ['organization_owner', 'organization_admin', 'member'],
  );
  assert.deepEqual(layers.veripass[0].people, ['u3']);
  assert.equal(administratorRoleOf(layers).id, 'r-admin');
});

test('Each application keeps its own roles and permissions; the portal is never one of them', () => {
  const layers = roleLayersOf(data);
  const names = layers.applications.map((application) => application.name);
  const payments = layers.applications.find((application) => application.id === PAYMENTS);
  const treasurer = payments.roles.find((role) => role.id === 'r-treasurer');

  assert.deepEqual(names, ['Agenda', 'Pagos']);
  assert.deepEqual(
    payments.roles.map((role) => role.name),
    ['Aprobador', 'Tesorera'],
  );
  assert.deepEqual(treasurer.people.sort(), ['u1', 'u2']);
  assert.deepEqual(
    treasurer.permissions.map((permission) => permission.slug),
    ['invoices.read', 'invoices.approve'],
  );
  // A permission of another application bound to a role is never shown as its own.
  assert.deepEqual(payments.roles.find((role) => role.id === 'r-approver').permissions, []);
});

test('The application of the portal is named as the one of Veripass, and a name starts a sentence', () => {
  const layers = roleLayersOf(data);

  assert.deepEqual(layers.veripassApplicationIds, [PORTAL]);
  assert.equal(sentenceOf('la aplicación aún no tiene roles.'), 'La aplicación aún no tiene roles.');
  assert.equal(sentenceOf(''), '');
});

test('The permissions of a role of Veripass are grouped by what they act on', () => {
  assert.deepEqual(permissionGroupsOf({ slug: 'organization_admin', catalog }), [
    { resource: 'members', titles: ['See members', 'Manage members'] },
    { resource: 'roles', titles: ['Manage roles'] },
  ]);
  assert.deepEqual(permissionGroupsOf({ slug: 'member', catalog }), []);
});

test('A new permission is resource and action, never one of Veripass nor one the application has', () => {
  const existing = [{ slug: 'invoices.read' }];
  const problemsOf = (draft) => permissionDraftProblemsOf({ draft, catalog, existing });

  assert.deepEqual(problemsOf({ name: '', slug: '' }), { name: ROLE_PROBLEMS.required, slug: ROLE_PROBLEMS.required });
  assert.equal(problemsOf({ name: 'Ver', slug: 'Invoices' }).slug, ROLE_PROBLEMS.invalid);
  assert.equal(problemsOf({ name: 'Ver', slug: 'members.manage' }).slug, ROLE_PROBLEMS.reserved);
  assert.equal(problemsOf({ name: 'Ver', slug: 'invoices.read' }).slug, ROLE_PROBLEMS.repeated);
  assert.deepEqual(problemsOf({ name: 'Liberar pagos', slug: 'payouts.release' }), {});
});

test('The identifier suggested reads resource and action from the name', () => {
  assert.equal(slugSuggestionOf('Aprobar facturas'), 'facturas.aprobar');
  assert.equal(slugSuggestionOf('Exportar a contabilidad'), 'a_contabilidad.exportar');
  assert.equal(slugSuggestionOf('Ver'), '');
});

test('Creating a permission sends its application and organization, and a description only when written', () => {
  assert.deepEqual(
    permissionPayloadOf({
      draft: { name: ' Ver ', slug: 'invoices.read', description: '' },
      applicationId: PAYMENTS,
      organizationId: 'org',
    }),
    { name: 'Ver', slug: 'invoices.read', app_id: PAYMENTS, organization_id: 'org' },
  );
});

test('A role holds exactly the permissions chosen', () => {
  assert.deepEqual(
    capabilityChangesOf({ roleId: 'r-treasurer', chosenIds: ['c-read', 'c-new'], capabilities: data.capabilities }),
    {
      add: ['c-new'],
      remove: ['k2'],
    },
  );
});

test('The problem a refusal names is read, and an unknown one is a failure', () => {
  assert.equal(problemOfAnswer({ success: false, result: { problem: 'reserved_name' } }), ROLE_PROBLEMS.reserved);
  assert.equal(problemOfAnswer({ success: false, result: { problem: 'something' } }), ROLE_PROBLEMS.failed);
  assert.equal(problemOfAnswer(null), ROLE_PROBLEMS.failed);
});

test('The review reads the mode and, per person, the roles of a product that make them administrators', () => {
  const review = readReview({
    success: true,
    result: {
      mode: 'report',
      items: [
        {
          user_id: 'u5',
          roles: [{ assignment_id: 'a9', role_id: 'r9', role_name: 'Administrador de Mi Retail', app_id: 'app-retail' }],
        },
      ],
    },
  });

  assert.equal(review.mode, REVIEW_MODES.report);
  assert.deepEqual(review.people[0].roles[0], {
    assignmentId: 'a9',
    roleId: 'r9',
    roleName: 'Administrador de Mi Retail',
    appId: 'app-retail',
  });
  assert.equal(readReview({ success: false }).isReady, false);
});

test('Every text exists in both languages, and none uses a middle dot', () => {
  const keysOf = (value, path = '') =>
    Object.entries(value).flatMap(([key, inner]) =>
      inner && typeof inner === 'object' ? keysOf(inner, `${path}${key}.`) : [`${path}${key}`],
    );

  assert.deepEqual(keysOf(ORGANIZATION_ROLES_COPY.es).sort(), keysOf(ORGANIZATION_ROLES_COPY.en).sort());
  assert.ok(!JSON.stringify(ORGANIZATION_ROLES_COPY).includes('·'));
  assert.equal(organizationRolesCopyOf({ locale: 'es' }).roles.panel.title, 'Roles y permisos');
});

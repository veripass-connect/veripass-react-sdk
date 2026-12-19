import { test } from 'node:test';
import assert from 'node:assert/strict';

import { TEAM_COPY, teamCopyOf } from '../src/components/team/shared/team.copy.js';
import {
  EDITABLE_STATUSES,
  TEAM_ERRORS,
  TEAM_EVENTS,
  TEAM_ROLES,
  TEAM_STATUSES,
  candidatesOf,
  givenTextOf,
  listTextOf,
  matchesPerson,
  matchesTeam,
  membersOf,
  myTeamsOf,
  readPeople,
  readPerson,
  roleOptionsOf,
  slugOf,
  teamChangesOf,
  teamRolesOf,
  teamRowsOf,
  validateTeam,
} from '../src/components/team/shared/team-flow.js';
import { organizationDetailOf } from '../src/components/user/user-management/manager/user-access-map.js';

const keysOf = (value, prefix = '') =>
  Object.entries(value).flatMap(([key, child]) =>
    child && typeof child === 'object' ? keysOf(child, `${prefix}${key}.`) : [`${prefix}${key}`],
  );
const textsOf = (value) =>
  Object.values(value).flatMap((child) => (child && typeof child === 'object' ? textsOf(child) : [child]));

const PEOPLE = readPeople([
  { veripass_identity: 'user-laura', display_name: 'Laura Rojas', email: 'laura.rojas@acme.co' },
  { veripass_identity: 'user-diego', first_name: 'Diego', last_name: 'Mora', email: 'diego.mora@acme.co' },
  {
    veripass_identity: 'user-ana',
    username: 'ana.beltran',
    email: 'ana.beltran@acme.co',
    avatar_url: 'https://cdn.example/ana.png',
  },
  { display_name: 'Nobody' },
]);
const TEAMS = [
  { id: 'team-operations', name: 'Operaciones', slug: 'operaciones', description: 'Despachos', status: { name: 'active' } },
  { id: 'team-finance', name: 'Finanzas', slug: 'finanzas', description: '', status: 'inactive' },
  { id: 'team-gone', name: 'Archivo', slug: 'archivo', status: { name: 'deleted' } },
];
const MEMBERSHIPS = [
  { id: 'tm-1', team_id: 'team-finance', user_id: 'user-diego', role: 'member', status: { name: 'active' } },
  { id: 'tm-2', team_id: 'team-finance', user_id: 'user-laura', role: 'lead', status: { name: 'active' } },
  { id: 'tm-3', team_id: 'team-finance', user_id: 'user-gone', role: 'member' },
  { id: 'tm-4', team_id: 'team-finance', user_id: 'user-ana', role: 'member', status: { name: 'deleted' } },
  { id: 'tm-5', team_id: 'team-operations', user_id: 'user-ana', role: 'owner' },
];

test('a name suggests its identifier', () => {
  assert.equal(slugOf('  Talento Humano '), 'talento-humano');
  assert.equal(slugOf('Jurídica & Cumplimiento'), 'juridica-cumplimiento');
  assert.equal(slugOf('---'), '');
});

test('a person of the directory is read by identity, with the best name there is', () => {
  assert.deepEqual(readPerson({ veripass_identity: 'a', first_name: 'Diego', last_name: 'Mora', email: 'd@acme.co' }), {
    id: 'a',
    name: 'Diego Mora',
    email: 'd@acme.co',
    avatarUrl: '',
  });
  assert.equal(PEOPLE.length, 3);
  assert.equal(PEOPLE[2].name, 'ana.beltran');
  assert.equal(PEOPLE[2].avatarUrl, 'https://cdn.example/ana.png');
});

test('the members of a team: leaders first, then by name, without who was removed', () => {
  const members = membersOf({ teamId: 'team-finance', memberships: MEMBERSHIPS, people: PEOPLE, locale: 'es' });

  assert.deepEqual(
    members.map((member) => [member.membershipId, member.role, member.person.name]),
    [
      ['tm-2', TEAM_ROLES.lead, 'Laura Rojas'],
      ['tm-3', TEAM_ROLES.member, ''],
      ['tm-1', TEAM_ROLES.member, 'Diego Mora'],
    ],
  );
  assert.equal(members[1].person.id, 'user-gone');
});

test('a role the screen does not know is a member', () => {
  const [member] = membersOf({ teamId: 'team-operations', memberships: MEMBERSHIPS, people: PEOPLE });

  assert.equal(member.role, TEAM_ROLES.member);
});

test('the teams of an organization are listed by name, without the deleted ones', () => {
  const rows = teamRowsOf({ teams: TEAMS, memberships: MEMBERSHIPS, people: PEOPLE, locale: 'es' });

  assert.deepEqual(
    rows.map((row) => row.name),
    ['Finanzas', 'Operaciones'],
  );
  assert.equal(rows[0].memberCount, 3);
  assert.equal(rows[0].leader.name, 'Laura Rojas');
  assert.equal(rows[0].status, TEAM_STATUSES.inactive);
  assert.equal(rows[1].leader, null);
  assert.equal(rows[1].status, TEAM_STATUSES.active);
  assert.deepEqual(teamRowsOf({}), []);
});

test('a team is found by its name, identifier or description', () => {
  const [finance, operations] = teamRowsOf({ teams: TEAMS, memberships: MEMBERSHIPS, people: PEOPLE });

  assert.equal(matchesTeam(finance, 'FINAN'), true);
  assert.equal(matchesTeam(operations, 'despachos'), true);
  assert.equal(matchesTeam(operations, 'tesorería'), false);
  assert.equal(matchesTeam(finance, ''), true);
});

test('who is already in a team is offered marked, not hidden', () => {
  const [finance] = teamRowsOf({ teams: TEAMS, memberships: MEMBERSHIPS, people: PEOPLE });
  const candidates = candidatesOf({ people: PEOPLE, members: finance.members });

  assert.equal(candidates.length, PEOPLE.length);
  assert.deepEqual(
    candidates.filter((person) => person.isMember).map((person) => person.id),
    ['user-laura', 'user-diego'],
  );
  assert.equal(matchesPerson(candidates[0], 'acme.co'), true);
  assert.equal(matchesPerson(candidates[0], 'diego'), false);
});

test('a new team needs a name and a free, well formed identifier', () => {
  assert.deepEqual(validateTeam(), { name: TEAM_ERRORS.nameRequired, slug: TEAM_ERRORS.slugRequired });
  assert.deepEqual(validateTeam({ name: 'Finanzas', slug: 'Finanzas 2' }), { slug: TEAM_ERRORS.slugInvalid });
  assert.deepEqual(validateTeam({ name: 'Finanzas', slug: 'finanzas', takenSlugs: ['finanzas'] }), {
    slug: TEAM_ERRORS.slugTaken,
  });
  assert.deepEqual(validateTeam({ name: 'Finanzas', slug: 'finanzas-2', takenSlugs: ['finanzas'] }), {});
});

test('my teams are the ones any of my ids belongs to', () => {
  const rows = teamRowsOf({ teams: TEAMS, memberships: MEMBERSHIPS, people: PEOPLE });

  assert.deepEqual(
    myTeamsOf({ rows, personIds: ['vp-laura', 'user-laura'] }).map((row) => row.id),
    ['team-finance'],
  );
  assert.deepEqual(myTeamsOf({ rows, personIds: ['user-nobody'] }), []);
});

test('only what changed in the data of a team is sent', () => {
  const [finance] = teamRowsOf({ teams: TEAMS, memberships: MEMBERSHIPS, people: PEOPLE });

  assert.deepEqual(teamChangesOf(finance, { name: ' Finanzas ', description: '', status: TEAM_STATUSES.inactive }), {});
  assert.deepEqual(teamChangesOf(finance, { name: 'Tesorería', description: 'Pagos', status: TEAM_STATUSES.active }), {
    name: 'Tesorería',
    description: 'Pagos',
    status: TEAM_STATUSES.active,
  });
});

test('the events of the teams keep their names', () => {
  assert.deepEqual(Object.values(TEAM_EVENTS), [
    'veripass-team::created',
    'veripass-team::updated',
    'veripass-team::deleted',
    'veripass-team::member-added',
    'veripass-team::member-removed',
    'veripass-team::member-role-changed',
    'veripass-team::role-given',
    'veripass-team::role-removed',
  ]);
});

test('the texts of the teams exist in both languages, with the same keys', () => {
  assert.deepEqual(keysOf(TEAM_COPY.es).sort(), keysOf(TEAM_COPY.en).sort());
  [TEAM_COPY.en, TEAM_COPY.es].forEach((copy) => {
    assert.ok(textsOf(copy).every((text) => typeof text === 'string' && text.trim()));
    assert.ok(textsOf(copy).every((text) => !text.includes('·')));
    [...EDITABLE_STATUSES, TEAM_STATUSES.pending, TEAM_STATUSES.review].forEach((status) => assert.ok(copy.statuses[status]));
    Object.values(TEAM_ROLES).forEach((role) => assert.ok(copy.roles[role]));
    Object.values(TEAM_ERRORS).forEach((error) => assert.ok(copy.create[error]));
  });
});

test('the texts of a locale take the replacements of the host', () => {
  assert.equal(teamCopyOf({ locale: 'es' }), TEAM_COPY.es);
  assert.equal(teamCopyOf({ locale: 'es-CO' }), TEAM_COPY.es);
  assert.equal(teamCopyOf({ locale: 'fr' }), TEAM_COPY.en);
  assert.equal(teamCopyOf({ locale: 'es', copy: { list: { title: 'Áreas' } } }).list.title, 'Áreas');
  assert.equal(teamCopyOf({ locale: 'es', copy: { list: { title: 'Áreas' } } }).list.create, TEAM_COPY.es.list.create);
});

test('the roles a team gives are read by team, named and placed, and a deleted one is left out', () => {
  const detail = organizationDetailOf({
    roles: [
      { id: 'role-staff', slug: 'organization_staff', name: 'Organization staff' },
      { id: 'role-treasurer', slug: 'tesorera', name: 'Tesorera', app_id: 'app-payments' },
    ],
    applications: [{ id: 'app-payments', name: 'Pagos', project_id: 'project-operation' }],
    projects: [{ id: 'project-operation', name: 'Operación' }],
  });
  const roles = teamRolesOf({
    detail,
    assignments: [
      { id: 'tr-1', team_id: 'team-finance', role_id: 'role-treasurer', role_slug: 'tesorera', app_id: 'app-payments' },
      { id: 'tr-2', team_id: 'team-finance', role_id: 'role-staff', role_slug: 'organization_staff' },
      { id: 'tr-3', team_id: 'team-finance', role_id: 'role-gone', status: { name: 'deleted' } },
      { id: 'tr-4', team_id: 'team-operations', role_id: 'role-unknown', role_slug: 'night_shift' },
    ],
  });
  const finance = roles.get('team-finance');

  assert.deepEqual(
    finance.map((role) => [role.id, role.name, role.scope.kind]),
    [
      ['tr-2', 'Organization staff', 'organization'],
      ['tr-1', 'Tesorera', 'application'],
    ],
  );
  assert.deepEqual(finance[1].scope, { kind: 'application', application: 'Pagos', project: 'Operación' });
  assert.equal(roles.get('team-operations')[0].name, 'Night shift');
  assert.equal(
    givenTextOf({ roles: finance, inApplication: '{role} en {application}', and: 'y' }),
    'Organization staff y Tesorera en Pagos',
  );
  assert.equal(listTextOf(['a', 'b', 'c'], 'y'), 'a, b y c');
  assert.equal(listTextOf(['a']), 'a');

  const options = roleOptionsOf({ detail, given: finance.slice(0, 1) });

  assert.deepEqual(
    options.map((option) => [option.id, option.isGiven]),
    [
      ['role-staff', true],
      ['role-treasurer', false],
    ],
  );
  assert.deepEqual(teamRowsOf({ teams: [{ id: 'team-finance', name: 'Finanzas' }], roles })[0].roles.length, 2);
  assert.deepEqual(teamRowsOf({ teams: [{ id: 'team-finance', name: 'Finanzas' }] })[0].roles, []);
});

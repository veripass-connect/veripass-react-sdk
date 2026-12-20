import { test } from 'node:test';
import assert from 'node:assert/strict';

import { secondMethodsOf } from '../src/components/auth/access/shared/access-flow.js';
import { fill } from '../src/components/auth/access/shared/access.copy.js';
import {
  ACCESS_LEVELS,
  ACTIVITY_OPERATIONS,
  ITEM_TABS,
  VAULT_KINDS,
  accessRowsOf,
  accessSummaryOf,
  activityActionOf,
  activityRowsOf,
  canEditAt,
  entriesOfTab,
  kindOf,
  millisecondsOf,
  namesText,
  tabCountsOf,
} from '../src/components/vault/shared/vault-flow.js';
import { VAULT_COPY } from '../src/components/vault/shared/vault.copy.js';

const copy = VAULT_COPY.es.organization;

test('the kind of a vault is read from the object the server sends or from its name', () => {
  assert.equal(kindOf({ kind: { id: 'k1', name: 'team', title: 'Team' } }), VAULT_KINDS.team);
  assert.equal(kindOf({ kind: 'personal' }), VAULT_KINDS.personal);
  assert.equal(kindOf(null), '');
});

test('who has access: a team vault names its team, the whole organization its size, groups and people by name', () => {
  const sizes = { 'team-finance': 12, org: 86 };
  const sizeOf = (grant) => sizes[grant.id] || 0;

  assert.equal(
    accessSummaryOf({
      vault: { kind: { name: 'team' }, access_grants: [{ kind: 'team', id: 'team-finance' }], member_count: 9 },
      teamName: 'Finanzas',
      sizeOf,
      copy,
      fill,
    }),
    'Equipo Finanzas, 12 personas',
  );
  assert.equal(
    accessSummaryOf({
      vault: { kind: { name: 'organization' }, access_grants: [{ kind: 'organization', id: 'org' }] },
      sizeOf,
      copy,
      fill,
    }),
    'Toda la organización, 86 personas',
  );
  assert.equal(
    accessSummaryOf({
      vault: {
        kind: { name: 'organization' },
        access_grants: [{ kind: 'team', id: 'team-finance' }],
        member_count: 11,
        pending_count: 3,
      },
      grantNames: ['Finanzas'],
      coveredCount: 12,
      sizeOf,
      copy,
      fill,
    }),
    'Finanzas y 2 personas',
  );
  assert.equal(accessSummaryOf({ vault: { kind: { name: 'organization' }, member_count: 3 }, copy, fill }), '3 personas');
  assert.equal(accessSummaryOf({ vault: { kind: { name: 'organization' }, member_count: 1 }, copy, fill }), '1 persona');
});

test('names joined as a person writes them', () => {
  assert.equal(namesText(['Finanzas'], 'y'), 'Finanzas');
  assert.equal(namesText(['Finanzas', 'Legal'], 'y'), 'Finanzas y Legal');
  assert.equal(namesText(['A', 'B', 'C'], 'y'), 'A, B y C');
});

test('the access rows: groups, then people added by name, then whoever waits for the key', () => {
  const rows = accessRowsOf({
    grants: [{ kind: 'team', id: 'team-finance', access_level: 'edit' }],
    members: [
      { user_id: 'diego', access_level: 'use', grant: null },
      { user_id: 'laura', access_level: 'manage', grant: null },
      { user_id: 'sara', access_level: 'edit', grant: { kind: 'team', id: 'team-finance' } },
    ],
    pending: [{ user_id: 'camila', access_level: 'edit', grant: { kind: 'team', id: 'team-finance' } }],
  });

  assert.deepEqual(
    rows.map((row) => [row.key, row.level, Boolean(row.isPending), Boolean(row.via)]),
    [
      ['grant-team-team-finance', 'edit', false, false],
      ['member-diego', 'use', false, false],
      ['member-laura', 'manage', false, false],
      ['pending-camila', 'edit', true, true],
    ],
  );
});

test('only «Usar» cannot write items; a level the server does not name is «Usar y editar»', () => {
  assert.equal(canEditAt(ACCESS_LEVELS.use), false);
  assert.equal(canEditAt(ACCESS_LEVELS.edit), true);
  assert.equal(canEditAt(ACCESS_LEVELS.manage), true);
  assert.equal(canEditAt(undefined), true);
});

test('the tabs count by kind: a password with a seed stays under Contraseñas', () => {
  const entries = [
    { content: { kind: 'password', totp: { secret: 'JBSWY3DPEHPK3PXP' } } },
    { content: { kind: 'password' } },
    { content: { kind: 'code', totp: { secret: 'JBSWY3DPEHPK3PXP' } } },
    { content: { kind: 'note' } },
  ];

  assert.deepEqual(tabCountsOf(entries), { all: 4, passwords: 2, notes: 1, codes: 1 });
  assert.equal(entriesOfTab(entries, ITEM_TABS.codes).length, 1);
});

test('the activity: newest first, item names only when decrypted, unknown operations left out', () => {
  const rows = activityRowsOf({
    activity: [
      {
        id: '1',
        occurred_at: '2026-12-01T10:00:00Z',
        operation: 'vault.create',
        actor: { user_id: 'a' },
        target: { type: 'vault', id: 'v' },
      },
      {
        id: '2',
        occurred_at: '2026-12-03T10:00:00Z',
        operation: 'item.update',
        actor: { user_id: 'b' },
        target: { type: 'item', id: 'i1' },
        device: 'ua',
        country: 'CO',
      },
      {
        id: '3',
        occurred_at: '2026-12-04T10:00:00Z',
        operation: 'item.unknown',
        actor: { user_id: 'b' },
        target: { type: 'item', id: 'i1' },
      },
      {
        id: '4',
        occurred_at: '2026-12-02T10:00:00Z',
        operation: 'item.delete',
        actor: { user_id: 'b' },
        target: { type: 'item', id: 'i2' },
      },
    ],
    itemNames: new Map([['i1', 'Banco']]),
    describeWhere: (entry) => (entry.country ? `Chrome, ${entry.country}` : ''),
  });

  assert.deepEqual(
    rows.map((row) => [row.id, row.action, row.itemName, row.where]),
    [
      ['2', 'item_changed', 'Banco', 'Chrome, CO'],
      ['4', 'item_deleted', '', ''],
      ['1', 'created', '', ''],
    ],
  );
});

test('what a device reported reads with the part of the item it used', () => {
  assert.equal(activityActionOf({ operation: 'item.copied', field: 'password' }), 'copied_password');
  assert.equal(activityActionOf({ operation: 'item.shown', field: 'code' }), 'shown_code');
  assert.equal(activityActionOf({ operation: 'item.filled', field: 'password' }), 'filled');
  assert.equal(activityActionOf({ operation: 'grant.remove' }), 'access_removed');
});

test('every operation of the activity has its words in both languages', () => {
  const fields = ['password', 'code', 'note', 'username'];
  const actions = Object.keys(ACTIVITY_OPERATIONS).flatMap((operation) =>
    fields.map((field) => activityActionOf({ operation, field })),
  );

  [...new Set(actions)].forEach((action) => {
    assert.ok(VAULT_COPY.en.record.actions[action], action);
    assert.ok(VAULT_COPY.es.record.actions[action], action);
  });
});

test('moments of the services are read from ISO text, seconds, milliseconds and { timestamp }', () => {
  assert.equal(millisecondsOf('2026-12-01T00:00:00.000Z'), Date.UTC(2026, 11, 1));
  assert.equal(millisecondsOf(1764547200), 1764547200000);
  assert.equal(millisecondsOf({ timestamp: 1764547200000 }), 1764547200000);
});

test('approving in veripass.me comes first among the methods of the second step, and only when offered', () => {
  assert.deepEqual(
    secondMethodsOf([{ method: 'authenticator' }, { method: 'approval' }, { method: 'email_code' }]).map((entry) => entry.method),
    ['approval', 'authenticator', 'email_code'],
  );
  assert.deepEqual(
    secondMethodsOf([{ method: 'authenticator' }, { method: 'email_code' }]).map((entry) => entry.method),
    ['authenticator', 'email_code'],
  );
});

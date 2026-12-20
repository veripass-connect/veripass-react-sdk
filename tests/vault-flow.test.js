import { test } from 'node:test';
import assert from 'node:assert/strict';

import { secondMethodsOf } from '../src/components/auth/access/shared/access-flow.js';
import { fill } from '../src/components/auth/access/shared/access.copy.js';
import {
  ACTIVITY_OPERATIONS,
  VAULT_KINDS,
  accessSummaryOf,
  activityRowsOf,
  kindOf,
  millisecondsOf,
  remainingMembersOf,
} from '../src/components/vault/shared/vault-flow.js';
import { VAULT_COPY } from '../src/components/vault/shared/vault.copy.js';

const copy = VAULT_COPY.es.organization;

test('the kind of a vault is read from the object the server sends or from its name', () => {
  assert.equal(kindOf({ kind: { id: 'k1', name: 'team', title: 'Team' } }), VAULT_KINDS.team);
  assert.equal(kindOf({ kind: 'personal' }), VAULT_KINDS.personal);
  assert.equal(kindOf(null), '');
});

test('who has access: a team vault names its team, any other counts its people', () => {
  assert.equal(
    accessSummaryOf({ vault: { kind: { name: 'team' }, member_count: 12 }, teamName: 'Finanzas', copy, fill }),
    'Equipo Finanzas, 12 personas',
  );
  assert.equal(
    accessSummaryOf({ vault: { kind: { name: 'team' }, member_count: 1 }, teamName: 'Legal', copy, fill }),
    'Equipo Legal, 1 persona',
  );
  assert.equal(accessSummaryOf({ vault: { kind: { name: 'organization' }, member_count: 3 }, copy, fill }), '3 personas');
  assert.equal(accessSummaryOf({ vault: { kind: { name: 'organization' }, member_count: 1 }, copy, fill }), '1 persona');
});

test('removing a member keeps everyone else', () => {
  const members = [{ user_id: 'a' }, { user_id: 'b' }, { user_id: 'c' }];

  assert.deepEqual(
    remainingMembersOf({ members, removedUserId: 'b' }).map((member) => member.user_id),
    ['a', 'c'],
  );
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
        operation: 'item.read',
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
  assert.equal(Object.keys(ACTIVITY_OPERATIONS).length, 8);
});

test('every operation of the activity has its words in both languages', () => {
  Object.values(ACTIVITY_OPERATIONS).forEach((action) => {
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

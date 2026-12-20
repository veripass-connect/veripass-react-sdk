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
  nameOf,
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

test('a count mark picks the words for one or for any other number', () => {
  const text = 'encrypts {items|the item|the # items} again for {people|the person who stays|the # people who stay}.';

  assert.equal(fill(text, { items: 1, people: 1 }), 'encrypts the item again for the person who stays.');
  assert.equal(fill(text, { items: 9, people: 12 }), 'encrypts the 9 items again for the 12 people who stay.');
  assert.equal(fill(text, { items: '1', people: 0 }), 'encrypts the item again for the 0 people who stay.');
  assert.equal(fill('Hello {name}', { name: 'Laura' }), 'Hello Laura');
});

const COUNT_NAMES = ['count', 'items', 'people', 'seconds', 'minutes', 'done', 'total', 'length', 'others'];
const NUMBER_WORDS =
  /(^|[^\d:])1 (items|people|seconds|minutes|characters|words|vaults|elementos|personas|segundos|minutos|caracteres|palabras|bóvedas)\b|\b(the|los|las) 1\b/;

/** Every text of a copy tree with its path. */
const textsOf = (node, path = []) =>
  typeof node === 'string'
    ? [{ path: path.join('.'), text: node, parent: null }]
    : Object.entries(node || {}).flatMap(([key, value]) =>
        textsOf(value, [...path, key]).map((entry) => ({ ...entry, parent: entry.parent || node, key: entry.key || key })),
      );

test('no vault text says «1 items» or «los 1»: every count agrees with one', () => {
  ['en', 'es'].forEach((locale) => {
    const wrong = textsOf(VAULT_COPY[locale])
      .filter(({ key, parent }) => !['One', 'OneWord'].some((suffix) => typeof parent?.[`${key}${suffix}`] === 'string'))
      .map(({ path, text }) => {
        const values = Object.fromEntries(COUNT_NAMES.map((name) => [name, 1]));

        return { path, filled: fill(text, values) };
      })
      .filter(({ filled }) => NUMBER_WORDS.test(filled));

    assert.deepEqual(wrong, [], locale);
  });
});

test('the removal and its result agree with one item and one person', () => {
  const values = { items: 1, people: 1, name: 'Diego Mora', done: 1, total: 1 };

  assert.equal(
    fill(VAULT_COPY.en.remove.warn, values).includes('encrypts the item again and delivers the new key to the person who stays'),
    true,
  );
  assert.equal(
    fill(VAULT_COPY.es.remove.warn, values).includes(
      'vuelve a cifrar el elemento y entrega la llave nueva a la persona que queda',
    ),
    true,
  );
  assert.equal(
    fill(VAULT_COPY.en.remove.rotated, values),
    'Diego Mora no longer has access. The vault has a new key and the person who stays has it.',
  );
  assert.equal(
    fill(VAULT_COPY.es.remove.rotated, values),
    'Diego Mora ya no tiene acceso. La bóveda tiene llave nueva y la tiene la persona que queda.',
  );
  assert.equal(fill(VAULT_COPY.es.remove.warn, { items: 9, people: 12 }).includes('los 9 elementos'), true);
});

test('activity reads the item and the person the server names (vault_item, vault_member)', () => {
  const rows = activityRowsOf({
    activity: [
      {
        id: 'a1',
        occurred_at: 3000,
        reported_by: 'service',
        operation: 'item.create',
        actor: { user_id: 'laura' },
        target: { type: 'vault_item', id: 'vit-1', vault_id: 'vlt-1' },
      },
      {
        id: 'a2',
        occurred_at: 2000,
        reported_by: 'device',
        operation: 'item.shown',
        action: { id: 1, name: 'shown', title: 'Shown' },
        field: { id: 2, name: 'code', title: 'Six-digit code' },
        surface: { id: 3, name: 'extension', title: 'Browser extension' },
        actor: { user_id: 'diego' },
        target: { type: 'vault_item', id: 'vit-1', vault_id: 'vlt-1' },
      },
      {
        id: 'a3',
        occurred_at: 1000,
        reported_by: 'service',
        operation: 'member.add',
        actor: { user_id: 'laura' },
        target: { type: 'vault_member', id: 'diego', vault_id: 'vlt-1' },
      },
    ],
    itemNames: new Map([['vit-1', 'Portal de la DIAN']]),
  });

  assert.deepEqual(
    rows.map((row) => [row.action, row.itemId, row.itemName, row.subjectId]),
    [
      ['item_added', 'vit-1', 'Portal de la DIAN', ''],
      ['shown_code', 'vit-1', 'Portal de la DIAN', ''],
      ['access_added_person', '', '', 'diego'],
    ],
  );
  assert.equal(nameOf({ id: 3, name: 'extension' }), 'extension');
  assert.equal(nameOf('portal'), 'portal');
  assert.equal(nameOf(null), '');
});

test('a name that ends in a full stop does not double the stop of the sentence', () => {
  const organization = 'Laboratorio S.A.S.';

  assert.equal(fill(VAULT_COPY.es.organization.lead, { organization }).includes('Laboratorio S.A.S. Se cifran'), true);
  assert.equal(fill(VAULT_COPY.en.organization.lead, { organization }).includes('Laboratorio S.A.S. share.'), true);
  assert.equal(fill(VAULT_COPY.es.record.lead, { who: organization, items: '6 elementos' }), 'Laboratorio S.A.S. 6 elementos');
  assert.equal(fill('«{name}.»', { name: organization }), '«Laboratorio S.A.S.»');
  assert.equal(fill('Wait...', {}), 'Wait...');
});

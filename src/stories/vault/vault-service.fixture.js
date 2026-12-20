import {
  DEFAULT_ALGORITHMS,
  createVaultIdentity,
  newSymmetricKey,
  sealItem,
  sealVaultKey,
  sealerOf,
  writeValue,
} from '@/utils/vault-crypto';
import { securityServicesOf } from '../security/account/security-service.fixture';

/** The phrase and the kit of the person of the stories. Stories only: never a real secret. */
export const STORY_PHRASE = 'river candle orbit maple';
export const STORY_RECOVERY = 'ABCD-EFGH-JKMN-PQRS-TVWX-YZ23';
export const ME = 'usr-laura';
export const ORGANIZATION = 'org-acme';

const DAY = 86400000;
const ok = (result) => ({ success: true, status: 200, result });
const fail = (status) => ({ success: false, status, result: null });
const kindOf = (name) => ({ id: `kind-${name}`, name, title: name });
const nextId = (store, prefix) => `${prefix}${String((store.sequence += 1)).padStart(6, '0')}`;
const pause = (ms = 120) => new Promise((resolve) => setTimeout(resolve, ms));

const PEOPLE = [
  { veripass_identity: ME, first_name: 'Laura', last_name: 'Gómez', email: 'laura.gomez@acme.co' },
  { veripass_identity: 'usr-diego', first_name: 'Diego', last_name: 'Ramírez', email: 'diego.ramirez@acme.co' },
  { veripass_identity: 'usr-sara', first_name: 'Sara', last_name: 'Ortiz', email: 'sara.ortiz@acme.co' },
  { veripass_identity: 'usr-ana', first_name: 'Ana', last_name: 'Ruiz', email: 'ana.ruiz@acme.co' },
];
const TEAMS = [
  { id: 'team-finance', name: 'Finanzas', status: { name: 'active' } },
  { id: 'team-legal', name: 'Legal', status: { name: 'active' } },
];
const MEMBERSHIPS = [
  { id: 'm-1', team_id: 'team-finance', user_id: ME },
  { id: 'm-2', team_id: 'team-finance', user_id: 'usr-diego' },
  { id: 'm-3', team_id: 'team-finance', user_id: 'usr-sara' },
  { id: 'm-4', team_id: 'team-legal', user_id: 'usr-ana' },
  { id: 'm-5', team_id: 'team-legal', user_id: 'usr-diego' },
];

const PERSONAL_ITEMS = [
  { kind: 'password', name: 'Banco Andino', username: 'laura.gomez', password: 'Andino-2026', sites: ['bancoandino.com'] },
  { kind: 'password', name: 'Correo de Acme', username: 'laura.gomez@acme.co', password: 'Andino-2026', sites: ['mail.acme.co'] },
  { kind: 'note', name: 'Wifi de la casa', text: 'Red: Gomez-5G\nClave: luz de la tarde 44' },
  {
    kind: 'password',
    name: 'Proveedor de nómina',
    username: 'nomina@acme.co',
    password: 'tP7#qL2v!xR9m@cW',
    sites: ['nominaplus.co'],
    totp: { secret: 'JBSWY3DPEHPK3PXP', digits: 6, period: 30, algorithm: 'SHA1' },
  },
];
const TEAM_ITEMS = [
  {
    kind: 'password',
    name: 'Portal del banco (empresa)',
    username: 'finanzas@acme.co',
    password: 'Fz!8w2Qp#Lm5',
    sites: ['empresas.bancoandino.com'],
  },
  {
    kind: 'password',
    name: 'Facturación electrónica',
    username: 'facturas@acme.co',
    password: 'Fe-77-acme-2026',
    sites: ['facturacion.gov.co'],
  },
];

/** A public key for a colleague: only the public half is kept, as the server keeps it. */
async function publicKeyOfColleague() {
  const pair = await sealerOf(DEFAULT_ALGORITHMS.sealer).generateKeyPair();

  return writeValue({ alg: DEFAULT_ALGORITHMS.sealer, kid: '1', data: pair.publicKey });
}

async function sealAll({ store, vaultId, key, keyVersion, contents }) {
  for (const content of contents) {
    const sealed = await sealItem({
      vaultKey: key,
      keyVersion,
      vaultId,
      content: { ...content, created_at: new Date(Date.now() - 20 * DAY).toISOString() },
    });
    const id = nextId(store, 'vit');

    store.items.set(id, {
      id,
      vault_id: vaultId,
      ...sealed,
      revision: 1,
      created: Date.now() - 20 * DAY,
      modified: Date.now() - 2 * DAY,
    });
  }
}

async function addVault({ store, name, kind, teamId = '', members, contents = [] }) {
  const id = nextId(store, 'vlt');
  const key = newSymmetricKey();

  store.vaults.set(id, {
    id,
    created: Date.now() - 40 * DAY,
    modified: Date.now() - DAY,
    status: { name: 'active' },
    kind: kindOf(kind),
    organization_id: kind === 'personal' ? '' : ORGANIZATION,
    team_id: teamId,
    owner_user_id: members[0],
    name,
    key_version: 1,
    is_rotating: false,
    rotated_at: null,
  });
  store.envelopes.set(id, new Map());

  for (const userId of members) {
    store.envelopes.get(id).set(userId, {
      user_id: userId,
      key_version: 1,
      envelope: await sealVaultKey({ vaultKey: key, publicKey: store.publicKeys.get(userId), keyVersion: 1 }),
      created: Date.now() - 30 * DAY,
    });
  }

  await sealAll({ store, vaultId: id, key, keyVersion: 1, contents });
  store.activity.set(id, [
    {
      id: `act-${id}-1`,
      occurred_at: Date.now() - 40 * DAY,
      outcome: 'success',
      actor: { user_id: members[0] },
      operation: 'vault.create',
      target: { type: 'vault', id },
      device: 'Mozilla/5.0 (Macintosh) Chrome/131.0',
      country: 'CO',
    },
    ...[...store.items.values()]
      .filter((item) => item.vault_id === id)
      .map((item, index) => ({
        id: `act-${item.id}`,
        occurred_at: Date.now() - (index + 1) * 3600000,
        outcome: 'success',
        actor: { user_id: members[index % members.length] },
        operation: 'item.update',
        target: { type: 'item', id: item.id },
        device: 'Mozilla/5.0 (Windows NT 10.0) Edg/131.0',
        country: 'CO',
      })),
  ]);

  return id;
}

/**
 * The vault services over an in-memory store with real encryption.
 * @param {Object} [scenario]
 * @param {'locked'|'none'|'empty'|'failed'|'unsupported'} [scenario.personal='locked']
 * @param {'member'|'empty'|'failed'|'refused'} [scenario.organization='member']
 */
export async function vaultServicesOf({ personal = 'locked', organization = 'member', isAdministrator = true } = {}) {
  const store = {
    sequence: 0,
    keys: null,
    vaults: new Map(),
    envelopes: new Map(),
    items: new Map(),
    activity: new Map(),
    publicKeys: new Map(),
  };
  const security = securityServicesOf({ isProofFresh: true });

  store.publicKeys.set('usr-diego', await publicKeyOfColleague());
  store.publicKeys.set('usr-sara', await publicKeyOfColleague());

  if (personal !== 'none') {
    const made = await createVaultIdentity({ phrase: STORY_PHRASE, recoveryKey: STORY_RECOVERY });

    store.keys = { ...made.record, user_id: ME, created: Date.now() - 60 * DAY };
    store.publicKeys.set(ME, made.record.public_key);
    await addVault({ store, name: '', kind: 'personal', members: [ME], contents: personal === 'empty' ? [] : PERSONAL_ITEMS });
  }

  if (store.keys && organization === 'member') {
    await addVault({
      store,
      name: 'Finanzas',
      kind: 'team',
      teamId: 'team-finance',
      members: [ME, 'usr-diego', 'usr-sara'],
      contents: TEAM_ITEMS,
    });
    await addVault({ store, name: 'Legal', kind: 'organization', members: ['usr-diego'], contents: [] });
  }

  const envelopeOf = (vaultId, userId = ME) => store.envelopes.get(vaultId)?.get(userId) || null;
  const viewOf = (vault) => ({
    ...vault,
    member_count: store.envelopes.get(vault.id)?.size || 0,
    is_member: Boolean(envelopeOf(vault.id)),
  });
  const itemsOf = (vaultId) => [...store.items.values()].filter((item) => item.vault_id === vaultId && !item.deleted);

  const vaultKeyService = {
    get: async ({ queryselector, user_id: userId }) => {
      await pause();

      if (personal === 'failed') {
        return fail(500);
      }

      if (queryselector === 'public') {
        return store.publicKeys.has(userId)
          ? ok({ user_id: userId, public_key: store.publicKeys.get(userId), format_version: 1 })
          : fail(404);
      }

      return store.keys ? ok(store.keys) : fail(404);
    },
    getPublic: ({ user_id: userId }) => vaultKeyService.get({ queryselector: 'public', user_id: userId }),
    create: async (payload) => {
      await pause();
      store.keys = { ...payload, user_id: ME, created: Date.now() };
      store.publicKeys.set(ME, payload.public_key);

      return ok(store.keys);
    },
    update: async (payload) => {
      await pause();
      store.keys = { ...store.keys, ...payload, rotated_at: Date.now() };

      return ok(store.keys);
    },
  };

  const vaultService = {
    get: async ({ queryselector, search, vault_id: vaultId }) => {
      await pause();

      const readers = {
        mine: () =>
          ok({
            items: [...store.vaults.values()]
              .filter((vault) => envelopeOf(vault.id))
              .map((vault) => ({ ...vault, envelope: envelopeOf(vault.id).envelope })),
          }),
        'organization-id': () => {
          if (organization === 'failed') {
            return fail(500);
          }

          if (organization === 'refused') {
            return fail(403);
          }

          const items = [...store.vaults.values()].filter((vault) => vault.organization_id === search).map(viewOf);

          return ok({ items, is_administrator: isAdministrator });
        },
        members: () =>
          ok({
            items: [...(store.envelopes.get(vaultId)?.values() || [])].map(
              ({ user_id: userId, key_version: keyVersion, created }) => ({ user_id: userId, key_version: keyVersion, created }),
            ),
            key_version: store.vaults.get(vaultId)?.key_version,
          }),
        envelope: () => (envelopeOf(vaultId) ? ok({ vault_id: vaultId, user_id: ME, ...envelopeOf(vaultId) }) : fail(404)),
        activity: () => ok({ items: store.activity.get(vaultId) || [] }),
      };

      return (readers[queryselector] || (() => fail(400)))();
    },
    create: async ({ kind, envelope, team_id: teamId = '', name = '' }) => {
      await pause();

      const id = nextId(store, 'vlt');
      const vault = {
        id,
        created: Date.now(),
        modified: Date.now(),
        status: { name: 'active' },
        kind: kindOf(kind),
        organization_id: kind === 'personal' ? '' : ORGANIZATION,
        team_id: teamId,
        owner_user_id: ME,
        name,
        key_version: 1,
        is_rotating: false,
        rotated_at: null,
      };

      store.vaults.set(id, vault);
      store.envelopes.set(id, new Map([[ME, { user_id: ME, key_version: 1, envelope, created: Date.now() }]]));
      store.activity.set(id, [
        {
          id: `act-${id}`,
          occurred_at: Date.now(),
          outcome: 'success',
          actor: { user_id: ME },
          operation: 'vault.create',
          target: { type: 'vault', id },
          device: navigator.userAgent,
          country: 'CO',
        },
      ]);

      return ok({ ...vault, envelope });
    },
    update: async ({ id, name }) => {
      await pause();
      store.vaults.set(id, { ...store.vaults.get(id), name, modified: Date.now() });

      return ok(store.vaults.get(id));
    },
    addMember: async ({ id, user_id: userId, key_version: keyVersion, envelope }) => {
      await pause();
      store.envelopes.get(id).set(userId, { user_id: userId, key_version: keyVersion, envelope, created: Date.now() });

      return ok({ vault_id: id, user_id: userId, key_version: keyVersion });
    },
    rotate: async ({ vault_id: vaultId, to_key_version: toVersion, envelopes, removed_user_ids: removed, items }) => {
      await pause(400);

      const kept = new Map(
        envelopes.map(({ user_id: userId, envelope }) => [
          userId,
          { user_id: userId, key_version: toVersion, envelope, created: Date.now() },
        ]),
      );

      store.envelopes.set(vaultId, kept);
      items.forEach(({ id, item_key_wrapped: wrapped }) => {
        const item = store.items.get(id);

        store.items.set(id, { ...item, item_key_wrapped: wrapped, key_version: toVersion, revision: item.revision + 1 });
      });
      store.vaults.set(vaultId, { ...store.vaults.get(vaultId), key_version: toVersion, rotated_at: Date.now() });

      return ok({ id: vaultId, key_version: toVersion, members: kept.size, removed: removed.length, items: items.length });
    },
  };

  const vaultItemService = {
    get: async ({ search }) => {
      await pause();

      const items = itemsOf(search);

      return ok({ items, totalItems: items.length, key_version: store.vaults.get(search)?.key_version });
    },
    create: async ({ vault_id: vaultId, ...sealed }) => {
      await pause(60);

      const id = nextId(store, 'vit');
      const item = { id, vault_id: vaultId, ...sealed, revision: 1, created: Date.now(), modified: Date.now() };

      store.items.set(id, item);

      return ok(item);
    },
    update: async ({ id, revision, ...sealed }) => {
      await pause();

      const item = store.items.get(id);

      if (!item || item.revision !== revision) {
        return fail(409);
      }

      store.items.set(id, { ...item, ...sealed, revision: revision + 1, modified: Date.now() });

      return ok(store.items.get(id));
    },
    delete: async ({ id }) => {
      await pause();
      store.items.set(id, { ...store.items.get(id), deleted: true });

      return ok({ id });
    },
  };

  return {
    ...security,
    vaultKeyService,
    vaultService,
    vaultItemService,
    teamManagementService: { getByParameters: async () => ok({ items: TEAMS }) },
    teamUserMembershipService: { getByParameters: async () => ok({ items: MEMBERSHIPS }) },
    userManagementService: { getByParameters: async () => ok({ items: PEOPLE }) },
    vaultPlatform: {
      detectVaultSupport: async () =>
        personal === 'unsupported' ? { isSupported: false, missing: ['webassembly'] } : { isSupported: true, missing: [] },
      evaluatePasskeyPrf: async () => ({ success: false, reason: 'unsupported' }),
      isPasskeyUnlockSupported: async () => false,
    },
  };
}

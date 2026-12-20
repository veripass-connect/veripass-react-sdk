import {
  DEFAULT_ALGORITHMS,
  createVaultIdentity,
  newSymmetricKey,
  sealItem,
  sealVaultKey,
  sealerOf,
  wrapIdentityForPasskey,
  writeValue,
} from '@/utils/vault-crypto';
import { securityServicesOf } from '../security/account/security-service.fixture';

/** The phrase and the kit of the person of the stories. Stories only: never a real secret. */
export const STORY_PHRASE = 'river candle orbit maple';
export const STORY_RECOVERY = 'ABCD-EFGH-JKMN-PQRS-TVWX-YZ23';
export const ME = 'usr-laura';
export const ORGANIZATION = 'org-acme';

const DAY = 86400000;
const MINUTE = 60000;
const LONG = 10 * MINUTE;
const ok = (result) => ({ success: true, status: 200, result });
const fail = (status) => ({ success: false, status, result: null });
const kindOf = (name) => ({ id: `kind-${name}`, name, title: name });
const nextId = (store, prefix) => `${prefix}${String((store.sequence += 1)).padStart(6, '0')}`;
const pause = (ms = 120) => new Promise((resolve) => setTimeout(resolve, ms));
const at = (text) => new Date(text).getTime();
const todayAt = (hours, minutes) => new Date().setHours(hours, minutes, 0, 0);

const UA = Object.freeze({
  mac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
  windows: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
  edge: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 Edg/131.0',
  android: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36',
});

/* -----------------------------------------------------
 * People and teams of Acme S.A.S. (invented)
 * ----------------------------------------------------- */

const FIRST = [
  'Andrés',
  'Paula',
  'Julián',
  'Marta',
  'Felipe',
  'Natalia',
  'Tomás',
  'Valentina',
  'Mateo',
  'Lucía',
  'Santiago',
  'Isabel',
  'Daniel',
  'Carolina',
  'Esteban',
  'Juliana',
  'Ricardo',
  'Mónica',
];
const LAST = [
  'Castro',
  'Ríos',
  'Pérez',
  'León',
  'Vargas',
  'Silva',
  'Herrera',
  'Cruz',
  'Díaz',
  'Moreno',
  'Rojas',
  'Suárez',
  'Torres',
  'Jiménez',
  'Salazar',
];
const named = (id, first, last) => ({
  veripass_identity: id,
  first_name: first,
  last_name: last,
  email: `${first}.${last}@acme.co`.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''),
});
const FIXED_PEOPLE = [
  named(ME, 'Laura', 'Rojas'),
  named('usr-diego', 'Diego', 'Mora'),
  named('usr-camila', 'Camila', 'Gómez'),
  named('usr-sara', 'Sara', 'Peña'),
];
const PEOPLE = [
  ...FIXED_PEOPLE,
  ...Array.from({ length: 86 - FIXED_PEOPLE.length }, (unused, index) =>
    named(`usr-${String(index + 1).padStart(3, '0')}`, FIRST[index % FIRST.length], LAST[(index * 7 + 3) % LAST.length]),
  ),
];
const generated = PEOPLE.slice(FIXED_PEOPLE.length).map((person) => person.veripass_identity);
const FINANCE = ['usr-camila', 'usr-sara', ...generated.slice(0, 10)];
const OPERATIONS = generated.slice(10, 41);
const LEGAL = ['usr-diego', ...generated.slice(41, 44)];
const TEAMS = [
  { id: 'team-finance', name: 'Finanzas', status: { name: 'active' } },
  { id: 'team-operations', name: 'Operaciones', status: { name: 'active' } },
  { id: 'team-legal', name: 'Legal', status: { name: 'active' } },
];
const membershipsOf = (teamId, userIds) =>
  userIds.map((userId) => ({ id: `m-${teamId}-${userId}`, team_id: teamId, user_id: userId }));
/** Who does not have a vault in veripass.me yet: the key cannot reach her until she creates it. */
const WITHOUT_KEYS = new Set(['usr-camila']);

/* -----------------------------------------------------
 * The personal vault: 24 items, in the order of the boards (last changed first)
 * ----------------------------------------------------- */

const TOTP = (secret) => ({ secret, digits: 6, period: 30, algorithm: 'SHA1' });
const password = (name, username, secret, site, changed, extra = {}) => ({
  kind: 'password',
  name,
  username,
  password: secret,
  sites: [site],
  created_at: '2026-03-02T15:00:00.000Z',
  changed_at: changed,
  ...extra,
});
const PERSONAL_ITEMS = [
  password('Banco Andino, empresas', 'laura.gomez@acme.co', 'tP7#qL2v!xR9m@cW', 'bancoandino.com', '2026-12-02T15:00:00.000Z', {
    sites: ['bancoandino.com', 'empresas.bancoandino.com'],
    totp: TOTP('JBSWY3DPEHPK3PXP'),
    notes: 'Token físico en el cajón de tesorería',
    created_at: '2026-05-04T15:00:00.000Z',
  }),
  {
    kind: 'code',
    name: 'GitHub',
    username: 'lauragomez',
    sites: ['github.com'],
    totp: TOTP('KRSXG5CTMVRXEZLU'),
    created_at: '2026-04-11T15:00:00.000Z',
    changed_at: '2026-11-30T15:00:00.000Z',
  },
  password('Correo de Acme', 'laura.gomez@acme.co', 'Acme-Nomina-2026!', 'mail.acme.co', '2026-11-28T15:00:00.000Z'),
  password('Nómina Plus', 'lgomez', 'Acme-Nomina-2026!', 'app.nominaplus.co', '2026-11-25T15:00:00.000Z'),
  {
    kind: 'note',
    name: 'Wifi de la oficina',
    text: 'Red: Acme-Oficina\nClave: Luz-de-la-tarde-44\nPedirla a sistemas si cambia el router.',
    created_at: '2026-02-20T15:00:00.000Z',
    changed_at: '2026-11-11T15:00:00.000Z',
  },
  {
    kind: 'code',
    name: 'Consola de la nube',
    username: 'laura.gomez',
    sites: ['console.nubeandina.co'],
    totp: TOTP('MFRGGZDFMZTWQ2LK'),
    created_at: '2026-03-15T15:00:00.000Z',
    changed_at: '2026-11-08T15:00:00.000Z',
  },
  password('Aerolínea Cóndor', 'laura.gomez@correo.co', 'condor123', 'vuelacondor.com', '2026-11-05T15:00:00.000Z'),
  {
    kind: 'note',
    name: 'Router de la casa',
    text: 'Red: Casa-Gomez-5G\nClave: Patio-con-limonero-81',
    created_at: '2026-01-10T15:00:00.000Z',
    changed_at: '2026-11-01T15:00:00.000Z',
  },
  password('Mercado en línea', 'laura.gomez@correo.co', 'Wm4!rT8#kZ2pQ6vx', 'mercadoya.co', '2026-10-28T15:00:00.000Z'),
  {
    kind: 'code',
    name: 'Correo personal',
    username: 'laura.gomez@correo.co',
    sites: ['correo.co'],
    totp: TOTP('ONSWG4TFOQYTEMZU'),
    created_at: '2026-02-01T15:00:00.000Z',
    changed_at: '2026-10-25T15:00:00.000Z',
  },
  password('Portal de impuestos', 'laura.gomez', 'Hd3$vN9!qW5zL2pe', 'impuestos.gov.co', '2026-10-20T15:00:00.000Z'),
  password('Seguro de salud', 'laura.gomez@correo.co', 'Ys7@bK4#mR8tF1wq', 'saludtotal.co', '2026-10-14T15:00:00.000Z'),
  password('Telefonía móvil', '3105550142', 'Pq2!xC6$hJ9nV4rt', 'movilandina.co', '2026-10-09T15:00:00.000Z'),
  password('Energía del hogar', 'laura.gomez@correo.co', 'Gt8#wE3!zM6kB2ys', 'energiadelvalle.co', '2026-10-02T15:00:00.000Z'),
  password('Plataforma de cursos', 'laura.gomez@acme.co', 'Rn5$qA9@vX2mH7tc', 'aprendeya.co', '2026-09-27T15:00:00.000Z'),
  password('Agencia de viajes', 'laura.gomez@correo.co', 'Lc4!pZ8#tW1kQ6vn', 'viajesdelsur.co', '2026-09-18T15:00:00.000Z'),
  password('Gimnasio Activo', 'lgomez', 'Fv9@mT3$xR7bK2wp', 'gimnasioactivo.co', '2026-09-10T15:00:00.000Z'),
  password('Música en línea', 'laura.gomez@correo.co', 'Jk6#zB2!qN8tV4mx', 'sonarmusica.co', '2026-08-30T15:00:00.000Z'),
  password('Librería Central', 'laura.gomez@correo.co', 'Ux3$wH7@pL9kD5rz', 'libreriacentral.co', '2026-08-21T15:00:00.000Z'),
  password('Banco personal', 'laura.gomez', 'Bq8!tM4#vZ6xC1nw', 'bancodelvalle.co', '2026-08-12T15:00:00.000Z'),
  password('Fondo de pensiones', 'laura.gomez@acme.co', 'Wd2@kR9$mQ5tH8pv', 'fondoporvenir.co', '2026-07-30T15:00:00.000Z'),
  password('Notaría digital', 'laura.gomez@acme.co', 'Ze7#nV3!xP1bT6qk', 'notariadigital.co', '2026-07-14T15:00:00.000Z'),
  password('Parqueadero del edificio', 'apto-1204', 'Cm5$qW8@tK2zR9vh', 'parqueaderoseguro.co', '2026-06-26T15:00:00.000Z'),
  {
    kind: 'note',
    name: 'Códigos de respaldo del correo',
    text: 'Códigos: 4821-0937, 7715-2048, 3390-6612',
    created_at: '2026-05-20T15:00:00.000Z',
    changed_at: '2026-06-02T15:00:00.000Z',
  },
];

/* -----------------------------------------------------
 * Proveedores de pago: the shared vault the record boards open
 * ----------------------------------------------------- */

const SHARED_ITEMS = [
  password(
    'Banco Andino, empresas',
    'tesoreria@acme.co',
    'Fz!8w2Qp#Lm5vR7x',
    'empresas.bancoandino.com',
    '2026-12-14T15:00:00.000Z',
  ),
  password('Pasarela Pagos Ya', 'finanzas@acme.co', 'Py4$kD9!mW2tQ7zc', 'pagosya.co', '2026-12-12T15:00:00.000Z'),
  {
    kind: 'code',
    name: 'Banco Andino, token',
    username: 'tesoreria@acme.co',
    sites: ['empresas.bancoandino.com'],
    totp: TOTP('GEZDGNBVGY3TQOJQ'),
    created_at: '2026-05-02T15:00:00.000Z',
    changed_at: '2026-12-10T15:00:00.000Z',
  },
  password('Portal de la DIAN', '900123456', 'Dn6#vT3@xK8pW1qm', 'muisca.dian.gov.co', '2026-12-08T15:00:00.000Z'),
  {
    kind: 'note',
    name: 'Respuestas de seguridad del banco',
    text: 'Primera mascota: Lupe\nCiudad de la oficina: Cali',
    created_at: '2026-05-02T15:00:00.000Z',
    changed_at: '2026-12-05T15:00:00.000Z',
  },
  password('Facturación electrónica', 'facturas@acme.co', 'Fe9!qZ4#wR7mT2kx', 'facturacion.gov.co', '2026-11-30T15:00:00.000Z'),
  password(
    'Banco del Sur, empresas',
    'tesoreria@acme.co',
    'Bs3@pM8$vK5tW1zq',
    'empresas.bancodelsur.co',
    '2026-11-22T15:00:00.000Z',
  ),
  password('Cobros internacionales', 'finanzas@acme.co', 'Ci7#xT2!mQ9kV4rw', 'cobrosglobal.com', '2026-11-12T15:00:00.000Z'),
  password(
    'Pasarela Pagos Ya, pruebas',
    'finanzas@acme.co',
    'Pp5$wK8@zR3tM6qv',
    'sandbox.pagosya.co',
    '2026-11-03T15:00:00.000Z',
  ),
];

/** A public key for a colleague: only the public half is kept, as the server keeps it. */
async function publicKeyOfColleague() {
  const pair = await sealerOf(DEFAULT_ALGORITHMS.sealer).generateKeyPair();

  return writeValue({ alg: DEFAULT_ALGORITHMS.sealer, kid: '1', data: pair.publicKey });
}

async function sealAll({ store, vaultId, key, keyVersion, contents }) {
  const ids = [];

  for (const content of contents) {
    const sealed = await sealItem({ vaultKey: key, keyVersion, vaultId, content });
    const id = nextId(store, 'vit');

    store.items.set(id, {
      id,
      vault_id: vaultId,
      ...sealed,
      revision: 1,
      created: at(content.created_at),
      modified: at(content.changed_at),
    });
    ids.push(id);
  }

  return ids;
}

/** A vault in the store. The envelope of the person of the stories is real; the others never open here. */
async function addVault({ store, vault, envelopes = [], grants = [], pending = [], departed = [], contents = [] }) {
  const id = nextId(store, 'vlt');
  const key = newSymmetricKey();

  store.vaults.set(id, {
    id,
    created: at('2026-05-02T14:00:00.000Z'),
    modified: vault.last_changed_at,
    status: { name: 'active' },
    organization_id: vault.kind === 'personal' ? '' : ORGANIZATION,
    team_id: '',
    owner_user_id: ME,
    created_by: ME,
    description: '',
    key_version: 1,
    is_rotating: false,
    rotated_at: null,
    ...vault,
    kind: kindOf(vault.kind),
  });
  store.envelopes.set(id, new Map());
  store.grants.set(id, grants);
  store.pending.set(id, pending);
  store.departed.set(id, departed);

  for (const entry of envelopes) {
    store.envelopes.get(id).set(entry.user_id, {
      key_version: 1,
      added_by: ME,
      created: at('2026-05-02T14:00:00.000Z'),
      access_level: 'edit',
      grant: null,
      ...entry,
      envelope:
        entry.user_id === ME
          ? await sealVaultKey({ vaultKey: key, publicKey: store.keys.public_key, keyVersion: 1 })
          : 'sealed-for-another-device',
    });
  }

  const itemIds = await sealAll({ store, vaultId: id, key, keyVersion: 1, contents });

  store.activity.set(id, [
    {
      id: `act-${id}-create`,
      occurred_at: at('2026-05-02T14:00:00.000Z'),
      reported_by: 'service',
      outcome: 'success',
      actor: { user_id: ME },
      operation: 'vault.create',
      target: { type: 'vault', id, vault_id: id },
      device: UA.mac,
      country: 'CO',
    },
  ]);

  return { id, itemIds };
}

/** A catalog entry as the server stores and answers it: `{ id, name, title }`. */
const catalogOf = (name) => (name ? { id: name, name, title: name } : null);

const deviceEntry = ({ id, vaultId, userId, operation, field, surface, itemId, when, device }) => ({
  id,
  occurred_at: when,
  reported_by: 'device',
  evidential: false,
  outcome: 'success',
  actor: { user_id: userId },
  operation,
  action: catalogOf(operation.replace('item.', '')),
  field: catalogOf(field),
  surface: catalogOf(surface),
  target: { type: 'vault_item', id: itemId, vault_id: vaultId },
  device,
  country: 'CO',
});

/** The activity of the record boards (448): reports of devices and changes the service wrote. */
function sharedActivityOf({ vaultId, itemIds, isAfterRemoval }) {
  const [bank, gateway, token, dian] = itemIds;
  const entries = [
    deviceEntry({
      id: 'act-p1',
      vaultId,
      userId: 'usr-camila',
      operation: 'item.filled',
      field: 'password',
      surface: 'extension',
      itemId: gateway,
      when: todayAt(8, 52),
      device: UA.edge,
    }),
    deviceEntry({
      id: 'act-p2',
      vaultId,
      userId: 'usr-diego',
      operation: 'item.copied',
      field: 'password',
      surface: 'veripass_me',
      itemId: bank,
      when: at('2026-12-16T21:10:00.000Z'),
      device: UA.android,
    }),
    deviceEntry({
      id: 'act-p3',
      vaultId,
      userId: 'usr-sara',
      operation: 'item.shown',
      field: 'code',
      surface: 'portal',
      itemId: token,
      when: at('2026-12-16T16:03:00.000Z'),
      device: UA.windows,
    }),
    {
      id: 'act-p4',
      occurred_at: at('2026-12-15T23:21:00.000Z'),
      reported_by: 'service',
      outcome: 'success',
      actor: { user_id: ME },
      operation: 'item.create',
      target: { type: 'vault_item', id: dian, vault_id: vaultId },
      device: UA.mac,
      country: 'CO',
    },
    deviceEntry({
      id: 'act-p5',
      vaultId,
      userId: 'usr-diego',
      operation: 'item.filled',
      field: 'password',
      surface: 'extension',
      itemId: gateway,
      when: at('2026-12-09T15:40:00.000Z'),
      device: UA.edge,
    }),
  ];

  if (!isAfterRemoval) {
    return entries;
  }

  return [
    ...entries,
    {
      id: 'act-p6',
      occurred_at: todayAt(9, 14),
      reported_by: 'service',
      outcome: 'success',
      actor: { user_id: ME },
      operation: 'member.remove',
      target: { type: 'vault_member', id: 'usr-diego', vault_id: vaultId },
      device: UA.mac,
      country: 'CO',
    },
    {
      id: 'act-p7',
      occurred_at: todayAt(9, 14) + 4000,
      reported_by: 'service',
      outcome: 'success',
      actor: { user_id: ME },
      operation: 'key.rotate',
      target: { type: 'vault', id: vaultId, vault_id: vaultId },
      device: UA.mac,
      country: 'CO',
    },
  ];
}

/**
 * The vault services over an in-memory store with real encryption.
 * @param {Object} [scenario]
 * @param {'locked'|'none'|'empty'|'failed'|'unsupported'|'slow'} [scenario.personal='locked'] `slow` keeps
 *   the items on their way, to show the decrypting state.
 * @param {boolean} [scenario.passkey=true] Whether this device opens the vault with a passkey.
 * @param {'member'|'empty'|'failed'|'refused'} [scenario.organization='member']
 * @param {'manager'|'editor'|'user'} [scenario.viewer='manager'] What the person may do in «Proveedores de pago».
 * @param {boolean} [scenario.isAfterRemoval=false] Diego Mora was removed this morning and the key changed.
 * @param {boolean} [scenario.hasDeparted=false] Sara Peña left the team Finanzas: her key is still out there.
 * @param {boolean} [scenario.isSlowRotation=false] Keeps the change of key going, to show it in progress.
 * @param {boolean} [scenario.isSlowCreate=false] Keeps the keys of a new vault on their way, to show it creating them.
 */
export async function vaultServicesOf({
  personal = 'locked',
  passkey = true,
  organization = 'member',
  viewer = 'manager',
  isAfterRemoval = false,
  hasDeparted = false,
  isSlowRotation = false,
  isSlowCreate = false,
} = {}) {
  const store = {
    sequence: 0,
    keys: null,
    vaults: new Map(),
    envelopes: new Map(),
    grants: new Map(),
    pending: new Map(),
    departed: new Map(),
    items: new Map(),
    activity: new Map(),
    publicKeys: new Map(),
    itemCounts: new Map(),
  };
  const security = securityServicesOf({ isProofFresh: true });
  const passkeySecret = new Uint8Array(32).map((unused, index) => (index * 37 + 11) % 256);
  const isAdministrator = viewer === 'manager';
  const myLevel = { manager: 'manage', editor: 'edit', user: 'use' }[viewer] || 'manage';
  const finance = hasDeparted ? FINANCE.filter((userId) => userId !== 'usr-sara') : FINANCE;
  const memberships = [
    ...membershipsOf('team-finance', finance),
    ...membershipsOf('team-operations', OPERATIONS),
    ...membershipsOf('team-legal', LEGAL),
  ];
  const teamMembersOf = (teamId) => memberships.filter((entry) => entry.team_id === teamId).map((entry) => entry.user_id);

  if (personal !== 'none') {
    const made = await createVaultIdentity({ phrase: STORY_PHRASE, recoveryKey: STORY_RECOVERY });
    const credentialId = 'cred-story-device';

    store.keys = {
      ...made.record,
      user_id: ME,
      created: at('2026-12-19T14:00:00.000Z'),
      recovery_kit_downloaded_at: at('2026-12-19T14:05:00.000Z'),
      passkey_unlocks: passkey
        ? [
            {
              id: 'pku-000001',
              credential_id: credentialId,
              label: 'Este celular',
              prf_salt: 'c3Rvcnktc2FsdA',
              private_key_wrapped: await wrapIdentityForPasskey({
                identity: made.identity,
                secret: passkeySecret.slice(),
                credentialId,
              }),
              format_version: made.record.format_version,
              created: at('2026-12-19T14:06:00.000Z'),
              last_used_at: null,
            },
          ]
        : [],
    };
    store.publicKeys.set(ME, made.record.public_key);

    const own = await addVault({
      store,
      vault: { kind: 'personal', name: '', last_changed_at: at('2026-12-02T15:00:00.000Z') },
      envelopes: [{ user_id: ME, access_level: 'manage' }],
      contents: personal === 'empty' ? [] : PERSONAL_ITEMS,
    });

    store.personalId = own.id;
  }

  if (store.keys && organization === 'member') {
    const finance11 = finance.filter((userId) => !WITHOUT_KEYS.has(userId));
    const financeGrant = { kind: 'team', id: 'team-finance' };
    const shared = await addVault({
      store,
      vault: {
        kind: 'organization',
        name: 'Proveedores de pago',
        description: 'Accesos a los portales de los bancos y pasarelas',
        last_changed_at: isAfterRemoval ? todayAt(9, 14) : at('2026-12-14T15:00:00.000Z'),
        rotated_at: isAfterRemoval ? todayAt(9, 14) : null,
        key_version: isAfterRemoval ? 2 : 1,
      },
      grants: [{ ...financeGrant, access_level: 'edit' }],
      envelopes: [
        { user_id: ME, access_level: myLevel },
        ...(isAfterRemoval ? [] : [{ user_id: 'usr-diego', access_level: 'use' }]),
        ...finance11.map((userId) => ({ user_id: userId, grant: financeGrant })),
        ...(hasDeparted ? [{ user_id: 'usr-sara', grant: financeGrant }] : []),
      ],
      pending: [
        {
          user_id: 'usr-camila',
          access_level: 'edit',
          grant: financeGrant,
          requested_by: ME,
          created: at('2026-12-11T14:00:00.000Z'),
          has_keys: false,
        },
      ],
      departed: hasDeparted ? [{ user_id: 'usr-sara', grant: financeGrant }] : [],
      contents: SHARED_ITEMS,
    });

    store.activity.set(shared.id, [
      ...store.activity.get(shared.id),
      ...sharedActivityOf({ vaultId: shared.id, itemIds: shared.itemIds, isAfterRemoval }),
    ]);

    const teamVault = async ({ name, teamId, count, changed }) => {
      const made = await addVault({
        store,
        vault: { kind: 'team', name, team_id: teamId, last_changed_at: changed },
        grants: [{ kind: 'team', id: teamId, access_level: 'edit' }],
        envelopes: teamMembersOf(teamId)
          .filter((userId) => !WITHOUT_KEYS.has(userId))
          .map((userId) => ({ user_id: userId, grant: { kind: 'team', id: teamId } })),
        pending: teamMembersOf(teamId)
          .filter((userId) => WITHOUT_KEYS.has(userId))
          .map((userId) => ({
            user_id: userId,
            access_level: 'edit',
            grant: { kind: 'team', id: teamId },
            requested_by: ME,
            created: changed,
            has_keys: false,
          })),
      });

      store.itemCounts.set(made.id, count);
    };

    await teamVault({ name: 'Finanzas', teamId: 'team-finance', count: 42, changed: todayAt(9, 14) });
    await teamVault({ name: 'Operaciones', teamId: 'team-operations', count: 67, changed: Date.now() - DAY });
    await teamVault({ name: 'Legal', teamId: 'team-legal', count: 15, changed: at('2026-12-02T15:00:00.000Z') });

    const everyone = await addVault({
      store,
      vault: { kind: 'organization', name: 'Toda Acme', last_changed_at: at('2026-11-28T15:00:00.000Z') },
      grants: [{ kind: 'organization', id: ORGANIZATION, access_level: 'use' }],
      envelopes: [
        { user_id: ME, access_level: 'manage' },
        ...PEOPLE.map((person) => person.veripass_identity)
          .filter((userId) => userId !== ME && !WITHOUT_KEYS.has(userId))
          .map((userId) => ({ user_id: userId, access_level: 'use', grant: { kind: 'organization', id: ORGANIZATION } })),
      ],
      pending: [
        {
          user_id: 'usr-camila',
          access_level: 'use',
          grant: { kind: 'organization', id: ORGANIZATION },
          requested_by: ME,
          created: Date.now(),
          has_keys: false,
        },
      ],
    });

    store.itemCounts.set(everyone.id, 6);
  }

  const isLive = (vault) => vault && vault.status?.name !== 'deleted';
  const envelopeOf = (vaultId, userId = ME) => store.envelopes.get(vaultId)?.get(userId) || null;
  const itemsOf = (vaultId) => [...store.items.values()].filter((item) => item.vault_id === vaultId && !item.deleted);
  const levelOf = (vaultId, userId = ME) =>
    envelopeOf(vaultId, userId)?.access_level ||
    store.pending.get(vaultId)?.find((entry) => entry.user_id === userId)?.access_level ||
    null;
  const viewOf = (vault) => {
    const level = levelOf(vault.id);

    return {
      ...vault,
      access_grants: store.grants.get(vault.id) || [],
      item_count: store.itemCounts.get(vault.id) ?? itemsOf(vault.id).length,
      member_count: store.envelopes.get(vault.id)?.size || 0,
      pending_count: store.pending.get(vault.id)?.length || 0,
      is_member: Boolean(envelopeOf(vault.id)),
      access_level: level,
      can_manage: isAdministrator || level === 'manage',
    };
  };
  const publicKeyOf = async (userId) => {
    if (WITHOUT_KEYS.has(userId) || !PEOPLE.some((person) => person.veripass_identity === userId)) {
      return null;
    }

    if (!store.publicKeys.has(userId)) {
      store.publicKeys.set(userId, publicKeyOfColleague());
    }

    return store.publicKeys.get(userId);
  };
  const record = (vaultId, entry) =>
    store.activity.set(vaultId, [
      ...(store.activity.get(vaultId) || []),
      {
        id: nextId(store, 'act'),
        occurred_at: Date.now(),
        reported_by: 'service',
        outcome: 'success',
        actor: { user_id: ME },
        device: navigator.userAgent,
        country: 'CO',
        ...entry,
      },
    ]);
  const coveredBy = (grant) =>
    grant.kind === 'organization' ? PEOPLE.map((person) => person.veripass_identity) : teamMembersOf(grant.id);
  const isSameGrant = (left, right) => left && right && left.kind === right.kind && left.id === right.id;
  const touch = (vaultId) =>
    store.vaults.set(vaultId, { ...store.vaults.get(vaultId), last_changed_at: Date.now(), modified: Date.now() });

  /** A group gives access: whoever it covers and has no envelope waits for the key. */
  const coverGrant = (vaultId, grant, level) => {
    const pending = store.pending.get(vaultId);

    for (const userId of coveredBy(grant)) {
      if (envelopeOf(vaultId, userId) || pending.some((entry) => entry.user_id === userId)) {
        continue;
      }

      pending.push({
        user_id: userId,
        access_level: level,
        grant,
        requested_by: ME,
        created: Date.now(),
        has_keys: !WITHOUT_KEYS.has(userId),
      });
    }
  };

  const vaultKeyService = {
    get: async ({ queryselector, user_id: userId }) => {
      await pause();

      if (personal === 'failed') {
        return fail(500);
      }

      if (queryselector === 'public') {
        const publicKey = await publicKeyOf(userId);

        return publicKey ? ok({ user_id: userId, public_key: publicKey, format_version: 1 }) : fail(404);
      }

      return store.keys ? ok(store.keys) : fail(404);
    },
    getPublic: ({ user_id: userId }) => vaultKeyService.get({ queryselector: 'public', user_id: userId }),
    create: async (payload) => {
      await pause(isSlowCreate ? LONG : 120);
      store.keys = { ...payload, user_id: ME, created: Date.now(), passkey_unlocks: [] };
      store.publicKeys.set(ME, payload.public_key);

      return ok(store.keys);
    },
    update: async (payload) => {
      await pause();
      store.keys = { ...store.keys, ...payload, rotated_at: Date.now() };

      return ok(store.keys);
    },
    addPasskeyUnlock: async (payload) => {
      await pause();

      const entry = { id: nextId(store, 'pku'), label: 'Este dispositivo', created: Date.now(), last_used_at: null, ...payload };

      store.keys = { ...store.keys, passkey_unlocks: [...(store.keys.passkey_unlocks || []), entry] };

      return ok(entry);
    },
    removePasskeyUnlock: async ({ id }) => {
      await pause();
      store.keys = { ...store.keys, passkey_unlocks: (store.keys.passkey_unlocks || []).filter((entry) => entry.id !== id) };

      return ok({ id });
    },
    markPasskeyUnlockUsed: async ({ id }) => {
      store.keys = {
        ...store.keys,
        passkey_unlocks: (store.keys.passkey_unlocks || []).map((entry) =>
          entry.id === id ? { ...entry, last_used_at: Date.now() } : entry,
        ),
      };

      return ok({ id });
    },
  };

  const vaultService = {
    get: async ({ queryselector, search, vault_id: vaultId, user_id: userId, days = 30 }) => {
      await pause();

      const since = Date.now() - days * DAY;
      const readers = {
        mine: () =>
          ok({
            items: [...store.vaults.values()]
              .filter((vault) => isLive(vault) && envelopeOf(vault.id))
              .map((vault) => ({ ...viewOf(vault), envelope: envelopeOf(vault.id).envelope })),
          }),
        'organization-id': () => {
          if (organization === 'failed') {
            return fail(500);
          }

          if (organization === 'refused') {
            return fail(403);
          }

          const items = [...store.vaults.values()]
            .filter((vault) => isLive(vault) && vault.organization_id === search)
            .map(viewOf)
            .sort((left, right) => right.last_changed_at - left.last_changed_at);

          return ok({ items, is_administrator: isAdministrator });
        },
        members: () =>
          ok({
            items: [...(store.envelopes.get(vaultId)?.values() || [])].map(({ envelope, ...member }) => member),
            key_version: store.vaults.get(vaultId)?.key_version,
            access_grants: store.grants.get(vaultId) || [],
            pending: store.pending.get(vaultId) || [],
            departed: store.departed.get(vaultId) || [],
          }),
        envelope: () => (envelopeOf(vaultId) ? ok({ vault_id: vaultId, user_id: ME, ...envelopeOf(vaultId) }) : fail(404)),
        activity: () =>
          ok({
            items: (store.activity.get(vaultId) || []).filter((entry) => entry.occurred_at >= since),
            page: 1,
            pageSize: 50,
            days,
          }),
        'used-by': () => {
          const used = new Map();

          (store.activity.get(vaultId) || [])
            .filter((entry) => entry.reported_by === 'device' && entry.actor.user_id === userId && entry.occurred_at >= since)
            .sort((left, right) => left.occurred_at - right.occurred_at)
            .forEach((entry) => {
              const before = used.get(entry.target.id);

              used.set(entry.target.id, {
                item_id: entry.target.id,
                last_action: entry.action,
                last_field: entry.field,
                last_at: entry.occurred_at,
                count: (before?.count || 0) + 1,
              });
            });

          const items = [...used.values()].filter(
            (entry) => store.items.get(entry.item_id) && !store.items.get(entry.item_id).deleted,
          );

          return ok({
            vault_id: vaultId,
            user_id: userId,
            days,
            items: items.sort((left, right) => right.last_at - left.last_at),
          });
        },
      };

      return (readers[queryselector] || (() => fail(400)))();
    },
    create: async ({
      kind,
      envelope,
      team_id: teamId = '',
      name = '',
      description = '',
      grants = [],
      access_level: level = 'edit',
    }) => {
      await pause();

      const id = nextId(store, 'vlt');
      const vault = {
        id,
        created: Date.now(),
        modified: Date.now(),
        last_changed_at: Date.now(),
        status: { name: 'active' },
        kind: kindOf(kind),
        organization_id: kind === 'personal' ? '' : ORGANIZATION,
        team_id: teamId,
        owner_user_id: ME,
        created_by: ME,
        name,
        description,
        key_version: 1,
        is_rotating: false,
        rotated_at: null,
      };
      const groups = teamId ? [{ kind: 'team', id: teamId, access_level: level }] : grants;

      store.vaults.set(id, vault);
      store.envelopes.set(
        id,
        new Map([
          [ME, { user_id: ME, key_version: 1, envelope, created: Date.now(), added_by: ME, access_level: 'manage', grant: null }],
        ]),
      );
      store.grants.set(id, groups);
      store.pending.set(id, []);
      store.departed.set(id, []);
      store.activity.set(id, []);
      groups.forEach((grant) => coverGrant(id, { kind: grant.kind, id: grant.id }, grant.access_level));
      record(id, { operation: 'vault.create', target: { type: 'vault', id, vault_id: id } });

      return ok({ ...viewOf(vault), envelope });
    },
    update: async ({ id, name, description }) => {
      await pause();
      store.vaults.set(id, {
        ...store.vaults.get(id),
        name,
        ...(description === undefined ? {} : { description }),
        modified: Date.now(),
      });
      record(id, { operation: 'vault.rename', target: { type: 'vault', id, vault_id: id } });

      return ok(viewOf(store.vaults.get(id)));
    },
    delete: async ({ id }) => {
      await pause();

      const vault = store.vaults.get(id);

      if (!vault) {
        return fail(404);
      }

      if (vault.kind.name !== 'personal' && !isAdministrator) {
        return fail(403);
      }

      store.vaults.set(id, { ...vault, status: { name: 'deleted' } });

      return ok({ id });
    },
    addMember: async ({ id, user_id: userId, key_version: keyVersion, envelope, access_level: level }) => {
      await pause();

      const waiting = store.pending.get(id).find((entry) => entry.user_id === userId);

      store.envelopes.get(id).set(userId, {
        user_id: userId,
        key_version: keyVersion,
        envelope,
        created: Date.now(),
        added_by: ME,
        access_level: level || waiting?.access_level || 'edit',
        grant: waiting?.grant || null,
      });
      store.pending.set(
        id,
        store.pending.get(id).filter((entry) => entry.user_id !== userId),
      );
      record(id, { operation: 'member.add', target: { type: 'vault_member', id: userId, vault_id: id } });

      return ok({ vault_id: id, user_id: userId, key_version: keyVersion });
    },
    updateMember: async ({ id, user_id: userId, access_level: level }) => {
      await pause();

      const member = envelopeOf(id, userId);
      const waiting = store.pending.get(id).find((entry) => entry.user_id === userId);

      if ((member || waiting)?.grant) {
        return fail(409);
      }

      if (member) {
        store.envelopes.get(id).set(userId, { ...member, access_level: level });
      }

      if (waiting) {
        waiting.access_level = level;
      }

      record(id, { operation: 'member.level', target: { type: 'vault_member', id: userId, vault_id: id } });

      return ok({ vault_id: id, user_id: userId, access_level: level });
    },
    addPendingMember: async ({ id, user_id: userId, access_level: level = 'edit' }) => {
      await pause();
      store.pending.get(id).push({
        user_id: userId,
        access_level: level,
        grant: null,
        requested_by: ME,
        created: Date.now(),
        has_keys: !WITHOUT_KEYS.has(userId),
      });
      record(id, { operation: 'member.invite', target: { type: 'vault_member', id: userId, vault_id: id } });

      return ok({ vault_id: id, user_id: userId });
    },
    removePendingMember: async ({ id, user_id: userId }) => {
      await pause();
      store.pending.set(
        id,
        store.pending.get(id).filter((entry) => entry.user_id !== userId),
      );
      record(id, { operation: 'member.invite_cancel', target: { type: 'vault_member', id: userId, vault_id: id } });

      return ok({ vault_id: id, user_id: userId });
    },
    addGrant: async ({ id, kind, subject_id: subjectId, access_level: level = 'edit' }) => {
      await pause();

      const grant = { kind, id: kind === 'organization' ? ORGANIZATION : subjectId };

      store.grants.set(id, [
        ...store.grants.get(id).filter((entry) => !isSameGrant(entry, grant)),
        { ...grant, access_level: level },
      ]);
      coverGrant(id, grant, level);
      record(id, { operation: 'grant.add', target: { type: 'vault', id, vault_id: id } });
      touch(id);

      return ok({ id, access_grants: store.grants.get(id), departed: store.departed.get(id) });
    },
    updateGrant: async ({ id, kind, subject_id: subjectId, access_level: level }) => {
      await pause();

      const grant = { kind, id: kind === 'organization' ? ORGANIZATION : subjectId };

      store.grants.set(
        id,
        store.grants.get(id).map((entry) => (isSameGrant(entry, grant) ? { ...entry, access_level: level } : entry)),
      );
      store.envelopes.get(id).forEach((member, userId) => {
        if (isSameGrant(member.grant, grant)) {
          store.envelopes.get(id).set(userId, { ...member, access_level: level });
        }
      });
      store.pending.get(id).forEach((entry) => {
        if (isSameGrant(entry.grant, grant)) {
          entry.access_level = level;
        }
      });
      record(id, { operation: 'grant.level', target: { type: 'vault', id, vault_id: id } });

      return ok({ id, access_grants: store.grants.get(id), departed: store.departed.get(id) });
    },
    removeGrant: async ({ id, kind, subject_id: subjectId }) => {
      await pause();

      const grant = { kind, id: kind === 'organization' ? ORGANIZATION : subjectId };
      const leaving = [...store.envelopes.get(id).values()].filter((member) => isSameGrant(member.grant, grant));

      store.grants.set(
        id,
        store.grants.get(id).filter((entry) => !isSameGrant(entry, grant)),
      );
      store.pending.set(
        id,
        store.pending.get(id).filter((entry) => !isSameGrant(entry.grant, grant)),
      );
      store.departed.set(id, [...store.departed.get(id), ...leaving.map((member) => ({ user_id: member.user_id, grant }))]);
      record(id, { operation: 'grant.remove', target: { type: 'vault', id, vault_id: id } });
      touch(id);

      return ok({ id, access_grants: store.grants.get(id), departed: store.departed.get(id) });
    },
    rotate: async ({ vault_id: vaultId, to_key_version: toVersion, envelopes, removed_user_ids: removed, items }) => {
      await pause(isSlowRotation ? LONG : 400);

      const before = store.envelopes.get(vaultId);
      const departed = new Set((store.departed.get(vaultId) || []).map((entry) => entry.user_id));
      const kept = new Map(
        envelopes.map(({ user_id: userId, envelope }) => [
          userId,
          { ...before.get(userId), user_id: userId, key_version: toVersion, envelope, created: Date.now() },
        ]),
      );

      store.envelopes.set(vaultId, kept);
      store.departed.set(vaultId, []);
      items.forEach(({ id, item_key_wrapped: wrapped }) => {
        const item = store.items.get(id);

        store.items.set(id, { ...item, item_key_wrapped: wrapped, key_version: toVersion, revision: item.revision + 1 });
      });
      store.vaults.set(vaultId, {
        ...store.vaults.get(vaultId),
        key_version: toVersion,
        rotated_at: Date.now(),
        last_changed_at: Date.now(),
      });
      removed
        .filter((userId) => !departed.has(userId))
        .forEach((userId) =>
          record(vaultId, { operation: 'member.remove', target: { type: 'vault_member', id: userId, vault_id: vaultId } }),
        );
      record(vaultId, { operation: 'key.rotate', target: { type: 'vault', id: vaultId, vault_id: vaultId } });

      return ok({ id: vaultId, key_version: toVersion, members: kept.size, removed: removed.length, items: items.length });
    },
    reportDeviceEvent: async ({ vault_id: vaultId, item_id: itemId, action, field, surface }) => {
      const entry = deviceEntry({
        id: nextId(store, 'act'),
        vaultId,
        userId: ME,
        operation: `item.${action}`,
        field,
        surface,
        itemId,
        when: Date.now(),
        device: navigator.userAgent,
      });

      store.activity.set(vaultId, [...(store.activity.get(vaultId) || []), entry]);

      return ok(entry);
    },
  };

  const vaultItemService = {
    get: async ({ search }) => {
      const isPersonal = search === store.personalId;

      store.personalReads = (store.personalReads || 0) + (isPersonal ? 1 : 0);
      await pause(personal === 'slow' && isPersonal && store.personalReads > 1 ? LONG : 120);

      const items = itemsOf(search);

      return ok({ items, totalItems: items.length, key_version: store.vaults.get(search)?.key_version });
    },
    create: async ({ vault_id: vaultId, ...sealed }) => {
      await pause(60);

      const id = nextId(store, 'vit');
      const item = { id, vault_id: vaultId, ...sealed, revision: 1, created: Date.now(), modified: Date.now() };

      store.items.set(id, item);
      touch(vaultId);

      if (store.activity.has(vaultId)) {
        record(vaultId, { operation: 'item.create', target: { type: 'vault_item', id, vault_id: vaultId } });
      }

      return ok(item);
    },
    update: async ({ id, revision, ...sealed }) => {
      await pause();

      const item = store.items.get(id);

      if (!item || item.revision !== revision) {
        return fail(409);
      }

      store.items.set(id, { ...item, ...sealed, revision: revision + 1, modified: Date.now() });
      touch(item.vault_id);
      record(item.vault_id, { operation: 'item.update', target: { type: 'vault_item', id, vault_id: item.vault_id } });

      return ok(store.items.get(id));
    },
    delete: async ({ id }) => {
      await pause();

      const item = store.items.get(id);

      store.items.set(id, { ...item, deleted: true });
      touch(item.vault_id);
      record(item.vault_id, { operation: 'item.delete', target: { type: 'vault_item', id, vault_id: item.vault_id } });

      return ok({ id });
    },
  };

  return {
    ...security,
    vaultKeyService,
    vaultService,
    vaultItemService,
    teamManagementService: { getByParameters: async () => ok({ items: TEAMS }) },
    teamUserMembershipService: { getByParameters: async () => ok({ items: memberships }) },
    userManagementService: { getByParameters: async () => ok({ items: PEOPLE }) },
    vaultPlatform: {
      detectVaultSupport: async () =>
        personal === 'unsupported' ? { isSupported: false, missing: ['webassembly'] } : { isSupported: true, missing: [] },
      evaluatePasskeyPrf: async () =>
        passkey
          ? { success: true, secret: passkeySecret.slice(), credentialId: 'cred-story-device', salt: 'c3Rvcnktc2FsdA' }
          : { success: false, reason: 'unsupported' },
      isPasskeyUnlockSupported: async () => passkey,
    },
  };
}

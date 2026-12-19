/**
 * Stands in for the services of the account-security screens: an account kept in memory that
 * answers what the real services answer, so a story reaches any state and its changes stay.
 * Stories only.
 */
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export const EMAIL = 'laura.gomez@acme.co';
export const RIGHT_CODE = '123456';
export const WRONG_PASSWORD = 'not my passphrase';
export const NEW_KEY = 'vpk_story_9f3c1e5a7b2d4860a1c3e5f7092b4d6e';
export const SEED = 'JBSWY3DPEHPK3PXPK4YTQMJSGE2DGNBV';
export const FIRST_CODES = [
  '7KQ2M-X9PRT',
  'B4WHN-6ZCVD',
  'R8FYG-3JKMA',
  'T2XPC-9HWQE',
  'N6DVB-4RSYU',
  'H3MKZ-8GTFA',
  'W9CQR-2PXNE',
  'F5YJT-7BVKD',
  'P4GSW-6MZHC',
  'K8NXA-3DQRY',
];
export const NEW_CODES = [
  'M3TQZ-8RKPA',
  'X7BWC-2NHVD',
  'G9FYJ-4SKME',
  'D2XPR-6HWQT',
  'V6NVB-9RSYC',
  'Q3MKH-5GTFA',
  'Z9CQW-7PXNE',
  'J5YJB-3BVKD',
  'S4GSA-8MZHC',
  'C8NXT-2DQRY',
];

const CHROME_MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const SAFARI_IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const EDGE_WINDOWS =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0';

const dayAt = (year, month, day) => new Date(year, month - 1, day, 10, 0, 0).getTime();
const ok = (result) => ({ success: true, status: 200, result, transport: {} });
const refused = (status) => ({ success: false, status, result: null, transport: {} });
const proofNeeded = () => ({ success: false, status: 401, result: null, transport: { stepUp: { maxAgeSeconds: 300 } } });
const listOf = (items, extra = {}) => ok({ items, totalItems: items.length, ...extra });

const ACME = { id: 'org-acme', name: 'Acme S.A.S.' };
const ORGANIZATIONS = [ACME, { id: 'org-andina', name: 'Andina Logística' }];
const SCOPES = {
  'org-acme': [
    { name: 'members.read', title: 'Leer miembros' },
    { name: 'teams.read', title: 'Leer equipos' },
    { name: 'workflows.run', title: 'Ejecutar flujos de trabajo' },
  ],
  'org-andina': [{ name: 'members.read', title: 'Leer miembros' }],
};

const overviewOf = ({ requirement = 'optional', method = 'password', provider = null } = {}) => ({
  email: EMAIL,
  password_state: { is_set: method === 'password', changed_at: method === 'password' ? dayAt(2026, 12, 3) : null },
  sign_in: { method, provider },
  organization: { ...ACME, second_factor_requirement: requirement },
});

const thisSession = (now) => ({
  id: 'session-this',
  is_current: true,
  last_seen_at: now - 60 * 1000,
  client: { user_agent: CHROME_MAC, country: 'CO' },
});

const AUTHENTICATOR = {
  id: 'factor-app',
  kind: 'authenticator',
  label: 'Google Authenticator',
  destination_hint: '',
  confirmed_at: dayAt(2026, 12, 3),
};
const EMAIL_FACTOR = {
  id: 'factor-email',
  kind: 'email',
  label: '',
  destination_hint: 'la***@acme.co',
  confirmed_at: dayAt(2026, 12, 10),
};

const EMPTY = { factors: [], passkeys: [], recovery: { remaining: 0, total: 0 }, devices: [], keys: [], applications: [] };

const ACCOUNTS = {
  full: (now) => ({
    overview: overviewOf(),
    factors: [AUTHENTICATOR, EMAIL_FACTOR],
    passkeys: [
      { id: 'passkey-mac', label: 'MacBook de Laura', created: dayAt(2026, 12, 3), last_used_at: now - 2 * HOUR },
      { id: 'passkey-phone', label: 'iPhone', created: dayAt(2026, 12, 11), last_used_at: now - 4 * DAY },
    ],
    recovery: { remaining: 8, total: 10 },
    sessions: [
      thisSession(now),
      {
        id: 'session-phone',
        is_current: false,
        last_seen_at: now - 2 * HOUR,
        client: { user_agent: SAFARI_IPHONE, country: 'CO' },
      },
      {
        id: 'session-edge',
        is_current: false,
        last_seen_at: dayAt(2026, 12, 1),
        client: { user_agent: EDGE_WINDOWS, country: 'CO' },
      },
    ],
    devices: [
      {
        id: 'device-mac',
        label: CHROME_MAC,
        is_current: true,
        first_seen_at: dayAt(2026, 12, 3),
        last_seen_at: now - HOUR,
        last_country: 'CO',
      },
      {
        id: 'device-phone',
        label: SAFARI_IPHONE,
        is_current: false,
        first_seen_at: dayAt(2026, 12, 11),
        last_seen_at: now - 2 * DAY,
        last_country: 'CO',
      },
    ],
    keys: [
      {
        id: 'key-scripts',
        name: 'Scripts de conciliación',
        key_hint: 'vpk_…7f2a',
        organization_id: ACME.id,
        organization_name: ACME.name,
        expires_at: dayAt(2027, 3, 18),
        last_used_at: now - DAY,
      },
    ],
    applications: [
      {
        id: 'consent-claude',
        client_name: 'Claude',
        organization_id: ACME.id,
        organization_name: ACME.name,
        permissions: [
          { name: 'profile', title: 'Ver tu perfil' },
          { name: 'workflows.read', title: 'Leer flujos de trabajo' },
          { name: 'workflows.run', title: 'Ejecutar flujos de trabajo' },
        ],
        granted_at: dayAt(2026, 12, 12),
      },
      {
        id: 'consent-extension',
        client_name: 'Veripass para navegador',
        organization_id: '',
        permissions: [{ name: 'vault.write', title: 'Leer y guardar en tu bóveda' }],
        granted_at: dayAt(2026, 12, 15),
      },
    ],
  }),
  new: (now) => ({ ...EMPTY, overview: overviewOf(), sessions: [thisSession(now)] }),
  required: (now) => ({ ...EMPTY, overview: overviewOf({ requirement: 'required' }), sessions: [thisSession(now)] }),
  requiredWithOne: (now) => ({
    ...EMPTY,
    overview: overviewOf({ requirement: 'required' }),
    factors: [AUTHENTICATOR],
    recovery: { remaining: 10, total: 10 },
    sessions: [thisSession(now)],
  }),
  /* Signs in with the password of the directory of the office and has nothing of their own. */
  directory: (now) => ({
    ...EMPTY,
    overview: overviewOf({ method: 'directory', provider: { name: 'Directorio de la oficina', type: 'ldap' } }),
    sessions: [thisSession(now)],
    passwordProof: { method: 'directory', directory_name: 'Directorio de la oficina' },
  }),
  /* Opened by the quick sign-up: no password and nothing of their own. The code by email proves it again. */
  noPassword: (now) => ({
    ...EMPTY,
    overview: overviewOf({ method: 'email_code' }),
    sessions: [thisSession(now)],
    passwordProof: { method: 'email_code', hint: 'l***@acme.co' },
  }),
  /* The same person once the connector of the directory is switched off. */
  directoryOff: (now) => ({ ...ACCOUNTS.directory(now), passwordProof: null }),
  provider: (now) => ({
    ...ACCOUNTS.full(now),
    overview: overviewOf({ method: 'federated', provider: { name: 'Microsoft Entra', type: 'entra_oidc' } }),
    factors: [],
    passkeys: [],
    recovery: { remaining: 0, total: 0 },
  }),
};

/**
 * @param {Object} [scenario]
 * @param {string} [scenario.account='full'] `full`, `new`, `required`, `requiredWithOne`, `directory`, `directoryOff`, `noPassword` or `provider`.
 * @param {boolean} [scenario.isProofFresh=false] The person proved who they are a moment ago: no dialog is asked.
 * @param {string[]} [scenario.failing] Names of the calls that fail (`overview`, `factors`, `sessions`, ...).
 * @param {string} [scenario.passkeyResult='created'] What the browser answers: `created`, `cancelled`, `unsupported`.
 */
export function securityServicesOf({
  account = 'full',
  isProofFresh = false,
  failing = [],
  passkeyResult = 'created',
  delay = 60,
} = {}) {
  const store = { ...ACCOUNTS[account](Date.now()), isProofFresh, pending: null, sequence: 0 };
  const run = async (name, build) => {
    await new Promise((resolve) => setTimeout(resolve, delay));

    return failing.includes(name) ? refused(500) : build();
  };
  const guarded = (name, build) => run(name, () => (store.isProofFresh ? build() : proofNeeded()));
  const keepThisSession = () => {
    store.sessions = store.sessions.filter((session) => session.is_current);
  };

  return {
    accountSecurityService: {
      get: () => run('overview', () => ok(store.overview)),
      changePassword: ({ password }) =>
        guarded('password', () => {
          if (password === 'password') {
            return refused(400);
          }

          store.overview = { ...store.overview, password_state: { is_set: true, changed_at: Date.now() } };
          keepThisSession();

          return ok({ updated: true });
        }),
    },
    factorService: {
      get: () =>
        run('factors', () =>
          listOf(store.factors, {
            recovery_codes_remaining: store.recovery.remaining,
            ...(store.passwordProof === undefined ? {} : { password_proof: store.passwordProof }),
          }),
        ),
      create: ({ kind, phone_number: phoneNumber }) =>
        guarded('factorCreate', () => {
          if (kind === 'email' && store.factors.some((factor) => factor.kind === 'email')) {
            return refused(409);
          }

          store.sequence += 1;
          store.pending = {
            id: `factor-new-${store.sequence}`,
            kind,
            label: '',
            destination_hint:
              kind === 'email' ? 'la***@acme.co' : kind === 'phone' ? `*** *** ${String(phoneNumber).slice(-4)}` : '',
          };

          return kind === 'authenticator'
            ? ok({
                ...store.pending,
                secret: SEED,
                otpauth_uri: `otpauth://totp/Veripass:laura.gomez%40acme.co?secret=${SEED}&issuer=Veripass`,
              })
            : ok({ ...store.pending, challenge_id: 'challenge-enrolment' });
        }),
      confirm: ({ id, code }) =>
        run('factorConfirm', () => {
          if (code !== RIGHT_CODE || store.pending?.id !== id) {
            return refused(400);
          }

          const isFirst = store.factors.length === 0;

          store.factors = [...store.factors, { ...store.pending, confirmed_at: Date.now() }];
          store.pending = null;
          keepThisSession();

          if (isFirst) {
            store.recovery = { remaining: 10, total: 10 };
          }

          return ok({ id, ...(isFirst ? { recovery_codes: FIRST_CODES } : {}) });
        }),
      remove: ({ id }) =>
        guarded('factorRemove', () => {
          store.factors = store.factors.filter((factor) => factor.id !== id);
          keepThisSession();

          if (!store.factors.length) {
            store.recovery = { remaining: 0, total: 0 };
          }

          return ok({ id });
        }),
    },
    passkeyService: {
      get: () => run('passkeys', () => listOf(store.passkeys)),
      startRegistration: () => guarded('passkeyStart', () => ok({ ceremony_id: 'ceremony-story', options: {} })),
      finishRegistration: ({ label }) =>
        run('passkeyFinish', () => {
          store.sequence += 1;
          store.passkeys = [
            ...store.passkeys,
            { id: `passkey-new-${store.sequence}`, label, created: Date.now(), last_used_at: null },
          ];

          return ok({ id: `passkey-new-${store.sequence}` });
        }),
      remove: ({ id }) =>
        guarded('passkeyRemove', () => {
          store.passkeys = store.passkeys.filter((passkey) => passkey.id !== id);

          return ok({ id });
        }),
    },
    recoveryCodeService: {
      get: () => run('recovery', () => ok({ ...store.recovery, generated_at: dayAt(2026, 12, 3) })),
      create: () =>
        guarded('recoveryCreate', () => {
          store.recovery = { remaining: 10, total: 10 };

          return ok({ codes: NEW_CODES });
        }),
    },
    sessionService: {
      get: () => run('sessions', () => listOf(store.sessions)),
      close: ({ id, all }) =>
        run('sessionClose', () => {
          store.sessions = all ? [] : store.sessions.filter((session) => session.id !== id);

          return ok({ closed: true });
        }),
      sendStepUpCode: () => run('proofSend', () => ok({ challenge_id: 'challenge-proof' })),
      stepUp: ({ method, code, password }) =>
        run('proof', () => {
          const isRight =
            method === 'passkey' ||
            (['password', 'directory'].includes(method)
              ? password !== WRONG_PASSWORD
              : code === RIGHT_CODE || method === 'recovery_code');

          store.lastProof = method;

          if (!isRight) {
            return refused(469);
          }

          store.isProofFresh = true;

          return ok({ stepped_up: true });
        }),
    },
    knownDeviceService: {
      get: () => run('devices', () => listOf(store.devices)),
      remove: ({ id }) =>
        run('deviceRemove', () => {
          store.devices = store.devices.filter((device) => device.id !== id);

          return ok({ id });
        }),
    },
    personalApiKeyService: {
      get: ({ queryselector, organization_id: organizationId }) =>
        queryselector === 'options'
          ? run('keyOptions', () =>
              ok({
                organizations: ORGANIZATIONS,
                scopes: SCOPES[organizationId || ACME.id] || [],
                lifetime: { default_days: 90, max_days: 365 },
              }),
            )
          : run('keys', () => listOf(store.keys)),
      create: ({ name, organization_id: organizationId, expires_in_days: days }) =>
        guarded('keyCreate', () => {
          store.sequence += 1;

          const key = {
            id: `key-new-${store.sequence}`,
            name,
            key_hint: 'vpk_…4d6e',
            organization_id: organizationId,
            organization_name: ORGANIZATIONS.find((organization) => organization.id === organizationId)?.name || '',
            expires_at: Date.now() + days * DAY,
            last_used_at: null,
          };

          store.keys = [...store.keys, key];

          return ok({ ...key, key: NEW_KEY });
        }),
      remove: ({ id }) =>
        run('keyRemove', () => {
          store.keys = store.keys.filter((key) => key.id !== id);

          return ok({ id });
        }),
    },
    connectedApplicationService: {
      get: () => run('applications', () => listOf(store.applications)),
      remove: ({ id }) =>
        run('applicationRemove', () => {
          store.applications = store.applications.filter((application) => application.id !== id);

          return ok({ id });
        }),
    },
    // The panel also mounts the group of face and voice. Here it is not offered, so it draws nothing.
    biometricService: {
      get: () => run('biometrics', () => ok({ is_offered: false, items: [] })),
    },
    authService: {
      startPasskeyAuthentication: () => run('proofPasskey', () => ok({ ceremony_id: 'ceremony-proof', options: {} })),
    },
    webauthn: {
      isPasskeySupported: () => passkeyResult !== 'unsupported',
      createPasskey: async () =>
        passkeyResult === 'created'
          ? { success: true, reason: null, response: { id: 'credential-story' } }
          : { success: false, reason: passkeyResult, response: null },
      getPasskey: async () => ({ success: true, reason: null, response: { id: 'credential-story' } }),
    },
  };
}

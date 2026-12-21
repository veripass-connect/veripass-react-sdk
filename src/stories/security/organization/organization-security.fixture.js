/**
 * Stands in for the services of the security of an organization: an organization kept in memory
 * that answers what the real services answer, so a story reaches any state and its changes stay.
 * Stories only.
 */
export const ORGANIZATION_ID = 'org-acme';
export const ORGANIZATION_NAME = 'Acme Colombia';
export const API = 'https://api.veripass.example';
export const NEW_DIRECTORY_KEY = 'vps_story_5d2a9c1e7f3b4860a1c3e5f7092b4d6e';

const TENANT = '11111111-2222-4333-8444-555555555555';
const dayAt = (year, month, day) => new Date(year, month - 1, day, 10, 0, 0).getTime();
const ok = (result) => ({ success: true, status: 200, result, transport: {} });
const refused = (status, message = '') => ({ success: false, status, result: null, message, transport: {} });
const proofNeeded = () => ({ success: false, status: 401, result: null, transport: { stepUp: { maxAgeSeconds: 300 } } });
const listOf = (items) => ok({ items, totalItems: items.length });

const ENTRA = {
  id: 'oip-entra',
  organization_id: ORGANIZATION_ID,
  identity_provider_id: 'idp-entra_oidc',
  display_name: 'Microsoft Entra ID',
  provider_type: { id: 2, name: 'entra_oidc', title: 'Microsoft Entra ID' },
  auth_mode: { id: 3, name: 'hybrid', title: 'Hybrid' },
  status: { id: 1, name: 'active', title: 'Active' },
  created: { timestamp: dayAt(2026, 3, 14) },
  oidc_config: {
    tenant_id: TENANT,
    client_id: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
    has_client_secret: true,
    authority: `https://login.microsoftonline.com/${TENANT}/v2.0`,
    redirect_uri: `${API}/security/auth/federated/callback`,
    scopes: ['openid', 'profile', 'email'],
    domain_hints: ['acme.co'],
    response_type: 'code',
  },
  claim_mapping: { subject_claim: 'oid', email_claim: 'preferred_username', name_claim: 'name' },
};

const OKTA = {
  id: 'oip-okta',
  organization_id: ORGANIZATION_ID,
  display_name: 'Okta',
  provider_type: { id: 6, name: 'saml', title: 'SAML 2.0' },
  auth_mode: { id: 3, name: 'hybrid', title: 'Hybrid' },
  status: { id: 2, name: 'inactive', title: 'Inactive' },
  created: { timestamp: dayAt(2026, 9, 2) },
  oidc_config: {
    entry_point: 'https://acme.okta.example/app/sso/saml',
    idp_issuer: 'http://www.okta.com/exk1',
    idp_certificates: ['MIIDpDCCAoygAwIBAgIGAY'],
    redirect_uri: `${API}/security/auth/federated/saml/acs`,
    domain_hints: [],
  },
  claim_mapping: {},
};

const DOMAINS = [
  {
    id: 'dom-1',
    domain: 'acme.co',
    state: { name: 'verified' },
    verified_at: dayAt(2026, 3, 12),
    verification: { record_name: '_veripass-challenge.acme.co', record_value: 'veripass-domain-verification=4f1c' },
  },
  {
    id: 'dom-2',
    domain: 'acme-labs.co',
    state: { name: 'pending' },
    verified_at: null,
    verification: { record_name: '_veripass-challenge.acme-labs.co', record_value: 'veripass-domain-verification=9b7e' },
  },
];

const KEYS = [
  {
    id: 'key-1',
    name: 'Microsoft Entra',
    created: { timestamp: dayAt(2026, 4, 2) },
    expires_at: null,
    last_used_at: dayAt(2026, 12, 17),
  },
];

const RULES = [
  {
    id: 'rule-1',
    name: 'Solo desde la oficina',
    is_enabled: true,
    effect: 'deny',
    applies_to: { events: ['sign_in'], roles: [], permissions: [], except_administrators: true },
    conditions: { networks: { match: 'outside', cidrs: ['203.0.113.0/24'] } },
  },
  {
    id: 'rule-2',
    name: 'Verificar fuera de horario',
    is_enabled: true,
    effect: 'step_up',
    applies_to: { events: ['sign_in'], roles: [], permissions: [], except_administrators: false },
    conditions: { schedule: { match: 'outside', timezone: 'America/Bogota', days: [1, 2, 3, 4, 5], from: '07:00', to: '19:00' } },
  },
  {
    id: 'rule-3',
    name: 'Dispositivos nuevos',
    is_enabled: false,
    effect: 'step_up',
    applies_to: { events: ['sign_in'], roles: [], permissions: [], except_administrators: false },
    conditions: { device: 'unknown' },
  },
];

const STATES = {
  full: () => ({ connectors: [ENTRA, OKTA], domains: DOMAINS, keys: KEYS, rules: RULES, requirement: 'optional' }),
  empty: () => ({ connectors: [], domains: [], keys: [], rules: [], requirement: 'optional' }),
  required: () => ({ connectors: [ENTRA], domains: DOMAINS, keys: [], rules: [], requirement: 'required' }),
};

const CONNECTOR_CATALOGS = {
  provider_types: {
    local: { id: 1, name: 'local' },
    entra_oidc: { id: 2, name: 'entra_oidc' },
    google_oidc: { id: 3, name: 'google_oidc' },
    oidc: { id: 4, name: 'oidc' },
    oauth2: { id: 5, name: 'oauth2' },
    saml: { id: 6, name: 'saml' },
    ldap: { id: 7, name: 'ldap' },
  },
  auth_modes: {
    local_only: { id: 1, name: 'local_only' },
    entra_only: { id: 2, name: 'entra_only' },
    hybrid: { id: 3, name: 'hybrid' },
  },
  statuses: { active: { id: 1, name: 'active' }, inactive: { id: 2, name: 'inactive' }, draft: { id: 5, name: 'draft' } },
};

const RULE_CATALOGS = {
  devices: { known: { name: 'known' }, unknown: { name: 'unknown' } },
  risk_levels: { low: { name: 'low' }, medium: { name: 'medium' }, high: { name: 'high' } },
  methods: { password: { name: 'password' }, passkey: { name: 'passkey' }, federated: { name: 'federated' } },
  max_rules: 50,
};

/**
 * @param {Object} [options]
 * @param {string} [options.state='full'] `full`, `empty` or `required`.
 * @param {string[]} [options.allowed] The permissions the person holds. All four by default.
 * @param {boolean} [options.isProofFresh=true] False makes every change ask for a proof first.
 * @param {boolean} [options.isDirectoryOn=true] Whether the service offers SCIM.
 * @param {string[]} [options.failing] Names of calls that fail: `access`, `connectors`, `rules`, `saveRule`.
 * @param {boolean} [options.locksOut=false] The service refuses a rule that would lock out its author.
 * @param {boolean} [options.neverAnswers=false] The first reading never comes back.
 * @param {string} [options.sessionPeople='many'] Who has the organization open: `many`, `onlyMe` or `none`.
 */
const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const AGENTS = {
  chromeWindows: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
  safariPhone:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  firefoxLinux: 'Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0',
  chromeMac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
};

/** The open sessions of the story, by person. The first person is who looks at the panel. */
const sessionPeopleOf = (now) => [
  {
    user_id: 'user-laura',
    display_name: 'Laura Rojas',
    email: 'laura.rojas@acme.example',
    is_me: true,
    items: [
      {
        id: 'ses-l1',
        methods: ['passkey'],
        agent: AGENTS.chromeMac,
        country: 'CO',
        opened: now - 2 * HOUR,
        seen: now,
        is_current: true,
      },
      {
        id: 'ses-l2',
        methods: ['passkey'],
        agent: AGENTS.safariPhone,
        country: 'CO',
        opened: now - 4 * DAY,
        seen: now - 2 * HOUR,
      },
    ],
  },
  {
    user_id: 'user-diego',
    display_name: 'Diego Mora',
    email: 'diego.mora@acme.example',
    items: [
      {
        id: 'ses-d1',
        methods: ['federated'],
        agent: AGENTS.chromeWindows,
        country: 'CO',
        opened: now - 2 * DAY,
        seen: now - MINUTE,
      },
      {
        id: 'ses-d2',
        methods: ['passkey'],
        agent: AGENTS.safariPhone,
        country: 'CO',
        opened: now - 4 * DAY,
        seen: now - 2 * HOUR,
      },
      {
        id: 'ses-d3',
        methods: ['password', 'authenticator'],
        agent: AGENTS.firefoxLinux,
        country: 'ES',
        opened: now - 12 * DAY,
        seen: now - 9 * DAY,
      },
    ],
  },
  ...['Sara Peña', 'Andrés Lara', 'Camila Gómez', 'Julián Torres', 'Marta Cano', 'Pablo Ruiz', 'Elena Díaz'].map(
    (name, index) => ({
      user_id: `user-${index + 3}`,
      display_name: name,
      email: `${name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[^a-z ]/g, '')
        .replace(' ', '.')}@acme.example`,
      items: [
        {
          id: `ses-${index + 3}`,
          methods: ['password'],
          agent: AGENTS.chromeWindows,
          country: 'CO',
          opened: now - (index + 2) * DAY,
          seen: now - (index + 1) * 3 * HOUR,
        },
      ],
    }),
  ),
];

/** The stand-in of the sessions of the members: lists, searches, pages and closes what it holds. */
function memberSessionServiceOf({ store, fails, guarded, canClose }) {
  const rowOf = (person) => ({
    user_id: person.user_id,
    display_name: person.display_name,
    email: person.email,
    is_me: Boolean(person.is_me),
    sessions: person.items.length,
    last_seen_at: Math.max(...person.items.map((item) => item.seen)),
    oldest_authenticated_at: Math.min(...person.items.map((item) => item.opened)),
  });
  const sessionOf = (item) => ({
    id: item.id,
    methods: item.methods,
    authenticated_at: item.opened,
    last_seen_at: item.seen,
    client: { user_agent: item.agent, country: item.country },
    is_current: Boolean(item.is_current),
  });
  const open = () => store.sessionPeople.filter((person) => person.items.length);

  return {
    get: async ({ queryselector, search, text = '', page = 1, pageSize = 25 }) => {
      if (queryselector === 'user-id') {
        const person = store.sessionPeople.find((entry) => entry.user_id === search);

        if (fails('personSessions') || !person) {
          return refused(person ? 500 : 404);
        }

        return ok({
          items: person.items.map(sessionOf),
          totalItems: person.items.length,
          user: { user_id: person.user_id, display_name: person.display_name, email: person.email },
          is_me: Boolean(person.is_me),
          can_close: canClose,
        });
      }

      if (fails('sessions')) {
        return refused(500);
      }

      const wanted = String(text).trim().toLowerCase();
      const rows = open()
        .filter((person) => !wanted || `${person.display_name} ${person.email}`.toLowerCase().includes(wanted))
        .map(rowOf)
        .sort((left, right) => right.last_seen_at - left.last_seen_at);

      return ok({
        items: rows.slice((page - 1) * pageSize, page * pageSize),
        totalItems: rows.length,
        totalPages: Math.max(1, Math.ceil(rows.length / pageSize)),
        currentPage: page,
        pageSize,
        sessions: rows.reduce((total, row) => total + row.sessions, 0),
        oldest_authenticated_at: rows.length ? Math.min(...rows.map((row) => row.oldest_authenticated_at)) : 0,
        is_complete: true,
        can_close: canClose,
      });
    },
    close: guarded(async ({ user_id: userId, id }) => {
      if (fails('closeSession')) {
        return refused(500);
      }

      const person = store.sessionPeople.find((entry) => entry.user_id === userId);
      const closing = person.items.filter((item) => !item.is_current && (!id || item.id === id));

      person.items = person.items.filter((item) => !closing.includes(item));

      return ok({ closed: closing.length });
    }),
  };
}

export function organizationServicesOf({
  state = 'full',
  allowed = ['identity_providers.read', 'identity_providers.manage', 'users.read', 'users.manage'],
  isProofFresh = true,
  isDirectoryOn = true,
  failing = [],
  locksOut = false,
  neverAnswers = false,
  sessionPeople = 'many',
} = {}) {
  const everyone = sessionPeopleOf(Date.now());
  const store = {
    ...STATES[state](),
    sequence: 0,
    calls: [],
    sessionPeople: { many: everyone, onlyMe: [{ ...everyone[0], items: everyone[0].items.slice(0, 1) }], none: [] }[
      sessionPeople
    ],
  };
  const fails = (name) => failing.includes(name);
  const guarded = (build) => async (payload) => {
    store.calls.push(payload);

    return isProofFresh ? build(payload) : proofNeeded();
  };
  const nextId = (prefix) => `${prefix}-new-${(store.sequence += 1)}`;
  const never = () => new Promise(() => {});

  return {
    calls: store.calls,
    accessRuleService: {
      evaluate: async ({ permission }) => {
        if (neverAnswers) {
          return never();
        }

        return fails('access') ? refused(500) : ok({ decision: allowed.includes(permission) ? 'allow' : 'deny' });
      },
      get: async ({ queryselector }) => {
        if (queryselector === 'catalogs') {
          return ok(RULE_CATALOGS);
        }

        return fails('rules') ? refused(500) : listOf(store.rules);
      },
      create: guarded(async (payload) => {
        if (locksOut) {
          return refused(409, 'This rule would lock you out');
        }

        if (fails('saveRule')) {
          return refused(500);
        }

        const rule = { ...payload, id: nextId('rule') };

        store.rules = [...store.rules, rule];

        return ok(rule);
      }),
      update: guarded(async (payload) => {
        if (locksOut) {
          return refused(409, 'This rule would lock you out');
        }

        store.rules = store.rules.map((rule) => (rule.id === payload.id ? { ...rule, ...payload } : rule));

        return ok(payload);
      }),
      remove: guarded(async ({ id }) => {
        store.rules = store.rules.filter((rule) => rule.id !== id);

        return ok({ id });
      }),
    },
    claimService: {
      getByParameters: async () =>
        ok({
          permissions: {
            'users.manage': { id: 2, name: 'users.manage', title: 'Manage people' },
            'identity_providers.manage': { id: 9, name: 'identity_providers.manage', title: 'Manage identity providers' },
          },
        }),
    },
    roleService: {
      getByParameters: async () =>
        listOf([
          { slug: 'organization_admin', name: 'Administrator' },
          { slug: 'organization_member', name: 'Member' },
        ]),
    },
    connectorService: {
      resolveBaseUrl: () => API,
      get: async ({ queryselector }) => {
        if (queryselector === 'catalogs') {
          return ok(CONNECTOR_CATALOGS);
        }

        if (queryselector === 'service-provider') {
          return ok({
            entity_id: `${API}/saml/metadata/oip-okta`,
            acs_url: `${API}/security/auth/federated/saml/acs`,
            metadata: '<EntityDescriptor/>',
          });
        }

        return fails('connectors') ? refused(500) : listOf(store.connectors);
      },
      create: guarded(async (payload) => {
        const type = CONNECTOR_CATALOGS.provider_types[payload.provider_type.name];
        const connector = { ...payload, id: nextId('oip'), provider_type: type, created: { timestamp: Date.now() } };

        store.connectors = [...store.connectors, connector];

        return ok(connector);
      }),
      update: guarded(async (payload) => {
        store.connectors = store.connectors.map((connector) =>
          connector.id === payload.id ? { ...connector, ...payload } : connector,
        );

        return ok(payload);
      }),
      remove: guarded(async ({ id }) => {
        store.connectors = store.connectors.filter((connector) => connector.id !== id);

        return ok({ id });
      }),
    },
    domainService: {
      get: async () => listOf(store.domains),
      create: guarded(async ({ domain }) => {
        if (/gmail\.com$/.test(domain)) {
          return refused(400, 'Public mail domain');
        }

        const claimed = {
          id: nextId('dom'),
          domain,
          state: { name: 'pending' },
          verification: { record_name: `_veripass-challenge.${domain}`, record_value: 'veripass-domain-verification=story' },
        };

        store.domains = [...store.domains, claimed];

        return ok(claimed);
      }),
      verify: guarded(async ({ id }) => {
        const domain = store.domains.find((entry) => entry.id === id);

        if (domain.domain === 'acme-labs.co') {
          return refused(409, 'The DNS record was not found');
        }

        const proved = { ...domain, state: { name: 'verified' }, verified_at: Date.now() };

        store.domains = store.domains.map((entry) => (entry.id === id ? proved : entry));

        return ok(proved);
      }),
      remove: guarded(async ({ id }) => {
        store.domains = store.domains.filter((entry) => entry.id !== id);

        return ok({ id });
      }),
    },
    scimTokenService: {
      get: async ({ queryselector }) =>
        queryselector === 'catalogs'
          ? ok({ is_enabled: isDirectoryOn, address: `${API}/scim/v2`, max_tokens: 5 })
          : listOf(store.keys),
      create: guarded(async ({ name, expires_at: expiresAt }) => {
        const key = { id: nextId('key'), name, created: { timestamp: Date.now() }, expires_at: expiresAt || null };

        store.keys = [...store.keys, key];

        return ok({ ...key, key: NEW_DIRECTORY_KEY });
      }),
      remove: guarded(async ({ id }) => {
        store.keys = store.keys.filter((key) => key.id !== id);

        return ok({ id });
      }),
    },
    memberSessionService: memberSessionServiceOf({ store, fails, guarded, canClose: allowed.includes('users.manage') }),
    policyService: {
      get: async () => listOf([{ id: 'pol-1', second_factor: { requirement: { name: store.requirement } } }]),
      update: guarded(async ({ second_factor: secondFactor }) => {
        store.requirement = secondFactor.requirement;

        return ok({ id: 'pol-1' });
      }),
    },
  };
}

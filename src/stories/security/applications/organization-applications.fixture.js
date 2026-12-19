/**
 * Stands in for the services of the applications of an organization: an organization kept in
 * memory that answers what the real services answer, so a story reaches any state and its
 * changes stay. Every identifier, secret and key here is made up. Stories only.
 */
export const ORGANIZATION_ID = 'org-acme';
export const ORGANIZATION_NAME = 'Acme Colombia';
export const API = 'https://api.veripass.example';
export const DIRECTORY_API = 'https://api.acme.example/directorio';
export const NEW_CLIENT_SECRET = 'vps_story_secret_shown_once_0000';
export const NEW_PRODUCT_KEY = 'vps_story_key_shown_once_00000000';

const HOUR = 60 * 60 * 1000;
const dayAt = (year, month, day) => new Date(year, month - 1, day, 10, 0, 0).getTime();
const ok = (result) => ({ success: true, status: 200, result, transport: {} });
const refused = (status, message = '') => ({ success: false, status, result: null, message, transport: {} });
const proofNeeded = () => ({ success: false, status: 401, result: null, transport: { stepUp: { maxAgeSeconds: 300 } } });
const listOf = (items) => ok({ items, totalItems: items.length });
const named = (id, name, title = name) => ({ id, name, title });
const ACTIVE = named(1, 'active', 'Active');
const DELETED = named(3, 'deleted', 'Deleted');

const KINDS = {
  machine: named(1, 'machine', 'Machine'),
  public: named(2, 'public', 'Public'),
  confidential: named(3, 'confidential', 'Confidential'),
  agent: named(4, 'agent', 'Agent'),
};

const PERMISSIONS = {
  'organization.read': { id: 1, name: 'organization.read', title: 'Ver la organización' },
  'members.read': { id: 2, name: 'members.read', title: 'Ver miembros' },
  'teams.read': { id: 3, name: 'teams.read', title: 'Ver equipos' },
  'members.manage': { id: 4, name: 'members.manage', title: 'Administrar miembros' },
};

const PEOPLE = {
  'user-laura': { id: 'user-laura', profile: { display_name: 'Laura Gómez' } },
  'user-diego': { id: 'user-diego', profile: { display_name: 'Diego Rojas' } },
  'user-marta': { id: 'user-marta', profile: { display_name: 'Marta Pineda' } },
  'user-andres': { id: 'user-andres', profile: { first_name: 'Andrés', last_name: 'Lara' } },
  'user-admin': { id: 'user-admin', profile: { display_name: 'Camila Ortiz' } },
};

const clientOf = (fields) => ({
  status: ACTIVE,
  organization_id: ORGANIZATION_ID,
  description: '',
  redirect_uris: [],
  post_logout_redirect_uris: [],
  permissions: [],
  resources: [],
  secret_hint: '',
  secret_rotated_at: fields.created?.timestamp || null,
  previous_secret_expires_at: null,
  registered_by: 'user-admin',
  ...fields,
});

const fullState = () => ({
  clients: [
    clientOf({
      id: 'vpc_story0000000000000000001',
      name: 'Portal de clientes',
      description: 'Donde los clientes consultan sus pedidos',
      kind: KINDS.confidential,
      created: { timestamp: dayAt(2026, 12, 2) },
      redirect_uris: ['https://portal.acme.example/callback'],
      post_logout_redirect_uris: ['https://portal.acme.example/salida'],
      resources: [DIRECTORY_API],
      secret_hint: '7f2a',
    }),
    clientOf({
      id: 'vpc_story0000000000000000002',
      name: 'App móvil de Acme',
      kind: KINDS.public,
      created: { timestamp: dayAt(2026, 12, 9) },
      redirect_uris: ['com.acme.app:/callback'],
    }),
    clientOf({
      id: 'vpc_story0000000000000000003',
      name: 'Conciliación nocturna',
      kind: KINDS.machine,
      created: { timestamp: dayAt(2026, 12, 11) },
      resources: [DIRECTORY_API],
      permissions: ['members.read', 'teams.read'],
      secret_hint: 'c0d3',
    }),
    clientOf({
      id: 'vpc_story0000000000000000004',
      name: 'Asistente de soporte',
      kind: KINDS.agent,
      created: { timestamp: dayAt(2026, 12, 11) },
      secret_hint: '91ab',
    }),
  ],
  resources: [
    {
      id: 'res-directory',
      status: ACTIVE,
      created: { timestamp: dayAt(2026, 12, 2) },
      organization_id: ORGANIZATION_ID,
      identifier: DIRECTORY_API,
      name: 'API del directorio de Acme',
      permissions: ['organization.read', 'members.read', 'teams.read'],
      access_token_seconds: 600,
      signing_algorithm: named(1, 'ES256'),
    },
  ],
  keys: [
    {
      id: 'key-1',
      status: ACTIVE,
      name: 'Backend de pedidos',
      kind: named(2, 'service', 'Service'),
      key_hint: 'vps_k2m9…7f2a',
      project_id: 'proj-commerce',
      last_used_at: Date.now() - 2 * HOUR,
    },
    {
      id: 'key-2',
      status: ACTIVE,
      name: 'Pantalla del portal de clientes',
      kind: named(1, 'publishable', 'Publishable'),
      key_hint: 'vpp_x4t1…c0d3',
      project_id: 'proj-commerce',
      last_used_at: Date.now() - 3 * HOUR,
      expires_at: dayAt(2027, 3, 11),
    },
    { id: 'key-3', status: ACTIVE, name: 'Integración contable', key_hint: '', project_id: 'proj-commerce' },
    { id: 'key-4', status: ACTIVE, name: 'Llave personal de Laura', kind: named(3, 'personal', 'Personal') },
    {
      id: 'key-5',
      status: ACTIVE,
      name: 'Llave ya revocada',
      kind: named(2, 'service', 'Service'),
      revoked_at: dayAt(2026, 11, 1),
    },
  ],
  grants: [
    grantOf('consent-1', 'user-laura', 'vpc_story0000000000000000001', 'Portal de clientes', dayAt(2026, 12, 3)),
    grantOf('consent-2', 'user-diego', 'vpc_story0000000000000000001', 'Portal de clientes', dayAt(2026, 12, 5)),
    grantOf('consent-3', 'user-marta', 'vpc_story0000000000000000002', 'App móvil de Acme', dayAt(2026, 12, 10)),
    {
      ...grantOf('consent-4', 'user-andres', 'vpc_story_external_assistant', 'Asistente externo', dayAt(2026, 12, 12)),
      resources: [{ identifier: DIRECTORY_API, name: 'API del directorio de Acme', permissions: ['members.read', 'teams.read'] }],
    },
  ],
  projects: [{ id: 'proj-commerce', name: 'Acme Comercio', status: ACTIVE }],
  products: [{ id: 'app-store', name: 'Tienda en línea', project_id: 'proj-commerce', status: ACTIVE }],
});

function grantOf(id, userId, clientId, clientName, grantedAt) {
  return {
    id,
    status: ACTIVE,
    user_id: userId,
    client_id: clientId,
    client_name: clientName,
    organization_id: ORGANIZATION_ID,
    scopes: ['openid', 'profile', 'email'],
    resources: [],
    granted_at: grantedAt,
  };
}

const STATES = {
  full: fullState,
  empty: () => ({ ...fullState(), clients: [], resources: [], keys: [], grants: [] }),
  noGrants: () => ({ ...fullState(), grants: [] }),
  noProjects: () => ({ ...fullState(), projects: [], products: [] }),
};

const isHttps = (address) => String(address).startsWith('https://');

/**
 * @param {Object} [options]
 * @param {string} [options.state='full'] `full`, `empty`, `noGrants` or `noProjects`.
 * @param {string[]} [options.allowed] The permissions the person holds. All four by default.
 * @param {boolean} [options.isProofFresh=true] False makes every change that asks for a proof ask for it first.
 * @param {string[]} [options.failing] Names of calls that fail: `access`, `clients`, `resources`, `keys`, `grants`, `rotate`.
 * @param {boolean} [options.neverAnswers=false] The first reading never comes back.
 */
export function organizationApplicationsServicesOf({
  state = 'full',
  allowed = ['applications.read', 'applications.manage', 'api_keys.read', 'api_keys.manage'],
  isProofFresh = true,
  failing = [],
  neverAnswers = false,
} = {}) {
  const store = { ...STATES[state](), sequence: 0, calls: [] };
  const fails = (name) => failing.includes(name);
  const guarded = (build) => async (payload) => {
    store.calls.push(payload);

    return isProofFresh ? build(payload) : proofNeeded();
  };
  const direct = (build) => async (payload) => {
    store.calls.push(payload);

    return build(payload);
  };
  const next = () => String((store.sequence += 1)).padStart(2, '0');
  const live = (items) => items.filter((item) => item.status?.name !== 'deleted');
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
    },
    claimService: { getByParameters: async () => ok({ permissions: PERMISSIONS }) },
    userService: {
      getByParameters: async ({ search }) => (PEOPLE[search] ? ok(PEOPLE[search]) : refused(404)),
    },
    projectService: { getByParameters: async () => listOf(store.projects) },
    productService: { getByParameters: async () => listOf(store.products) },
    clientService: {
      resolveBaseUrl: () => API,
      get: async ({ queryselector }) => {
        if (queryselector === 'catalogs') {
          return ok({ kinds: KINDS });
        }

        return fails('clients') ? refused(500) : listOf(live(store.clients));
      },
      create: guarded(async (payload) => {
        const isServer = payload.kind === 'confidential';

        if (isServer && !(payload.redirect_uris || []).every(isHttps)) {
          return refused(400, 'A confidential client only takes https redirect addresses');
        }

        const client = clientOf({
          ...payload,
          id: `vpc_story00000000000000new${next()}`,
          kind: KINDS[payload.kind],
          created: { timestamp: Date.now() },
          secret_hint: payload.kind === 'public' ? '' : '0000',
        });

        store.clients = [...store.clients, client];

        return ok(payload.kind === 'public' ? client : { ...client, secret: NEW_CLIENT_SECRET });
      }),
      update: guarded(async (payload) => {
        store.clients = store.clients.map((client) => (client.id === payload.id ? { ...client, ...payload } : client));

        return ok(store.clients.find((client) => client.id === payload.id));
      }),
      rotateSecret: guarded(async ({ id, keep_previous_seconds: keep }) => {
        if (fails('rotate')) {
          return refused(500);
        }

        store.clients = store.clients.map((client) =>
          client.id === id
            ? {
                ...client,
                secret_hint: '0000',
                secret_rotated_at: Date.now(),
                previous_secret_expires_at: keep ? Date.now() + keep * 1000 : null,
              }
            : client,
        );

        return ok({ ...store.clients.find((client) => client.id === id), secret: NEW_CLIENT_SECRET });
      }),
      remove: guarded(async ({ id }) => {
        store.clients = store.clients.map((client) => (client.id === id ? { ...client, status: DELETED } : client));
        store.grants = store.grants.filter((grant) => grant.client_id !== id);

        return ok({ id });
      }),
    },
    resourceService: {
      get: async ({ queryselector }) => {
        if (queryselector === 'catalogs') {
          return ok({
            signing_algorithms: { es256: named(1, 'ES256'), mldsa65: named(2, 'ML-DSA-65') },
            access_token_seconds: { min: 60, max: 3600 },
          });
        }

        if (queryselector === 'platform') {
          return listOf([]);
        }

        return fails('resources') ? refused(500) : listOf(live(store.resources));
      },
      create: direct(async (payload) => {
        if (live(store.resources).some((resource) => resource.identifier === payload.identifier)) {
          return refused(409, 'A resource with that identifier already exists');
        }

        const resource = {
          ...payload,
          id: `res-new-${next()}`,
          status: ACTIVE,
          created: { timestamp: Date.now() },
          signing_algorithm: named(1, payload.signing_algorithm || 'ES256'),
        };

        store.resources = [...store.resources, resource];

        return ok(resource);
      }),
      update: direct(async (payload) => {
        store.resources = store.resources.map((resource) =>
          resource.id === payload.id
            ? {
                ...resource,
                ...payload,
                signing_algorithm: named(1, payload.signing_algorithm || resource.signing_algorithm.name),
              }
            : resource,
        );

        return ok(payload);
      }),
      remove: direct(async ({ id }) => {
        store.resources = store.resources.map((resource) => (resource.id === id ? { ...resource, status: DELETED } : resource));

        return ok({ id });
      }),
    },
    apiKeyService: {
      list: async () => (fails('keys') ? refused(500) : listOf(live(store.keys))),
      issue: guarded(async (payload) => {
        const key = {
          id: `key-new-${next()}`,
          status: ACTIVE,
          name: payload.name,
          kind: named(1, payload.kind),
          key_hint: payload.kind === 'publishable' ? 'vpp_stor…0000' : 'vps_stor…0000',
          project_id: payload.project_id,
          app_id: payload.app_id || '',
          expires_at: payload.expires_at || null,
        };

        store.keys = [...store.keys, key];

        return ok({ ...key, key: NEW_PRODUCT_KEY });
      }),
      revoke: guarded(async ({ id }) => {
        store.keys = store.keys.map((key) => (key.id === id ? { ...key, status: DELETED, revoked_at: Date.now() } : key));

        return ok({ id });
      }),
    },
    consentService: {
      get: async () => (fails('grants') ? refused(500) : listOf(store.grants)),
      remove: direct(async ({ id }) => {
        store.grants = store.grants.filter((grant) => grant.id !== id);

        return ok({ id });
      }),
    },
  };
}

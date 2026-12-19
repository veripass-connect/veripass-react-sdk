/**
 * Stand-ins of the services of the security log, for the stories: a chain of 12,840 entries with
 * 17 seals, of which the screen reads the newest. Every value is made up.
 */
export const ORGANIZATION_ID = 'org-acme';
export const ORGANIZATION_NAME = 'Acme Colombia';
export const TOTAL_ENTRIES = 12840;
export const BROKEN_SEQUENCE = 8120;

const DAY = 24 * 60 * 60 * 1000;
const FILE_ENTRIES = 5000;
const ok = (result) => ({ success: true, status: 200, result, transport: {} });
const refused = (status) => ({ success: false, status, result: null, transport: {} });
const named = (id, name, title = name) => ({ id, name, title });
const never = () => new Promise(() => {});
const hashOf = (sequence) => `${String(sequence).padStart(8, '0')}a3f19c0d7e5b24866f0c1d9e8a7b6c5d4e3f2a1b0c9d8e7f6a5b4c3d`;
const todayAt = (hour, minute, second = 0, daysAgo = 0) => {
  const moment = new Date(Date.now() - daysAgo * DAY);

  moment.setHours(hour, minute, second, 0);

  return moment.getTime();
};
const utcDay = (daysAgo) => new Date(Date.now() - daysAgo * DAY).toISOString().slice(0, 10);

const ACTIONS = {
  signIn: named(1, 'sign_in', 'Sign-in'),
  secondStep: named(2, 'second_step', 'Second step'),
  change: named(3, 'change', 'Change'),
  accessDenied: named(4, 'access_denied', 'Access denied'),
  policyDecision: named(5, 'policy_decision', 'Policy decision'),
  directoryChange: named(6, 'directory_change', 'Directory change'),
  delegation: named(7, 'delegation', 'Delegation'),
  sessionsClosed: named(8, 'sessions_closed', 'Sessions closed'),
  logRead: named(9, 'log_read', 'Log read'),
  logSealed: named(10, 'log_sealed', 'Log sealed'),
  consent: named(11, 'consent', 'Consent'),
  tokenGrant: named(12, 'token_grant', 'Token grant'),
  tokenRevoked: named(13, 'token_revoked', 'Token revoked'),
};
const OUTCOMES = {
  success: named(1, 'success', 'Done'),
  failure: named(2, 'failure', 'Failed'),
  denied: named(3, 'denied', 'Refused'),
  challenged: named(4, 'challenged', 'Asked to verify'),
};
const PEOPLE = {
  'usr-laura': { id: 'usr-laura', display_name: 'Laura Gómez', first_name: 'Laura', last_name: 'Gómez' },
  'usr-andres': { id: 'usr-andres', display_name: 'Andrés Rojas', first_name: 'Andrés', last_name: 'Rojas' },
  'usr-carlos': { id: 'usr-carlos', display_name: 'Carlos Peña', first_name: 'Carlos', last_name: 'Peña' },
};
const PERMISSIONS = {
  apiKeysManage: { id: 1, name: 'api_keys.manage', title: 'Administrar llaves' },
  membersManage: { id: 2, name: 'members.manage', title: 'Administrar miembros' },
  ordersRead: { id: 3, name: 'orders.read', title: 'Ver pedidos' },
};
const CLIENTS = [
  { id: 'cli-agent', name: 'Asistente de compras' },
  { id: 'cli-app', name: 'Portal de proveedores' },
];
const RESOURCES = [{ id: 'res-1', identifier: 'https://api.acme.example/pedidos', name: 'API de pedidos' }];
const CHROME_WINDOWS =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const SAFARI_MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15';
const fromColombia = { ip_address: '190.24.10.8', country: 'CO', user_agent: SAFARI_MAC };

const entryOf = ({ sequence, at, action, outcome = 'success', actor, target = {}, origin = fromColombia, detail = {} }) => ({
  id: `sae-${sequence}`,
  chain: ORGANIZATION_ID,
  sequence,
  occurred_at: at,
  action: ACTIONS[action],
  outcome: OUTCOMES[outcome],
  organization_id: ORGANIZATION_ID,
  actor,
  target,
  origin,
  detail,
  previous_hash: hashOf(sequence - 1),
  hash: hashOf(sequence),
});
const person = (id) => ({ kind: 'person', user_id: id, session_id: 'ses-story' });

const recentEntries = () => [
  entryOf({
    sequence: 12840,
    at: todayAt(14, 32),
    action: 'signIn',
    actor: person('usr-laura'),
    detail: { methods: ['passkey'] },
  }),
  entryOf({
    sequence: 12835,
    at: todayAt(14, 10, 22),
    action: 'signIn',
    outcome: 'denied',
    actor: person('usr-carlos'),
    origin: { ip_address: '34.86.1.20', country: 'US', user_agent: CHROME_WINDOWS },
    detail: {
      reason: 'access_rule_denied',
      rules: [{ id: 'sar-1', name: 'Solo desde Colombia', effect: 'deny' }],
      methods: ['password'],
    },
  }),
  entryOf({
    sequence: 12829,
    at: todayAt(11, 5, 9),
    action: 'change',
    actor: person('usr-andres'),
    target: { id: 'sak-41c07d9a2be5' },
    detail: { route: 'POST /security/api-key', permission: 'api_keys.manage', status: 200 },
  }),
  entryOf({
    sequence: 12820,
    at: todayAt(10, 41, 30),
    action: 'delegation',
    actor: { kind: 'agent', client_id: 'cli-agent' },
    target: { user_id: 'usr-laura' },
    origin: { ip_address: '10.20.4.7', country: null, user_agent: '' },
    detail: { resource: 'https://api.acme.example/pedidos', permissions: ['orders.read'], seconds: 300 },
  }),
  entryOf({
    sequence: 12811,
    at: todayAt(9, 30),
    action: 'directoryChange',
    actor: { kind: 'directory', key_id: 'sak-directory' },
    target: { id: 'usr-new', collection: 'Users' },
    origin: { ip_address: '52.14.80.3', country: 'US', user_agent: '' },
    detail: { method: 'POST', status: 201 },
  }),
  entryOf({
    sequence: 12342,
    at: todayAt(16, 3, 0, 1),
    action: 'policyDecision',
    outcome: 'denied',
    actor: person('usr-carlos'),
    detail: {
      route: 'DELETE /user/management',
      permission: 'members.manage',
      rules: [{ id: 'sar-2', name: 'Fuera de horario' }],
    },
  }),
  entryOf({
    sequence: 12301,
    at: todayAt(15, 20, 0, 1),
    action: 'sessionsClosed',
    actor: { kind: 'system' },
    target: { user_id: 'usr-laura' },
    origin: {},
    detail: { reason: 'credential_change', sessions: 3 },
  }),
  entryOf({
    sequence: 12214,
    at: todayAt(11, 47, 0, 1),
    action: 'consent',
    actor: person('usr-laura'),
    target: { type: 'oauth_client', id: 'cli-app', user_id: 'usr-laura' },
    detail: { given: true },
  }),
  entryOf({
    sequence: 11932,
    at: todayAt(9, 12, 0, 1),
    action: 'accessDenied',
    outcome: 'denied',
    actor: person('usr-carlos'),
    detail: { route: 'GET /security/audit/organization-id', permission: 'audit.read', reason: 'missing_permission' },
  }),
  entryOf({
    sequence: 11640,
    at: todayAt(17, 30, 0, 2),
    action: 'logRead',
    actor: person('usr-andres'),
    detail: { read: 'verify', entries_checked: 11640, seals_checked: 15 },
  }),
  entryOf({
    sequence: 11602,
    at: todayAt(8, 2, 0, 2),
    action: 'signIn',
    outcome: 'challenged',
    actor: person('usr-laura'),
    detail: { methods: ['password'] },
  }),
];

const olderEntries = (page) =>
  Array.from({ length: 5 }, (unused, index) =>
    entryOf({
      sequence: 11600 - (page - 2) * 5 - index,
      at: todayAt(12, index, 0, 3 + page),
      action: 'signIn',
      actor: person('usr-andres'),
    }),
  );

const sealsOf = (count) =>
  Array.from({ length: count }, (unused, index) => {
    const last = 12342 - index * 742;

    return {
      id: `sas-${count - index}`,
      chain: ORGANIZATION_ID,
      organization_id: ORGANIZATION_ID,
      day: utcDay(index + 1),
      first_sequence: Math.max(1, last - 741),
      last_sequence: last,
      last_hash: hashOf(last),
      entry_count: Math.min(742, last),
      previous_seal_hash: index < count - 1 ? hashOf(900000 + index) : null,
      sealed_at: Date.UTC(2026, 11, 18 - index, 0, 4),
      hash: hashOf(800000 + index),
      signatures: [
        { algorithm: 'ES256', key_id: 'key-es256', value: 'story' },
        { algorithm: 'ML-DSA-65', key_id: 'key-mldsa', value: 'story' },
      ],
    };
  });

const STATES = {
  full: () => ({ entries: recentEntries(), total: 5204, seals: sealsOf(17), chain: TOTAL_ENTRIES, unsealed: 498 }),
  new: () => ({
    entries: [
      entryOf({ sequence: 2, at: todayAt(9, 40), action: 'signIn', actor: person('usr-laura') }),
      entryOf({
        sequence: 1,
        at: todayAt(9, 38),
        action: 'change',
        actor: { kind: 'platform' },
        detail: { route: 'POST /organization' },
      }),
    ],
    total: 2,
    seals: [],
    chain: 2,
    unsealed: 2,
  }),
};

/**
 * @param {Object} [options]
 * @param {'full'|'new'} [options.state='full'] What the log holds.
 * @param {string[]} [options.allowed] The permissions the person holds.
 * @param {string[]} [options.failing] What fails: `access`, `entries`, `seals`, `verify`, `export`.
 * @param {boolean} [options.neverAnswers] The service never says whether the person may read.
 * @param {boolean} [options.isBroken] The chain does not hold from `BROKEN_SEQUENCE`.
 * @param {boolean} [options.isVerifySlow] A verification never ends.
 * @param {boolean} [options.isExportSlow] An export stops answering at its second file.
 * @param {boolean} [options.isEntryMissing] An entry asked by its number is not there.
 */
export function organizationAuditServicesOf({
  state = 'full',
  allowed = ['audit.read', 'applications.read'],
  failing = [],
  neverAnswers = false,
  isBroken = false,
  isVerifySlow = false,
  isExportSlow = false,
  isEntryMissing = false,
} = {}) {
  const store = { ...STATES[state](), calls: [] };
  const fails = (name) => failing.includes(name);
  const can = (permission) => allowed.includes(permission);

  const list = (query) => {
    if (query.sequence) {
      const found = store.entries.find((entry) => entry.sequence === Number(query.sequence));
      const made = entryOf({
        sequence: Number(query.sequence),
        at: todayAt(10, 0, 0, 9),
        action: 'change',
        actor: person('usr-andres'),
        detail: { route: 'PATCH /organization', permission: 'members.manage', status: 200 },
      });

      return ok({ items: isEntryMissing ? [] : [found || made], totalItems: isEntryMissing ? 0 : 1 });
    }

    const isNarrowed = Boolean(query.action || query.outcome || query.actor);
    const matching = store.entries.filter(
      (entry) =>
        (!query.action || entry.action.name === query.action) &&
        (!query.outcome || entry.outcome.name === query.outcome) &&
        (!query.actor || entry.actor.user_id === query.actor),
    );

    if (query.pageSize === 1) {
      return ok({ items: [{ ...store.entries[0], sequence: store.chain }], totalItems: store.chain });
    }

    if (isNarrowed || store.total <= store.entries.length) {
      return ok({ items: matching, totalItems: matching.length });
    }

    return ok({ items: query.page > 1 ? olderEntries(query.page) : matching, totalItems: store.total });
  };

  const exportPart = (from) => {
    const last = Math.min(store.chain, from + FILE_ENTRIES - 1);

    return ok({
      chain: ORGANIZATION_ID,
      from,
      previous_hash: from > 1 ? hashOf(from - 1) : null,
      entries: Array.from({ length: last - from + 1 }, (unused, index) => ({
        sequence: from + index,
        hash: hashOf(from + index),
      })),
      seals: store.seals,
      keys: [{ key_id: 'key-es256', algorithm: 'ES256' }],
      next_from: last < store.chain ? last + 1 : null,
    });
  };

  const byselector = {
    'organization-id': (query) => (fails('entries') ? refused(500) : list(query)),
    id: (query) => ok(store.entries.find((entry) => entry.id === query.search) || null),
    seals: () => (fails('seals') ? refused(500) : ok({ items: store.seals, totalItems: store.seals.length })),
    catalogs: () => ok({ actions: ACTIONS, outcomes: OUTCOMES, is_enabled: true }),
    verify: () => {
      if (isVerifySlow) {
        return never();
      }

      if (fails('verify')) {
        return refused(500);
      }

      return ok({
        valid: !isBroken,
        chain: ORGANIZATION_ID,
        first_sequence: 1,
        last_sequence: isBroken ? BROKEN_SEQUENCE - 1 : store.chain,
        entries_checked: isBroken ? BROKEN_SEQUENCE - 1 : store.chain,
        seals_checked: isBroken ? 10 : store.seals.length,
        unsealed_entries: isBroken ? 0 : store.unsealed,
        broken: isBroken ? { sequence: BROKEN_SEQUENCE, reason: 'entry_changed' } : null,
        next_from: null,
      });
    },
    export: (query) => {
      if (fails('export')) {
        return refused(500);
      }

      return isExportSlow && Number(query.from) > 1 ? never() : exportPart(Number(query.from) || 1);
    },
  };

  return {
    calls: store.calls,
    accessRuleService: {
      evaluate: async ({ permission }) => {
        if (neverAnswers) {
          return never();
        }

        return fails('access') ? refused(500) : ok({ decision: can(permission) ? 'allow' : 'deny' });
      },
    },
    auditService: {
      get: async (query) => {
        store.calls.push(query);

        return byselector[query.queryselector]?.(query) || refused(400);
      },
    },
    claimService: { getByParameters: async () => ok({ permissions: PERMISSIONS }) },
    clientService: {
      get: async () => (can('applications.read') ? ok({ items: CLIENTS, totalItems: CLIENTS.length }) : refused(403)),
    },
    resourceService: {
      get: async () => (can('applications.read') ? ok({ items: RESOURCES, totalItems: RESOURCES.length }) : refused(403)),
    },
    userService: {
      getByParameters: async ({ search }) => (PEOPLE[search] ? ok(PEOPLE[search]) : refused(404)),
    },
  };
}

/**
 * What the screens of the security of an organization read and write, as pure functions: nothing
 * here touches the network, the storage or React.
 */
export const ORGANIZATION_SECTIONS = Object.freeze({
  providers: 'providers',
  domains: 'domains',
  directory: 'directory',
  twoStep: 'two_step',
  rules: 'rules',
  sessions: 'sessions',
});

/** The permissions the panel asks about, by what they let a person do. */
export const ORGANIZATION_PERMISSIONS = Object.freeze({
  providersRead: 'identity_providers.read',
  providersManage: 'identity_providers.manage',
  peopleRead: 'users.read',
  peopleManage: 'users.manage',
});

export const PROVIDER_TYPES = Object.freeze({
  entra: 'entra_oidc',
  google: 'google_oidc',
  oidc: 'oidc',
  oauth2: 'oauth2',
  saml: 'saml',
  ldap: 'ldap',
});

export const PROTOCOLS = Object.freeze({ oidc: 'oidc', oauth2: 'oauth2', saml: 'saml', ldap: 'ldap' });

const PROTOCOL_OF_TYPE = Object.freeze({
  [PROVIDER_TYPES.entra]: PROTOCOLS.oidc,
  [PROVIDER_TYPES.google]: PROTOCOLS.oidc,
  [PROVIDER_TYPES.oidc]: PROTOCOLS.oidc,
  [PROVIDER_TYPES.oauth2]: PROTOCOLS.oauth2,
  [PROVIDER_TYPES.saml]: PROTOCOLS.saml,
  [PROVIDER_TYPES.ldap]: PROTOCOLS.ldap,
});

/** `entra_only` is the stored name of "only through an external provider", whatever the provider. */
export const AUTH_MODES = Object.freeze({ hybrid: 'hybrid', externalOnly: 'entra_only', localOnly: 'local_only' });

/** The statuses of a connector this form reads. Nobody signs in with a draft. */
export const CONNECTOR_STATUSES = Object.freeze({ active: 'active', inactive: 'inactive', draft: 'draft' });
export const CLIENT_AUTHENTICATION = Object.freeze({ post: 'client_secret_post', basic: 'client_secret_basic', none: 'none' });
export const CONNECTOR_TABS = Object.freeze({
  connection: 'connection',
  person: 'person',
  access: 'access',
  provider: 'provider',
});
export const DOMAIN_STATES = Object.freeze({ pending: 'pending', verified: 'verified' });
export const REQUIREMENTS = Object.freeze({ optional: 'optional', required: 'required' });
export const RULE_EFFECTS = Object.freeze({ deny: 'deny', stepUp: 'step_up' });
export const RULE_EVENTS = Object.freeze({ signIn: 'sign_in', action: 'action' });
export const RULE_TABS = Object.freeze({ what: 'what', when: 'when' });
export const MATCHES = Object.freeze({ inside: 'inside', outside: 'outside' });
export const CONDITION_KINDS = Object.freeze({
  networks: 'networks',
  countries: 'countries',
  schedule: 'schedule',
  device: 'device',
  risk: 'risk',
  methods: 'methods',
});

/** Conditions that are only known while signing in: a rule about actions cannot carry them. */
const SIGN_IN_ONLY = [CONDITION_KINDS.risk, CONDITION_KINDS.methods];
const CONDITION_ORDER = Object.values(CONDITION_KINDS);
const STATUS_CONFLICT = 409;
const STATUS_TOO_MANY = 429;
const DAY = 24 * 60 * 60 * 1000;
const DEFAULT_SCOPES = Object.freeze(['openid', 'profile', 'email']);
const DOMAIN_NAME = /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
const NETWORK = /^(\d{1,3}\.){3}\d{1,3}\/\d{1,2}$|^[0-9a-f:]+\/\d{1,3}$/i;
const HOUR = /^([01]\d|2[0-3]):[0-5]\d$/;

const nameOf = (value) => (typeof value === 'string' ? value : value?.name || '');
const listOf = (value) =>
  Array.isArray(value) ? value.filter((entry) => entry !== null && entry !== undefined && entry !== '') : [];
const textOf = (value) => (typeof value === 'string' ? value.trim() : '');
const statusOf = (answer) => Number(answer?.status) || 0;
const momentOf = (value) => {
  const moment = typeof value === 'object' && value !== null ? value.timestamp : value;
  const milliseconds = typeof moment === 'number' ? moment : Number(moment) || Date.parse(moment);

  return Number.isFinite(milliseconds) && milliseconds > 0 ? milliseconds : null;
};

export const protocolOf = (type) => PROTOCOL_OF_TYPE[type] || '';
export const isHttpsAddress = (text) => /^https:\/\/[^\s/]+\S*$/i.test(textOf(text));
export const isDomainName = (text) => DOMAIN_NAME.test(textOf(text).toLowerCase());
export const isNetwork = (text) => NETWORK.test(textOf(text));
export const isHour = (text) => HOUR.test(textOf(text));

/** Whether the person may do something in the organization: a rule that asks to verify first still lets them. */
export const readDecision = (answer) => Boolean(answer?.success) && ['allow', 'challenge'].includes(answer.result?.decision);

/** The first record of an answer that carries one, whether it came alone or in a list. */
export function recordOf(answer) {
  const result = answer?.result;

  if (!answer?.success || !result) {
    return null;
  }

  return Array.isArray(result.items) ? result.items[0] || null : result;
}

/* Identity providers */

export function readConnector(item = {}) {
  const config = item.oidc_config && typeof item.oidc_config === 'object' ? item.oidc_config : {};
  const type = nameOf(item.provider_type);

  return {
    id: item.id || '',
    type,
    protocol: protocolOf(type),
    name: textOf(item.display_name),
    isOn: nameOf(item.status) === CONNECTOR_STATUSES.active,
    isDraft: nameOf(item.status) === CONNECTOR_STATUSES.draft,
    missingSettings: listOf(item.missing_settings),
    mode: nameOf(item.auth_mode),
    isExternalOnly: nameOf(item.auth_mode) === AUTH_MODES.externalOnly,
    domains: listOf(config.domain_hints),
    createdAt: momentOf(item.created),
    hasClientSecret: Boolean(config.has_client_secret),
    hasBindPassword: Boolean(config.has_bind_password),
    config,
    mapping: item.claim_mapping && typeof item.claim_mapping === 'object' ? item.claim_mapping : {},
  };
}

const byName = (entries) =>
  Object.fromEntries(
    Object.values(entries || {})
      .filter((entry) => entry?.name)
      .map((entry) => [entry.name, entry]),
  );

/** The closed lists of the service a connector is built from. */
export function readConnectorCatalogs(answer) {
  const result = answer?.success ? answer.result || {} : {};

  return {
    ok: Boolean(answer?.success),
    types: Object.values(result.provider_types || {})
      .filter((type) => protocolOf(type.name))
      .map((type) => type.name),
    authModes: byName(result.auth_modes),
    statuses: byName(result.statuses),
  };
}

/** Whether a connector can be saved with these catalogs: without its statuses, turning it on or off would be lost. */
export function connectorCatalogsReady(catalogs) {
  return Boolean(catalogs?.ok && catalogs.statuses?.active && catalogs.statuses?.inactive);
}

/** Whether this service keeps a connector as a draft: an older one has no such status. */
export const connectorDraftsAllowed = (catalogs) => Boolean(catalogs?.statuses?.[CONNECTOR_STATUSES.draft]);

/** What a form of a connector edits, flat. A secret is never read: it starts empty and means "keep the stored one". */
export function connectorDraftOf(connector = null, { type = PROVIDER_TYPES.oidc } = {}) {
  const config = connector?.config || {};
  const mapping = connector?.mapping || {};
  const chosen = connector?.type || type;

  return {
    type: chosen,
    name: connector?.name || '',
    mode: connector?.mode || AUTH_MODES.hybrid,
    // Completing a draft means switching it on, unless the person turns it off.
    isOn: connector ? connector.isOn || connector.isDraft : true,
    issuer: textOf(config.issuer),
    tenantId: textOf(config.tenant_id),
    hostedDomain: textOf(config.hosted_domain),
    clientId: textOf(config.client_id),
    clientSecret: '',
    scopes: connector ? listOf(config.scopes) : protocolOf(chosen) === PROTOCOLS.oidc ? [...DEFAULT_SCOPES] : [],
    clientAuth: textOf(config.token_endpoint_auth_method) || CLIENT_AUTHENTICATION.post,
    authorizationEndpoint: textOf(config.authorization_endpoint),
    tokenEndpoint: textOf(config.token_endpoint),
    userinfoEndpoint: textOf(config.userinfo_endpoint),
    entryPoint: textOf(config.entry_point),
    idpIssuer: textOf(config.idp_issuer),
    certificates: listOf(config.idp_certificates),
    forceAuthn: Boolean(config.force_authn),
    signRequests: Boolean(config.sign_requests),
    decryptAssertions: Boolean(config.decrypt_assertions),
    url: textOf(config.url),
    baseDn: textOf(config.base_dn),
    bindDn: textOf(config.bind_dn),
    bindPassword: '',
    loginAttribute: textOf(config.login_attribute),
    objectClass: textOf(config.object_class),
    emailAttribute: textOf(config.email_attribute),
    nameAttribute: textOf(config.name_attribute),
    subjectAttribute: textOf(config.subject_attribute),
    domains: listOf(config.domain_hints),
    returns: listOf(config.allowed_redirect_uris),
    emailClaim: textOf(mapping.email_claim),
    subjectClaim: textOf(mapping.subject_claim),
    nameClaim: textOf(mapping.name_claim),
    givenNameClaim: textOf(mapping.given_name_claim),
    familyNameClaim: textOf(mapping.family_name_claim),
    emailVerifiedClaim: textOf(mapping.email_verified_claim),
  };
}

const TAB_OF_FIELD = Object.freeze({
  name: CONNECTOR_TABS.connection,
  issuer: CONNECTOR_TABS.connection,
  tenantId: CONNECTOR_TABS.connection,
  clientId: CONNECTOR_TABS.connection,
  clientSecret: CONNECTOR_TABS.connection,
  authorizationEndpoint: CONNECTOR_TABS.connection,
  tokenEndpoint: CONNECTOR_TABS.connection,
  userinfoEndpoint: CONNECTOR_TABS.connection,
  entryPoint: CONNECTOR_TABS.connection,
  idpIssuer: CONNECTOR_TABS.connection,
  certificates: CONNECTOR_TABS.connection,
  url: CONNECTOR_TABS.connection,
  baseDn: CONNECTOR_TABS.connection,
  bindDn: CONNECTOR_TABS.connection,
  bindPassword: CONNECTOR_TABS.connection,
  returns: CONNECTOR_TABS.access,
});

/**
 * What a draft is missing before it can be saved: `{ field: problem }`, where the problem is a key
 * of the texts (`required`, `https`, `directoryAddress`). Empty when nothing is missing. Saved as a
 * draft (`asDraft`), what is not known yet may stay empty; what was written must still be right.
 */
export function connectorProblemsOf(draft, { connector = null, asDraft = false } = {}) {
  const protocol = protocolOf(draft.type);
  const problems = {};
  const need = (field) => {
    if (!textOf(draft[field])) {
      problems[field] = 'required';
    }
  };
  const needHttps = (field) => {
    if (!isHttpsAddress(draft[field])) {
      problems[field] = textOf(draft[field]) ? 'https' : 'required';
    }
  };

  if (protocol === PROTOCOLS.oidc || protocol === PROTOCOLS.oauth2) {
    need('clientId');

    if (draft.clientAuth !== CLIENT_AUTHENTICATION.none && !draft.clientSecret && !connector?.hasClientSecret) {
      problems.clientSecret = 'required';
    }
  }

  if (draft.type === PROVIDER_TYPES.oidc) {
    needHttps('issuer');
  }

  if (draft.type === PROVIDER_TYPES.entra) {
    need('tenantId');
  }

  if (protocol === PROTOCOLS.oauth2) {
    ['authorizationEndpoint', 'tokenEndpoint', 'userinfoEndpoint'].forEach(needHttps);
  }

  if (protocol === PROTOCOLS.saml) {
    needHttps('entryPoint');
    need('idpIssuer');

    if (!listOf(draft.certificates).length) {
      problems.certificates = 'required';
    }
  }

  if (protocol === PROTOCOLS.ldap) {
    if (!/^ldaps?:\/\/[^\s/]+$/i.test(textOf(draft.url))) {
      problems.url = textOf(draft.url) ? 'directoryAddress' : 'required';
    }

    need('baseDn');
    need('bindDn');

    if (!draft.bindPassword && !connector?.hasBindPassword) {
      problems.bindPassword = 'required';
    }
  }

  if (listOf(draft.returns).some((address) => !/^https?:\/\/\S+$/i.test(address))) {
    problems.returns = 'address';
  }

  if (asDraft) {
    return Object.fromEntries(Object.entries(problems).filter(([, problem]) => problem !== 'required'));
  }

  return problems;
}

/** The tab that holds the first thing a draft is missing, so the form can open on it. */
export const tabOfProblems = (problems = {}) =>
  Object.keys(problems)
    .map((field) => TAB_OF_FIELD[field])
    .find(Boolean) || '';

const withText = (target, values) => {
  Object.entries(values).forEach(([key, value]) => {
    if (textOf(value)) {
      target[key] = textOf(value);
      return;
    }

    delete target[key];
  });

  return target;
};

/**
 * The body that creates or changes a connector. It starts from what is stored, so a setting this
 * form does not draw (an `authority`, the `redirect_uri` a provider already has registered, the
 * domains the platform vouched for) is sent back as it was. A secret travels only when typed.
 *
 * @param {Object} input
 * @param {Object} input.draft What `connectorDraftOf` answers, edited.
 * @param {Object} [input.connector] The stored connector (`readConnector`), when changing one.
 * @param {string} input.organizationId The organization of a new connector.
 * @param {Object} input.catalogs What `readConnectorCatalogs` answers.
 * @param {Object} input.addresses `{ callback, acs }`: where this service receives the browser back.
 * @param {boolean} [input.asDraft] Kept as a draft: nobody signs in with it until it is switched on.
 */
export function connectorPayloadOf({
  draft,
  connector = null,
  organizationId = '',
  catalogs = {},
  addresses = {},
  asDraft = false,
}) {
  const protocol = protocolOf(draft.type);
  const { has_client_secret: _hasSecret, has_bind_password: _hasPassword, ...stored } = connector?.config || {};
  const config = { ...stored, domain_hints: listOf(draft.domains), allowed_redirect_uris: listOf(draft.returns) };
  const ownReturn = protocol === PROTOCOLS.saml ? addresses.acs : addresses.callback;

  if (!textOf(config.redirect_uri) && ownReturn && protocol !== PROTOCOLS.ldap) {
    config.redirect_uri = ownReturn;
  }

  if (protocol === PROTOCOLS.oidc || protocol === PROTOCOLS.oauth2) {
    withText(config, { client_id: draft.clientId, token_endpoint_auth_method: draft.clientAuth });
    config.scopes = listOf(draft.scopes);

    if (draft.clientSecret) {
      config.client_secret = draft.clientSecret;
    }
  }

  if (draft.type === PROVIDER_TYPES.oidc) {
    withText(config, { issuer: draft.issuer });
  }

  if (draft.type === PROVIDER_TYPES.entra) {
    withText(config, { tenant_id: draft.tenantId });
  }

  if (draft.type === PROVIDER_TYPES.google) {
    withText(config, { hosted_domain: draft.hostedDomain });
  }

  if (protocol === PROTOCOLS.oauth2) {
    withText(config, {
      authorization_endpoint: draft.authorizationEndpoint,
      token_endpoint: draft.tokenEndpoint,
      userinfo_endpoint: draft.userinfoEndpoint,
    });
  }

  if (protocol === PROTOCOLS.saml) {
    withText(config, { entry_point: draft.entryPoint, idp_issuer: draft.idpIssuer });
    config.idp_certificates = listOf(draft.certificates);
    config.force_authn = Boolean(draft.forceAuthn);
    config.sign_requests = Boolean(draft.signRequests);
    config.decrypt_assertions = Boolean(draft.decryptAssertions);
  }

  if (protocol === PROTOCOLS.ldap) {
    withText(config, {
      url: draft.url,
      base_dn: draft.baseDn,
      bind_dn: draft.bindDn,
      login_attribute: draft.loginAttribute,
      object_class: draft.objectClass,
      email_attribute: draft.emailAttribute,
      name_attribute: draft.nameAttribute,
      subject_attribute: draft.subjectAttribute,
    });

    if (/^ldap:\/\//i.test(textOf(draft.url))) {
      config.start_tls = true;
    }

    if (draft.bindPassword) {
      config.bind_password = draft.bindPassword;
    }
  }

  const mapping = withText(
    { ...(connector?.mapping || {}) },
    protocol === PROTOCOLS.ldap
      ? {}
      : {
          email_claim: draft.emailClaim,
          subject_claim: draft.subjectClaim,
          name_claim: draft.nameClaim,
          ...(protocol === PROTOCOLS.saml
            ? {}
            : { given_name_claim: draft.givenNameClaim, family_name_claim: draft.familyNameClaim }),
          ...(protocol === PROTOCOLS.oauth2 ? { email_verified_claim: draft.emailVerifiedClaim } : {}),
        },
  );
  const switchedStatus = draft.isOn ? catalogs.statuses?.active : catalogs.statuses?.inactive;
  const status = asDraft ? catalogs.statuses?.[CONNECTOR_STATUSES.draft] : switchedStatus;
  const body = {
    display_name: textOf(draft.name),
    auth_mode: catalogs.authModes?.[draft.mode] || { name: draft.mode },
    oidc_config: config,
    claim_mapping: mapping,
    ...(status ? { status } : {}),
  };

  return connector
    ? { id: connector.id, ...body }
    : { organization_id: organizationId, provider_type: { name: draft.type }, ...body };
}

/** Where this service receives the browser back, to register at a provider. */
export function returnAddressesOf(baseUrl = '') {
  const base = textOf(baseUrl).replace(/\/+$/, '');

  return base
    ? { callback: `${base}/security/auth/federated/callback`, acs: `${base}/security/auth/federated/saml/acs` }
    : { callback: '', acs: '' };
}

/** A certificate as it is stored: the body of a PEM file or the base64 text, on one line. */
export function readCertificate(text = '') {
  const body = `${text}`.replace(/-----(BEGIN|END) CERTIFICATE-----/g, '').replace(/\s+/g, '');

  return /^[A-Za-z0-9+/=]{200,}$/.test(body) ? body : '';
}

/* Domains */

export function readDomain(item = {}) {
  return {
    id: item.id || '',
    domain: textOf(item.domain),
    isProved: nameOf(item.state) === DOMAIN_STATES.verified,
    provedAt: momentOf(item.verified_at),
    recordName: textOf(item.verification?.record_name),
    recordValue: textOf(item.verification?.record_value),
  };
}

export const DOMAIN_OUTCOMES = Object.freeze({
  claimed: 'claimed',
  proved: 'proved',
  notFound: 'not_found',
  taken: 'taken',
  refused: 'refused',
  limited: 'limited',
  failed: 'failed',
});

/** What happened to a claim or to a check of a domain. */
export function readDomainAnswer(answer) {
  if (answer?.success) {
    const domain = readDomain(answer.result || {});

    return { outcome: domain.isProved ? DOMAIN_OUTCOMES.proved : DOMAIN_OUTCOMES.claimed, domain };
  }

  const status = statusOf(answer);

  if (status === STATUS_CONFLICT) {
    return { outcome: DOMAIN_OUTCOMES.taken, status };
  }

  if (status === STATUS_TOO_MANY) {
    return { outcome: DOMAIN_OUTCOMES.limited, status };
  }

  return { outcome: status >= 400 && status < 500 ? DOMAIN_OUTCOMES.refused : DOMAIN_OUTCOMES.failed, status };
}

/**
 * Why the service did not claim a domain: `full` (409: the organization reached its limit of
 * domains), `public` (400: a public mail domain; the name was already checked here) or `failed`.
 */
export function domainClaimProblemOf(read) {
  if (read?.outcome === DOMAIN_OUTCOMES.taken) {
    return 'full';
  }

  return read?.status === 400 ? 'public' : 'failed';
}

/* Directory (SCIM) */

export function readDirectory(answer) {
  const result = answer?.success ? answer.result || {} : {};

  return {
    ok: Boolean(answer?.success),
    isEnabled: Boolean(result.is_enabled),
    address: textOf(result.address),
    maxTokens: Number(result.max_tokens) || 0,
  };
}

export function readDirectoryKey(item = {}) {
  return {
    id: item.id || '',
    name: textOf(item.name),
    createdAt: momentOf(item.created),
    expiresAt: momentOf(item.expires_at),
    lastUsedAt: momentOf(item.last_used_at),
  };
}

/** The lifetimes a key of a directory may get, in days. 0 is "until it is revoked". */
export const DIRECTORY_KEY_LIFETIMES = Object.freeze([0, 90, 180, 365]);

export const expiryOf = (days, now = Date.now()) => (Number(days) > 0 ? now + Number(days) * DAY : null);

/* Two steps */

export function readPolicy(answer) {
  const record = recordOf(answer);

  return {
    ok: Boolean(record),
    requirement: nameOf(record?.second_factor?.requirement) || REQUIREMENTS.optional,
  };
}

/* Access rules */

function readConditions(conditions = {}) {
  const source = conditions && typeof conditions === 'object' ? conditions : {};
  const readers = {
    [CONDITION_KINDS.networks]: (value) => ({ match: value.match, values: listOf(value.cidrs) }),
    [CONDITION_KINDS.countries]: (value) => ({ match: value.match, values: listOf(value.codes) }),
    [CONDITION_KINDS.schedule]: (value) => ({
      match: value.match,
      days: listOf(value.days),
      from: textOf(value.from),
      to: textOf(value.to),
      timezone: textOf(value.timezone),
    }),
    [CONDITION_KINDS.device]: (value) => ({ value: nameOf(value) }),
    [CONDITION_KINDS.risk]: (value) => ({ value: nameOf(value) }),
    [CONDITION_KINDS.methods]: (value) => ({ values: listOf(value) }),
  };

  return CONDITION_ORDER.filter((kind) => source[kind]).map((kind) => ({ kind, ...readers[kind](source[kind]) }));
}

export function readRule(item = {}) {
  const applies = item.applies_to && typeof item.applies_to === 'object' ? item.applies_to : {};

  return {
    id: item.id || '',
    name: textOf(item.name),
    isOn: item.is_enabled !== false,
    effect: nameOf(item.effect) || RULE_EFFECTS.deny,
    events: listOf(applies.events),
    roles: listOf(applies.roles),
    permissions: listOf(applies.permissions),
    exceptAdministrators: Boolean(applies.except_administrators),
    conditions: readConditions(item.conditions),
  };
}

export function readRuleCatalogs(answer) {
  const result = answer?.success ? answer.result || {} : {};
  const names = (entries) => Object.values(entries || {}).map((entry) => entry.name);

  return {
    ok: Boolean(answer?.success),
    devices: names(result.devices),
    risks: names(result.risk_levels).filter((level) => level !== 'low'),
    methods: names(result.methods),
    maxRules: Number(result.max_rules) || 0,
  };
}

/** A rule that does not exist yet: it refuses a sign-in and leaves out whoever administers. */
export const newRule = () => ({
  id: '',
  name: '',
  isOn: true,
  effect: RULE_EFFECTS.deny,
  events: [RULE_EVENTS.signIn],
  roles: [],
  permissions: [],
  exceptAdministrators: true,
  conditions: [],
});

/** A condition as it starts when it is added. `timezone` is the one of the person adding it. */
export function newCondition(kind, { timezone = 'UTC' } = {}) {
  const starts = {
    [CONDITION_KINDS.networks]: { match: MATCHES.outside, values: [] },
    [CONDITION_KINDS.countries]: { match: MATCHES.outside, values: [] },
    [CONDITION_KINDS.schedule]: { match: MATCHES.outside, days: [1, 2, 3, 4, 5], from: '07:00', to: '19:00', timezone },
    [CONDITION_KINDS.device]: { value: 'unknown' },
    [CONDITION_KINDS.risk]: { value: 'high' },
    [CONDITION_KINDS.methods]: { values: [] },
  };

  return { kind, ...starts[kind] };
}

/** The kinds of condition a rule can still take: one of each, and none that only a sign-in knows on a rule about actions. */
export function conditionKindsLeft({ conditions = [], events = [] } = {}) {
  const used = conditions.map((condition) => condition.kind);
  const isOnlySignIn = events.length > 0 && events.every((event) => event === RULE_EVENTS.signIn);

  return CONDITION_ORDER.filter((kind) => !used.includes(kind) && (isOnlySignIn || !SIGN_IN_ONLY.includes(kind)));
}

/** What a rule is missing before it can be saved: `{ name?, events?, conditions?, [index]: problem }`. */
export function ruleProblemsOf(rule) {
  const problems = {};

  if (!textOf(rule.name)) {
    problems.name = 'required';
  }

  if (!rule.events.length) {
    problems.events = 'required';
  }

  if (!rule.conditions.length) {
    problems.conditions = 'required';
  }

  rule.conditions.forEach((condition, index) => {
    const isEmptyList = ['networks', 'countries', 'methods'].includes(condition.kind) && !condition.values.length;
    const isBadNetwork = condition.kind === CONDITION_KINDS.networks && condition.values.some((value) => !isNetwork(value));
    const isBadSchedule =
      condition.kind === CONDITION_KINDS.schedule &&
      (!condition.days.length || !isHour(condition.from) || !isHour(condition.to) || condition.from === condition.to);

    if (isEmptyList) {
      problems[index] = 'required';
    }

    if (isBadNetwork) {
      problems[index] = 'network';
    }

    if (isBadSchedule) {
      problems[index] = 'schedule';
    }
  });

  return problems;
}

export const tabOfRuleProblems = (problems = {}) => {
  const fields = Object.keys(problems);

  if (fields.some((field) => ['name', 'events'].includes(field))) {
    return RULE_TABS.what;
  }

  return fields.length ? RULE_TABS.when : '';
};

function conditionsBodyOf(conditions = []) {
  const writers = {
    [CONDITION_KINDS.networks]: (condition) => ({ match: condition.match, cidrs: listOf(condition.values).map(textOf) }),
    [CONDITION_KINDS.countries]: (condition) => ({ match: condition.match, codes: listOf(condition.values) }),
    [CONDITION_KINDS.schedule]: (condition) => ({
      match: condition.match,
      timezone: condition.timezone,
      days: [...condition.days].sort((first, second) => first - second),
      from: condition.from,
      to: condition.to,
    }),
    [CONDITION_KINDS.device]: (condition) => condition.value,
    [CONDITION_KINDS.risk]: (condition) => condition.value,
    [CONDITION_KINDS.methods]: (condition) => listOf(condition.values),
  };

  return Object.fromEntries(conditions.map((condition) => [condition.kind, writers[condition.kind](condition)]));
}

/** The body that adds or changes a rule. Permissions narrow only a rule that applies to actions. */
export function rulePayloadOf({ rule, organizationId = '' }) {
  const isAboutActions = rule.events.includes(RULE_EVENTS.action);
  const body = {
    name: textOf(rule.name),
    is_enabled: Boolean(rule.isOn),
    effect: rule.effect,
    applies_to: {
      events: rule.events,
      roles: listOf(rule.roles),
      permissions: isAboutActions ? listOf(rule.permissions) : [],
      except_administrators: Boolean(rule.exceptAdministrators),
    },
    conditions: conditionsBodyOf(
      rule.conditions.filter((condition) => !SIGN_IN_ONLY.includes(condition.kind) || !isAboutActions),
    ),
  };

  return rule.id ? { id: rule.id, ...body } : { organization_id: organizationId, ...body };
}

export const RULE_OUTCOMES = Object.freeze({ done: 'done', lockOut: 'lock_out', refused: 'refused', failed: 'failed' });

/** What happened to a rule that was saved. 409 is the service refusing a rule that would lock out its author. */
export function readRuleAnswer(answer) {
  if (answer?.success) {
    return { outcome: RULE_OUTCOMES.done };
  }

  const status = statusOf(answer);

  if (status === STATUS_CONFLICT) {
    return { outcome: RULE_OUTCOMES.lockOut };
  }

  return {
    outcome: status >= 400 && status < 500 ? RULE_OUTCOMES.refused : RULE_OUTCOMES.failed,
    message: textOf(answer?.message),
  };
}

/** ISO 3166 codes of two letters, for the list of countries. */
export const COUNTRY_CODES = Object.freeze(
  (
    'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ ' +
    'CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR ' +
    'GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP ' +
    'KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT ' +
    'MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW ' +
    'SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG ' +
    'UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'
  ).split(' '),
);

/** The time zones this browser knows, or the one of the person when it cannot list them. */
export function timezonesOf() {
  const own = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const known = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : [];

  return { own, all: known.includes(own) ? known : [own, ...known] };
}

/** How many people the list of open sessions brings at a time. */
export const MEMBER_SESSIONS_PAGE = 6;

/** The query for one page of the people who have the organization open; `text` goes only when typed. */
export function memberSessionsQueryOf({ organizationId, text = '', page = 1 }) {
  const search = typeof text === 'string' ? text.trim() : '';

  return {
    queryselector: 'organization-id',
    search: organizationId,
    ...(search ? { text: search } : {}),
    page,
    pageSize: MEMBER_SESSIONS_PAGE,
  };
}

const ACTIVE_NOW = 5 * 60 * 1000;
const momentOfSession = (value) => {
  const milliseconds = Number(typeof value === 'object' && value !== null ? value.timestamp : value);

  return Number.isFinite(milliseconds) && milliseconds > 0 ? milliseconds : null;
};

/** A person who has the organization open, as the list draws them. */
export function readSessionPerson(item = {}, { now = Date.now() } = {}) {
  const lastSeenAt = momentOfSession(item.last_seen_at);

  return {
    id: item.user_id || '',
    name: textOf(item.display_name),
    email: textOf(item.email),
    sessions: Number(item.sessions) || 0,
    lastSeenAt,
    isActiveNow: lastSeenAt !== null && now - lastSeenAt <= ACTIVE_NOW,
    isMe: Boolean(item.is_me),
  };
}

/** The people who have the organization open: `{ ok, people, peopleCount, sessions, oldestAt, isComplete, canClose }`. */
export function readMemberSessions(answer, options = {}) {
  const items = answer?.result?.items;

  if (!answer?.success || !Array.isArray(items)) {
    return { ok: false, isForbidden: Number(answer?.status) === 403, people: [] };
  }

  return {
    ok: true,
    isForbidden: false,
    people: items.map((item) => readSessionPerson(item, options)).filter((person) => person.id),
    peopleCount: Number(answer.result.totalItems) || 0,
    sessions: Number(answer.result.sessions) || 0,
    oldestAt: momentOfSession(answer.result.oldest_authenticated_at),
    isComplete: answer.result.is_complete !== false,
    canClose: Boolean(answer.result.can_close),
  };
}

/** One open session of a person, as the organization may see it: the device and the country, never the address. */
export function readMemberSession(item = {}, { now = Date.now() } = {}) {
  const lastSeenAt = momentOfSession(item.last_seen_at) || momentOfSession(item.authenticated_at);

  return {
    id: item.id || '',
    userAgent: textOf(item.client?.user_agent),
    country: textOf(item.client?.country),
    methods: Array.isArray(item.methods) ? item.methods.filter((method) => typeof method === 'string') : [],
    openedAt: momentOfSession(item.authenticated_at),
    lastSeenAt,
    isActiveNow: Boolean(item.is_current) || (lastSeenAt !== null && now - lastSeenAt <= ACTIVE_NOW),
    isCurrent: Boolean(item.is_current),
  };
}

/** The sessions of one person in the organization: `{ ok, sessions, person, isMe, canClose }`. */
export function readPersonSessions(answer, options = {}) {
  const items = answer?.result?.items;

  if (!answer?.success || !Array.isArray(items)) {
    return { ok: false, sessions: [] };
  }

  return {
    ok: true,
    sessions: items.map((item) => readMemberSession(item, options)).filter((session) => session.id),
    person: {
      id: answer.result.user?.user_id || '',
      name: textOf(answer.result.user?.display_name),
      email: textOf(answer.result.user?.email),
    },
    isMe: Boolean(answer.result.is_me),
    canClose: Boolean(answer.result.can_close),
  };
}

/** The first name of a person, for a sentence about them. */
export const firstNameOfPerson = (name = '') => textOf(name).split(/\s+/)[0] || '';

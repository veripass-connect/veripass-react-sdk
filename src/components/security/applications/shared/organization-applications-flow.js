import { intlLocaleOf } from '../../../../i18n/locale.js';

/**
 * What the applications of an organization are made of, without a screen: the readers of what the
 * service answers, the drafts a record edits, what is wrong with one and what is sent back.
 */
export const APPLICATION_SECTIONS = Object.freeze({
  apps: 'apps',
  services: 'services',
  resources: 'resources',
  keys: 'keys',
  grants: 'grants',
});

/** The permissions the panel asks about, by what they let a person do. */
export const APPLICATION_PERMISSIONS = Object.freeze({
  read: 'applications.read',
  manage: 'applications.manage',
  keysRead: 'api_keys.read',
  keysManage: 'api_keys.manage',
});

export const CLIENT_KINDS = Object.freeze({
  machine: 'machine',
  public: 'public',
  confidential: 'confidential',
  agent: 'agent',
});

/** A client is an application people sign in to, or a service that signs in by itself. */
export const CLIENT_FAMILIES = Object.freeze({ app: 'app', service: 'service' });
export const KINDS_OF_FAMILY = Object.freeze({
  [CLIENT_FAMILIES.app]: [CLIENT_KINDS.confidential, CLIENT_KINDS.public],
  [CLIENT_FAMILIES.service]: [CLIENT_KINDS.machine, CLIENT_KINDS.agent],
});
export const APP_TABS = Object.freeze({ data: 'data', addresses: 'addresses', asks: 'asks', credentials: 'credentials' });
export const SERVICE_TABS = Object.freeze({ data: 'data', permissions: 'permissions', credentials: 'credentials' });
export const KEY_KINDS = Object.freeze({ service: 'service', publishable: 'publishable' });
export const KEY_LIFETIMES = Object.freeze([0, 90, 180, 365]);
export const SECRET_OVERLAPS = Object.freeze([0, 3600, 86400, 604800]);
export const DEFAULT_OVERLAP = 86400;
export const MAX_ADDRESSES = 20;
export const MAX_ADDRESS_LENGTH = 2000;
export const TOKEN_SECONDS = Object.freeze({ min: 60, max: 3600, usual: 600 });
export const ADDRESS_PROBLEMS = Object.freeze({
  notAddress: 'notAddress',
  httpsOnly: 'httpsOnly',
  loopbackOnly: 'loopbackOnly',
  fragment: 'fragment',
  tooMany: 'tooMany',
});

const SERVICE_KINDS = KINDS_OF_FAMILY[CLIENT_FAMILIES.service];
const SECRET_KINDS = [CLIENT_KINDS.machine, CLIENT_KINDS.confidential, CLIENT_KINDS.agent];
const LOOPBACK_HOSTS = ['localhost', '127.0.0.1', '[::1]'];
const IDENTITY_SCOPES = ['openid', 'profile', 'email'];
const STATUS_CONFLICT = 409;
const DAY = 24 * 60 * 60 * 1000;

const nameOf = (value) => (typeof value === 'string' ? value : value?.name || '');
const textOf = (value) => (typeof value === 'string' ? value.trim() : '');
const listOf = (value) => (Array.isArray(value) ? value.filter((entry) => typeof entry === 'string' && entry) : []);
const statusOf = (answer) => Number(answer?.status) || 0;
const momentOf = (value) => {
  const moment = typeof value === 'object' && value !== null ? value.timestamp : value;
  const milliseconds = typeof moment === 'number' ? moment : Number(moment) || Date.parse(moment);

  return Number.isFinite(milliseconds) && milliseconds > 0 ? milliseconds : null;
};
const isLive = (item) => !['deleted', 'archived'].includes(nameOf(item?.status));

export const familyOf = (kind) => (SERVICE_KINDS.includes(kind) ? CLIENT_FAMILIES.service : CLIENT_FAMILIES.app);
export const hasSecret = (kind) => SECRET_KINDS.includes(kind);
export const tabsOf = (family) => Object.values(family === CLIENT_FAMILIES.service ? SERVICE_TABS : APP_TABS);

/** Some names in one phrase, as the language joins them: "a, b and c". */
export function namesOf(names = [], locale = 'en') {
  try {
    return new Intl.ListFormat(intlLocaleOf(locale), { style: 'long', type: 'conjunction' }).format(names);
  } catch (failure) {
    return names.join(', ');
  }
}

/** A moment as a person reads it: the day and the hour. */
export function momentTextOf(moment, locale = 'en') {
  const milliseconds = momentOf(moment);

  if (!milliseconds) {
    return '';
  }

  return new Intl.DateTimeFormat(intlLocaleOf(locale), { dateStyle: 'long', timeStyle: 'short' }).format(milliseconds);
}

/* Clients */

export function readClient(item = {}) {
  const kind = nameOf(item.kind);

  return {
    id: item.id || '',
    name: item.name || '',
    description: item.description || '',
    kind,
    family: familyOf(kind),
    hasSecret: hasSecret(kind),
    redirectUris: listOf(item.redirect_uris),
    logoutUris: listOf(item.post_logout_redirect_uris),
    permissions: listOf(item.permissions),
    resources: listOf(item.resources),
    secretHint: item.secret_hint || '',
    secretRotatedAt: momentOf(item.secret_rotated_at),
    previousSecretExpiresAt: momentOf(item.previous_secret_expires_at),
    createdAt: momentOf(item.created),
    registeredBy: item.registered_by || '',
    isActive: nameOf(item.status) === 'active' || !nameOf(item.status),
  };
}

/** The clients of an organization the panel shows, by name: the ones retired are left out. */
export const readClients = (items = [], locale = 'en') =>
  items
    .filter((item) => item?.id && isLive(item))
    .map(readClient)
    .sort((left, right) => left.name.localeCompare(right.name, locale));

/** Whether a secret that was replaced is still accepted. */
export const isOverlapping = (client, now = Date.now()) =>
  Boolean(client?.previousSecretExpiresAt) && client.previousSecretExpiresAt > now;

/** Whether the secret was ever replaced: a moment of rotation later than the registration, by more than a minute. */
export const wasRotated = (client) =>
  Boolean(client?.secretRotatedAt && client.createdAt) && client.secretRotatedAt - client.createdAt > 60 * 1000;

export function clientDraftOf(client = null, { family = CLIENT_FAMILIES.app } = {}) {
  return {
    kind: client?.kind || KINDS_OF_FAMILY[family][0],
    name: client?.name || '',
    description: client?.description || '',
    redirectUris: client?.redirectUris || [],
    logoutUris: client?.logoutUris || [],
    permissions: client?.permissions || [],
    resources: client?.resources || [],
  };
}

/** What is wrong with one address a person returns to, or nothing. The service decides in the end; this says it sooner. */
export function addressProblemOf(address, { kind = CLIENT_KINDS.confidential } = {}) {
  const text = textOf(address);
  let url = null;

  try {
    url = new URL(text);
  } catch (error) {
    return ADDRESS_PROBLEMS.notAddress;
  }

  if (text.length > MAX_ADDRESS_LENGTH || text.includes('*') || url.username || url.password) {
    return ADDRESS_PROBLEMS.notAddress;
  }

  if (url.hash || text.endsWith('#')) {
    return ADDRESS_PROBLEMS.fragment;
  }

  if (url.protocol === 'https:') {
    return '';
  }

  if (kind === CLIENT_KINDS.confidential) {
    return ADDRESS_PROBLEMS.httpsOnly;
  }

  if (url.protocol === 'http:') {
    return LOOPBACK_HOSTS.includes(url.hostname) ? '' : ADDRESS_PROBLEMS.loopbackOnly;
  }

  // An application installed on a device returns to a scheme of its own, named after a domain it holds.
  return url.protocol.includes('.') ? '' : ADDRESS_PROBLEMS.notAddress;
}

/** The first address of a list that does not serve: `{ position, problem }` or null. */
export function firstAddressProblem(addresses = [], options = {}) {
  if (addresses.length > MAX_ADDRESSES) {
    return { position: MAX_ADDRESSES, problem: ADDRESS_PROBLEMS.tooMany };
  }

  const position = addresses.findIndex((address) => addressProblemOf(address, options));

  return position < 0 ? null : { position, problem: addressProblemOf(addresses[position], options) };
}

/** What is missing or wrong in the record of a client, by field. */
export function clientProblemsOf(draft) {
  const problems = {};
  const isService = familyOf(draft.kind) === CLIENT_FAMILIES.service;

  if (!textOf(draft.name)) {
    problems.name = { problem: 'required' };
  }

  if (isService) {
    return problems;
  }

  if (!draft.redirectUris.length) {
    problems.redirectUris = { problem: 'required' };
  }

  const back = firstAddressProblem(draft.redirectUris, { kind: draft.kind });
  const out = firstAddressProblem(draft.logoutUris, { kind: draft.kind });

  if (back) {
    problems.redirectUris = back;
  }

  if (out) {
    problems.logoutUris = out;
  }

  return problems;
}

const TAB_OF_FIELD = Object.freeze({
  name: APP_TABS.data,
  redirectUris: APP_TABS.addresses,
  logoutUris: APP_TABS.addresses,
});

/** The first tab that holds a problem. A new application writes its addresses on the first tab. */
export function tabOfClientProblems(problems = {}, { isNew = false } = {}) {
  const fields = Object.keys(problems);

  if (!fields.length) {
    return '';
  }

  return isNew || fields.includes('name') ? APP_TABS.data : TAB_OF_FIELD[fields[0]] || APP_TABS.data;
}

/** What is sent to register a client or to change it. The kind and the organization are only said at registration. */
export function clientPayloadOf({ draft, client = null, organizationId = '' }) {
  const isService = familyOf(draft.kind) === CLIENT_FAMILIES.service;
  const fields = {
    name: textOf(draft.name),
    description: textOf(draft.description),
    resources: draft.resources,
    ...(isService
      ? { permissions: draft.permissions }
      : { redirect_uris: draft.redirectUris.map(textOf), post_logout_redirect_uris: draft.logoutUris.map(textOf) }),
  };

  return client ? { id: client.id, ...fields } : { organization_id: organizationId, kind: draft.kind, ...fields };
}

/** The kinds a catalog offers for a family, in the order the screen shows them. */
export function kindsOf(catalogs, family) {
  const known = Object.values(catalogs?.kinds || {}).map(nameOf);
  const wanted = KINDS_OF_FAMILY[family];

  return known.length ? wanted.filter((kind) => known.includes(kind)) : wanted;
}

/* Protected APIs */

export function readResource(item = {}, { organizationId = '' } = {}) {
  return {
    id: item.id || '',
    identifier: item.identifier || '',
    name: item.name || item.identifier || '',
    description: item.description || '',
    permissions: listOf(item.permissions),
    tokenSeconds: Number(item.access_token_seconds) || 0,
    algorithm: nameOf(item.signing_algorithm),
    createdAt: momentOf(item.created),
    isOwn: Boolean(organizationId) && item.organization_id === organizationId,
  };
}

export const readResources = (items = [], options = {}) =>
  items
    .filter((item) => item?.id && item.identifier && isLive(item))
    .map((item) => readResource(item, options))
    .sort((left, right) => left.name.localeCompare(right.name, options.locale || 'en'));

export function readResourceCatalogs(answer) {
  const result = answer?.success ? answer.result || {} : {};
  const limits = result.access_token_seconds || {};

  return {
    algorithms: Object.values(result.signing_algorithms || {})
      .map(nameOf)
      .filter(Boolean),
    minSeconds: Number(limits.min) || TOKEN_SECONDS.min,
    maxSeconds: Number(limits.max) || TOKEN_SECONDS.max,
  };
}

export function resourceDraftOf(resource = null, { algorithms = [] } = {}) {
  return {
    identifier: resource?.identifier || '',
    name: resource?.name || '',
    permissions: resource?.permissions || [],
    tokenSeconds: String(resource?.tokenSeconds || TOKEN_SECONDS.usual),
    algorithm: resource?.algorithm || algorithms[0] || '',
  };
}

/** An identifier is the https address of the API, with no parameters and no fragment. */
export function isResourceIdentifier(text) {
  try {
    const url = new URL(textOf(text));

    return url.protocol === 'https:' && !url.search && !url.hash && !url.username && !textOf(text).includes('?');
  } catch (error) {
    return false;
  }
}

export function resourceProblemsOf(
  draft,
  { resource = null, minSeconds = TOKEN_SECONDS.min, maxSeconds = TOKEN_SECONDS.max } = {},
) {
  const problems = {};
  const seconds = Number(draft.tokenSeconds);

  if (!resource && !isResourceIdentifier(draft.identifier)) {
    problems.identifier = textOf(draft.identifier) ? 'identifier' : 'required';
  }

  if (!textOf(draft.name)) {
    problems.name = 'required';
  }

  if (!Number.isInteger(seconds) || seconds < minSeconds || seconds > maxSeconds) {
    problems.tokenSeconds = 'seconds';
  }

  return problems;
}

export function resourcePayloadOf({ draft, resource = null, organizationId = '' }) {
  const fields = {
    name: textOf(draft.name),
    permissions: draft.permissions,
    access_token_seconds: Number(draft.tokenSeconds),
    ...(draft.algorithm ? { signing_algorithm: draft.algorithm } : {}),
  };

  return resource
    ? { id: resource.id, ...fields }
    : { organization_id: organizationId, identifier: textOf(draft.identifier), ...fields };
}

/** Whether the service refused a new API because another one already has its identifier. */
export const isTaken = (answer) => statusOf(answer) === STATUS_CONFLICT;

/** How many applications and how many services of a list ask for a resource. */
export function usersOf(identifier, clients = []) {
  const users = clients.filter((client) => client.resources.includes(identifier));

  return {
    apps: users.filter((client) => client.family === CLIENT_FAMILIES.app).length,
    services: users.filter((client) => client.family === CLIENT_FAMILIES.service).length,
  };
}

/** A lifetime in whole minutes when it is one, so a sentence can say "10 minutes" and not "600 seconds". */
export const minutesOf = (seconds) => (seconds > 0 && seconds % 60 === 0 ? seconds / 60 : 0);

/* Product keys */

export function readProductKey(item = {}) {
  const kind = nameOf(item.kind);

  return {
    id: item.id || '',
    name: item.name || '',
    kind: kind || KEY_KINDS.service,
    isFromBefore: !kind,
    hint: item.key_hint || '',
    projectId: item.project_id || '',
    productId: item.app_id || '',
    expiresAt: momentOf(item.expires_at),
    lastUsedAt: momentOf(item.last_used_at),
  };
}

/** The keys of products that still work: of a person, of a directory, revoked and expired ones are left out. */
export function readProductKeys(items = [], { now = Date.now(), locale = 'en' } = {}) {
  const kinds = Object.values(KEY_KINDS);

  return items
    .filter((item) => item?.id && isLive(item) && !momentOf(item.revoked_at))
    .filter((item) => !nameOf(item.kind) || kinds.includes(nameOf(item.kind)))
    .map(readProductKey)
    .filter((key) => !key.expiresAt || key.expiresAt > now)
    .sort((left, right) => left.name.localeCompare(right.name, locale));
}

export const expiryOf = (days, now = Date.now()) => (Number(days) > 0 ? now + Number(days) * DAY : null);

export function keyPayloadOf({ draft, organizationId = '', now = Date.now() }) {
  const expiresAt = expiryOf(draft.days, now);

  return {
    organization_id: organizationId,
    project_id: draft.projectId,
    name: textOf(draft.name),
    kind: draft.kind,
    ...(draft.productId ? { app_id: draft.productId } : {}),
    ...(expiresAt ? { expires_at: expiresAt } : {}),
  };
}

/** The projects or the products of an organization as the choices of a field. */
export const readChoices = (items = []) =>
  items
    .filter((item) => item?.id && isLive(item))
    .map((item) => ({ value: item.id, label: item.name || item.slug || item.id, projectId: item.project_id || '' }));

/* What people allowed */

export function readGrant(item = {}) {
  return {
    id: item.id || '',
    userId: item.user_id || '',
    clientId: item.client_id || '',
    clientName: item.client_name || '',
    scopes: listOf(item.scopes),
    resources: (Array.isArray(item.resources) ? item.resources : []).map((resource) => ({
      identifier: resource?.identifier || '',
      name: resource?.name || resource?.identifier || '',
      permissions: listOf(resource?.permissions),
    })),
    grantedAt: momentOf(item.granted_at) || momentOf(item.created),
  };
}

/** The accesses that hold, the newest first. */
export const readGrants = (items = []) =>
  items
    .filter((item) => item?.id && isLive(item) && !momentOf(item.ended_at))
    .map(readGrant)
    .sort((left, right) => (right.grantedAt || 0) - (left.grantedAt || 0));

/** Whether an access lets the application know who the person is. */
export const tellsIdentity = (grant) => grant.scopes.some((scope) => IDENTITY_SCOPES.includes(scope));

/** What an access lets the application do on each API: `{ permission, resource }`, the permission by its title. */
export function grantLinesOf(grant, titles = {}) {
  return grant.resources.flatMap((resource) =>
    resource.permissions.map((permission) => ({ permission: titles[permission] || permission, resource: resource.name })),
  );
}

export const peopleOf = (grants = []) => new Set(grants.map((grant) => grant.userId).filter(Boolean)).size;
export const grantsOfClient = (grants = [], clientId = '') => grants.filter((grant) => grant.clientId === clientId);

/** The name of a person as the directory of the service tells it. */
export function readPersonName(item = {}) {
  const profile = item?.profile || item || {};
  const names = [profile.first_name, profile.last_name].filter(Boolean).join(' ');

  return profile.display_name || names || profile.username || profile.primary_email_address || '';
}

/** The permissions of the catalog as the choices of a field and as titles by name. */
export function readPermissionCatalog(answer) {
  const entries = Object.values(answer?.success ? answer.result?.permissions || {} : {}).filter(
    (permission) => permission?.name && !permission.deprecated,
  );

  return {
    options: entries.map((permission) => ({ value: permission.name, label: permission.title || permission.name })),
    titles: Object.fromEntries(entries.map((permission) => [permission.name, permission.title || permission.name])),
  };
}

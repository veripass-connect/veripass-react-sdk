import { fill } from '../../access/shared/access.copy.js';
import { safeReturnPathOf } from '../../access/shared/access-flow.js';

/**
 * Pure rules of the consent screen: how the model the service answers is read, what an application
 * may do in the organization the person chooses, which view that makes and what the browser posts.
 * No React and no network here.
 */
export const CONSENT_VIEWS = Object.freeze({
  ask: 'ask',
  nothing: 'nothing',
  returning: 'returning',
  cancelled: 'cancelled',
  failed: 'failed',
});

export const CONSENT_PHASES = Object.freeze({ asking: 'asking', returning: 'returning', cancelled: 'cancelled' });

/** The values the service reads in the field `decision`. */
export const CONSENT_DECISIONS = Object.freeze({ allow: 'allow', deny: 'deny' });

/** The fields of the form the service reads. */
export const CONSENT_FIELDS = Object.freeze({ decision: 'decision', organizationId: 'organization_id' });

export const IDENTITY_SCOPES = Object.freeze({
  openid: 'openid',
  profile: 'profile',
  email: 'email',
  offlineAccess: 'offline_access',
});

/** The names of the problems the service answers a step of the flow with. */
export const CONSENT_PROBLEMS = Object.freeze({
  credentials: 'credentials',
  limited: 'limited',
  locked: 'locked',
  secondStep: 'second_step',
  codeNotSent: 'code_not_sent',
  passkeyOnly: 'passkey_only',
  noOrganization: 'no_organization',
  nothingToGive: 'nothing_to_give',
  secondStepOwed: 'second_step_owed',
  expired: 'expired',
  unavailable: 'unavailable',
  request: 'request',
  refused: 'refused',
});

const UNREADABLE = Object.freeze({ isReadable: false });
const NO_GRANT = Object.freeze({ organization: null, scopes: [], resources: [], isHeldKnown: false, canAllow: false });

const isText = (value) => typeof value === 'string' && value.trim().length > 0;
const isPlainObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const nameOf = (entry) => (isText(entry) ? entry : entry?.name);

/**
 * The permissions the person holds in an organization, when the entry carries them. Null when it
 * does not say: what is held there is then known only to the service.
 */
function heldOf(entry) {
  if (!Array.isArray(entry.permissions)) {
    return null;
  }

  return entry.permissions.map(nameOf).filter(isText);
}

function readOrganization(entry) {
  if (!isPlainObject(entry) || !isText(entry.id)) {
    return null;
  }

  return { id: entry.id, name: isText(entry.name) ? entry.name : entry.id, held: heldOf(entry) };
}

function readResource(entry) {
  if (!isPlainObject(entry) || !isText(entry.name) || !Array.isArray(entry.permissions)) {
    return null;
  }

  const permissions = entry.permissions.map((permission) =>
    isPlainObject(permission) && isText(permission.name)
      ? { name: permission.name, title: isText(permission.title) ? permission.title : permission.name }
      : null,
  );

  return permissions.includes(null) ? null : { name: entry.name, permissions, isConnector: entry.is_connector === true };
}

/**
 * Reads the model of `describeConsent`. Anything that is not the shape the service answers makes
 * it unreadable: the screen then shows a failure, never a consent with something missing.
 */
export function readConsent(model) {
  if (!isPlainObject(model) || !isText(model.application)) {
    return UNREADABLE;
  }

  if (!Array.isArray(model.organizations) || !Array.isArray(model.scopes) || !Array.isArray(model.resources)) {
    return UNREADABLE;
  }

  const organizations = model.organizations.map(readOrganization);
  const resources = model.resources.map(readResource);
  // Only who the person is is asked: no organization, and no permission of a resource (decision 0042 of the service).
  const isPersonal = model.is_personal === true;
  const hasOrganizations = isPersonal ? !organizations.length : organizations.length > 0;

  if (!hasOrganizations || organizations.includes(null) || resources.includes(null) || !model.scopes.every(isText)) {
    return UNREADABLE;
  }

  const scopes = [...new Set(model.scopes)];
  const asksPermissions = resources.some((resource) => resource.permissions.length);

  if ((!scopes.length && !asksPermissions) || (isPersonal && (asksPermissions || !scopes.length))) {
    return UNREADABLE;
  }

  return {
    isReadable: true,
    application: model.application,
    host: isText(model.host) ? model.host : '',
    // Only an explicit "no" of the service takes the warning away.
    isVerified: model.is_self_registered === false,
    // The site that publishes the application, when nobody registered it (decision 0046 of the service).
    publisher: isText(model.published_by) ? model.published_by : '',
    returnsToDevice: model.returns_to_device === true,
    account: isText(model.account) ? model.account : '',
    isPersonal,
    organizations,
    scopes,
    resources,
    // The application asks to connect to the connector of Veripass itself, and to nothing else.
    connector: resources.length === 1 && resources[0].isConnector ? resources[0].name : '',
  };
}

/** The key in `copy.ask` of what is said of an application nobody of Veripass reviewed; empty when there is nothing to say. */
export function originNoticeOf(consent) {
  if (!consent?.isReadable || (consent.isVerified && !consent.publisher)) {
    return '';
  }

  if (consent.publisher) {
    return consent.returnsToDevice ? 'publishedOnDevice' : 'published';
  }

  return consent.host ? 'unverified' : 'unverifiedNoHost';
}

/** The name of a problem the service answered. One the SDK does not know is said as a failure of the service. */
export function problemOf(value) {
  const name = nameOf(value);

  if (!isText(name)) {
    return '';
  }

  return Object.values(CONSENT_PROBLEMS).includes(name) ? name : CONSENT_PROBLEMS.unavailable;
}

/** The organization of that id, or the first one when the id is none of them. */
export function organizationOf({ consent, organizationId = '' } = {}) {
  if (!consent?.isReadable) {
    return null;
  }

  return consent.organizations.find((organization) => organization.id === organizationId) || consent.organizations[0];
}

/**
 * What the application gets in the organization chosen: of what it asked, the part the person
 * holds there. `refusedOrganizationId` is the organization the service already answered
 * `nothing_to_give` for. As in the service, a resource that keeps none of what was asked on it
 * means the application cannot be allowed there.
 */
export function grantOf({ consent, organizationId = '', refusedOrganizationId = '' } = {}) {
  if (consent?.isReadable && consent.isPersonal) {
    return { organization: null, isPersonal: true, scopes: consent.scopes, resources: [], isHeldKnown: false, canAllow: true };
  }

  const organization = organizationOf({ consent, organizationId });

  if (!organization) {
    return NO_GRANT;
  }

  const isRefused = Boolean(refusedOrganizationId) && organization.id === refusedOrganizationId;
  const holds = (permission) => !isRefused && (!organization.held || organization.held.includes(permission.name));
  const given = consent.resources.map((resource) => ({
    name: resource.name,
    asked: resource.permissions.length,
    permissions: resource.permissions.filter(holds),
  }));
  const isShort = isRefused || given.some((resource) => resource.asked && !resource.permissions.length);

  return {
    organization: { id: organization.id, name: organization.name },
    scopes: consent.scopes,
    resources: given
      .filter((resource) => resource.permissions.length)
      .map((resource) => ({ name: resource.name, permissions: resource.permissions })),
    isHeldKnown: isRefused || Boolean(organization.held),
    canAllow: !isShort,
  };
}

function scopeLinesOf({ scopes, copy }) {
  const known = Object.values(IDENTITY_SCOPES);
  const has = (scope) => scopes.includes(scope);
  const seesProfile = has(IDENTITY_SCOPES.profile);
  const seesEmail = has(IDENTITY_SCOPES.email);
  const lines = [
    [has(IDENTITY_SCOPES.openid) && !seesProfile && !seesEmail, IDENTITY_SCOPES.openid, copy.scopes.openid],
    [seesProfile && seesEmail, 'profile_email', copy.scopes.profile_email],
    [seesProfile && !seesEmail, IDENTITY_SCOPES.profile, copy.scopes.profile],
    [seesEmail && !seesProfile, IDENTITY_SCOPES.email, copy.scopes.email],
    [has(IDENTITY_SCOPES.offlineAccess), IDENTITY_SCOPES.offlineAccess, copy.scopes.offline_access],
  ];

  return [
    ...lines.filter(([applies]) => applies).map(([, key, text]) => ({ key: `scope:${key}`, text })),
    // A scope the SDK has no sentence for is still said, by its name: nothing given is left out.
    ...scopes.filter((scope) => !known.includes(scope)).map((scope) => ({ key: `scope:${scope}`, text: scope })),
  ];
}

/** The lines of "what it will be able to do", one per thing, in the language of `copy`. */
export function consentLinesOf({ grant, copy }) {
  if (!grant?.organization && !grant?.isPersonal) {
    return [];
  }

  const isSeveral = grant.resources.length > 1;
  const permissionLines = grant.resources.flatMap((resource, index) =>
    resource.permissions.map((permission) => ({
      key: `resource:${index}:${permission.name}`,
      text: isSeveral ? fill(copy.ask.onResource, { permission: permission.title, resource: resource.name }) : permission.title,
    })),
  );

  return [...scopeLinesOf({ scopes: grant.scopes, copy }), ...permissionLines];
}

/**
 * The view to draw. `canDecide` is whether a decision can leave the screen at all: the host
 * handles it, or the page gave an address to post to.
 */
export function consentViewOf({ consent, grant, phase = CONSENT_PHASES.asking, canDecide = true } = {}) {
  if (phase === CONSENT_PHASES.returning) {
    return CONSENT_VIEWS.returning;
  }

  if (phase === CONSENT_PHASES.cancelled) {
    return CONSENT_VIEWS.cancelled;
  }

  if (!consent?.isReadable || (!grant?.organization && !grant?.isPersonal) || !canDecide) {
    return CONSENT_VIEWS.failed;
  }

  return grant.canAllow ? CONSENT_VIEWS.ask : CONSENT_VIEWS.nothing;
}

const postAddressOf = (value) => safeReturnPathOf(typeof value === 'string' ? value : '');

/**
 * What the browser posts for a decision: `{ action, fields }`, or null when there is no address to
 * post to. An address is a path of the same site and nothing else. Without an address to leave by,
 * a refusal goes to the consent address, which reads it as one.
 */
export function consentPostOf({ decision, organizationId = '', actions = null, isPersonal = false } = {}) {
  const consentAddress = postAddressOf(actions?.consent);

  if (decision === CONSENT_DECISIONS.allow) {
    if (!consentAddress || (!isPersonal && !isText(organizationId))) {
      return null;
    }

    // A personal consent posts no organization: there is none to give it in.
    const fields = isPersonal
      ? { [CONSENT_FIELDS.decision]: CONSENT_DECISIONS.allow }
      : { [CONSENT_FIELDS.decision]: CONSENT_DECISIONS.allow, [CONSENT_FIELDS.organizationId]: organizationId };

    return { action: consentAddress, fields };
  }

  const leaveAddress = postAddressOf(actions?.leave);

  if (leaveAddress) {
    return { action: leaveAddress, fields: {} };
  }

  if (!consentAddress) {
    return null;
  }

  return { action: consentAddress, fields: { [CONSENT_FIELDS.decision]: CONSENT_DECISIONS.deny } };
}

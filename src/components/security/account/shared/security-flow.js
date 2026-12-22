/**
 * What the account-security screens decide, without React: how an answer of the service is read,
 * which way a person may prove who they are, and how a session, a device or a date is told.
 */

import { intlLocaleOf } from '../../../../i18n/locale.js';

export const SECURITY_SECTIONS = Object.freeze({
  password: 'password',
  passkeys: 'passkeys',
  twoStep: 'two_step',
  recoveryCodes: 'recovery_codes',
  sessions: 'sessions',
  devices: 'devices',
  personalKeys: 'personal_keys',
  connectedApps: 'connected_apps',
});

export const LIST_STATES = Object.freeze({ loading: 'loading', ready: 'ready', failed: 'failed' });

export const FACTOR_KINDS = Object.freeze({ authenticator: 'authenticator', email: 'email', phone: 'phone' });

export const PROOF_METHODS = Object.freeze({
  passkey: 'passkey',
  authenticator: 'authenticator',
  emailCode: 'email_code',
  phoneCode: 'phone_code',
  recoveryCode: 'recovery_code',
  password: 'password',
  directory: 'directory',
});

export const SIGN_IN_METHODS = Object.freeze({ federated: 'federated', directory: 'directory' });
export const REQUIREMENTS = Object.freeze({ optional: 'optional', required: 'required' });

export const ACTION_OUTCOMES = Object.freeze({
  done: 'done',
  proofNeeded: 'proof_needed',
  wrong: 'wrong',
  refused: 'refused',
  limited: 'limited',
  failed: 'failed',
});

const STATUS_WRONG_PROOF = 469;
const STATUS_TOO_MANY = 429;
const SENT_METHOD_OF_KIND = Object.freeze({
  [FACTOR_KINDS.email]: PROOF_METHODS.emailCode,
  [FACTOR_KINDS.phone]: PROOF_METHODS.phoneCode,
});

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const RELATIVE_LIMIT_DAYS = 7;
const ACTIVE_NOW_MILLISECONDS = 5 * MINUTE;
const CJK_END = /[\u3000-\u9fff\uff00-\uffef]$/;
const CJK_START = /^[\u3000-\u9fff\uff00-\uffef]/;

const BROWSERS = [
  { name: 'Edge', pattern: /\bEdg(e|A|iOS)?\// },
  { name: 'Opera', pattern: /\bOPR\// },
  { name: 'Samsung Internet', pattern: /\bSamsungBrowser\// },
  { name: 'Firefox', pattern: /\b(Firefox|FxiOS)\// },
  { name: 'Chrome', pattern: /\b(Chrome|CriOS)\// },
  { name: 'Safari', pattern: /\bSafari\// },
];

const SYSTEMS = [
  { name: 'iPhone', pattern: /\biPhone\b/ },
  { name: 'iPad', pattern: /\biPad\b/ },
  { name: 'Android', pattern: /\bAndroid\b/ },
  { name: 'Windows', pattern: /\bWindows\b/ },
  { name: 'ChromeOS', pattern: /\bCrOS\b/ },
  { name: 'macOS', pattern: /\bMac OS X\b|\bMacintosh\b/ },
  { name: 'Linux', pattern: /\bLinux\b/ },
];

const statusOf = (answer) => Number(answer?.status) || 0;
const nameOf = (value) => (typeof value === 'string' ? value : value?.name || '');
const momentOf = (value) => {
  const moment = typeof value === 'object' && value !== null ? value.timestamp : value;
  const milliseconds = typeof moment === 'number' ? moment : Date.parse(moment);

  return Number.isFinite(milliseconds) && milliseconds > 0 ? milliseconds : null;
};

/** The items of a "mine" list: `{ ok, items, extra }`. An answer that cannot be read is a failure, never an empty list. */
export function readList(answer) {
  const items = answer?.result?.items;

  if (!answer?.success || !Array.isArray(items)) {
    return { ok: false, items: [], extra: {} };
  }

  const { items: _items, ...extra } = answer.result;

  return { ok: true, items, extra };
}

/** Whether the service asks the person to prove who they are again before this action. */
export const needsProof = (answer) => statusOf(answer) === 401 && Boolean(answer?.transport?.stepUp);

/** What happened to an action that changes something. */
export function readActionAnswer(answer) {
  if (answer?.success) {
    return { outcome: ACTION_OUTCOMES.done, result: answer.result ?? null };
  }

  if (needsProof(answer)) {
    return { outcome: ACTION_OUTCOMES.proofNeeded };
  }

  const status = statusOf(answer);

  if (status === STATUS_TOO_MANY) {
    return { outcome: ACTION_OUTCOMES.limited, retryAfterSeconds: answer?.transport?.retryAfterSeconds ?? null };
  }

  if (status === STATUS_WRONG_PROOF) {
    return { outcome: ACTION_OUTCOMES.wrong };
  }

  return { outcome: status >= 400 && status < 500 ? ACTION_OUTCOMES.refused : ACTION_OUTCOMES.failed, status };
}

/** What the panel cannot learn from the lists: the password, how this session was opened and what the organization asks. */
export function readOverview(answer) {
  const result = answer?.result;

  if (!answer?.success || !result || typeof result !== 'object') {
    return { ok: false };
  }

  // The service calls it `password_state`: its answers never carry a field named `password`.
  const password = result.password_state || null;
  const method = nameOf(result.sign_in?.method);
  const organization = result.organization?.id
    ? {
        id: result.organization.id,
        name: result.organization.name || '',
        isSecondStepRequired: nameOf(result.organization.second_factor_requirement) === REQUIREMENTS.required,
      }
    : null;

  return {
    ok: true,
    email: result.email || '',
    password: { isSet: Boolean(password?.is_set), changedAt: momentOf(password?.changed_at) },
    signIn: { method, provider: result.sign_in?.provider?.name ? { name: result.sign_in.provider.name } : null },
    organization,
    isManagedByProvider: [SIGN_IN_METHODS.federated, SIGN_IN_METHODS.directory].includes(method),
  };
}

/** A factor as the screens use it. */
export function readFactor(factor) {
  return {
    id: factor?.id || '',
    kind: nameOf(factor?.kind),
    label: factor?.label || '',
    hint: factor?.destination_hint || '',
    addedAt: momentOf(factor?.confirmed_at) || momentOf(factor?.created),
  };
}

/**
 * The ways a person may prove who they are again, in the order they are offered. Somebody with a
 * factor or a passkey of their own must use one of them: the password alone does not count.
 */
export function proofMethodsOf({
  factors = [],
  passkeyCount = 0,
  recoveryCodesRemaining = 0,
  canUsePasskey = true,
  passwordProof = undefined,
} = {}) {
  const methods = [];

  if (passkeyCount > 0 && canUsePasskey) {
    methods.push({ method: PROOF_METHODS.passkey });
  }

  factors.map(readFactor).forEach((factor) => {
    if (factor.kind === FACTOR_KINDS.authenticator && !methods.some((entry) => entry.method === PROOF_METHODS.authenticator)) {
      methods.push({ method: PROOF_METHODS.authenticator });
    }

    if (SENT_METHOD_OF_KIND[factor.kind]) {
      methods.push({ method: SENT_METHOD_OF_KIND[factor.kind], factorId: factor.id, hint: factor.hint });
    }
  });

  if (!methods.length) {
    return passwordProofOf(passwordProof);
  }

  return recoveryCodesRemaining > 0 ? [...methods, { method: PROOF_METHODS.recoveryCode }] : methods;
}

/**
 * The password that proves it again for a person with no factor of their own, as the service says
 * it in `password_proof`: the one of Veripass, the one of the directory the session was opened
 * with, or none when that directory is switched off. An account that has no password (a quick
 * sign-up) proves it with a code to its address. A service that does not say it asks for the
 * password of Veripass, as before.
 */
function passwordProofOf(passwordProof) {
  if (passwordProof === null) {
    return [];
  }

  if (passwordProof?.method === PROOF_METHODS.emailCode) {
    return [{ method: PROOF_METHODS.emailCode, hint: passwordProof.hint || null }];
  }

  if (passwordProof?.method === PROOF_METHODS.directory) {
    return [{ method: PROOF_METHODS.directory, directoryName: passwordProof.directory_name || null }];
  }

  return [{ method: PROOF_METHODS.password }];
}

/** The ways that are typed as a password. */
export const isPasswordProof = (method) => [PROOF_METHODS.password, PROOF_METHODS.directory].includes(method);

export const isSentProof = (method) => [PROOF_METHODS.emailCode, PROOF_METHODS.phoneCode].includes(method);

/**
 * Several short sentences as one line: a piece that already ends in a full stop ("Acme S.A.S.") does not get a second one.
 * Chinese pieces are joined with a full-width stop and no space.
 */
export const sentencesOf = (pieces = []) =>
  pieces
    .map((piece) => String(piece ?? '').trim())
    .filter(Boolean)
    .reduce((line, piece) => {
      if (!line) {
        return piece;
      }

      const head = line.replace(/[.。]$/, '');

      return CJK_END.test(head) || CJK_START.test(piece) ? `${head}。${piece}` : `${head}. ${piece}`;
    }, '');

/** The browser and the system a session or a device says it is, or empty strings when it does not say. */
export function deviceOf(userAgent = '') {
  const text = String(userAgent || '');

  return {
    browser: BROWSERS.find((entry) => entry.pattern.test(text))?.name || '',
    system: SYSTEMS.find((entry) => entry.pattern.test(text))?.name || '',
  };
}

/** The name of a country by its two-letter code, in the language of the screen. */
export function countryOf(code, locale = 'en') {
  const cleaned = String(code || '')
    .trim()
    .toUpperCase();

  if (!/^[A-Z]{2}$/.test(cleaned)) {
    return '';
  }

  try {
    return new Intl.DisplayNames([intlLocaleOf(locale)], { type: 'region' }).of(cleaned) || '';
  } catch (failure) {
    return '';
  }
}

/** A day as a person reads it ("December 3, 2026"), or '' when there is none. */
export function dayOf(moment, locale = 'en') {
  const milliseconds = momentOf(moment);

  return milliseconds ? new Intl.DateTimeFormat(intlLocaleOf(locale), { dateStyle: 'long' }).format(new Date(milliseconds)) : '';
}

/**
 * When something happened, as it is said in a sentence: `{ kind: 'relative', text }` for the last
 * week ("today", "2 hours ago") and `{ kind: 'day', text }` before that. Null when it never happened.
 */
export function whenOf(moment, { now = Date.now(), locale = 'en' } = {}) {
  const milliseconds = momentOf(moment);

  if (!milliseconds) {
    return null;
  }

  const elapsed = Math.max(0, now - milliseconds);
  const relative = new Intl.RelativeTimeFormat(intlLocaleOf(locale), { numeric: 'auto' });

  if (elapsed < HOUR) {
    return { kind: 'relative', text: relative.format(-Math.max(1, Math.round(elapsed / MINUTE)), 'minute') };
  }

  const startOfToday = new Date(now).setHours(0, 0, 0, 0);

  if (milliseconds >= startOfToday) {
    return elapsed < 6 * HOUR
      ? { kind: 'relative', text: relative.format(-Math.round(elapsed / HOUR), 'hour') }
      : { kind: 'relative', text: relative.format(0, 'day') };
  }

  const days = Math.ceil((startOfToday - milliseconds) / DAY);

  return days <= RELATIVE_LIMIT_DAYS
    ? { kind: 'relative', text: relative.format(-days, 'day') }
    : { kind: 'day', text: dayOf(milliseconds, locale) };
}

/** A session as the screens use it. */
export function readSession(session, { now = Date.now() } = {}) {
  const lastSeenAt = momentOf(session?.last_seen_at) || momentOf(session?.authenticated_at) || momentOf(session?.created);

  return {
    id: session?.id || '',
    isCurrent: Boolean(session?.is_current),
    ...deviceOf(session?.client?.user_agent),
    country: session?.client?.country || '',
    lastSeenAt,
    isActiveNow: Boolean(session?.is_current) || (lastSeenAt !== null && now - lastSeenAt <= ACTIVE_NOW_MILLISECONDS),
  };
}

/** The sessions with this one first, then the most recently used. */
export function sortSessions(sessions = [], options = {}) {
  return sessions
    .map((session) => readSession(session, options))
    .sort((left, right) => Number(right.isCurrent) - Number(left.isCurrent) || (right.lastSeenAt || 0) - (left.lastSeenAt || 0));
}

/** A remembered device as the screens use it. */
export function readDevice(device) {
  return {
    id: device?.id || '',
    isCurrent: Boolean(device?.is_current),
    label: device?.label || '',
    ...deviceOf(device?.label),
    country: device?.last_country || '',
    firstSeenAt: momentOf(device?.first_seen_at) || momentOf(device?.created),
    lastSeenAt: momentOf(device?.last_seen_at),
  };
}

/** A passkey as the screens use it. */
export function readPasskey(passkey) {
  return {
    id: passkey?.id || '',
    label: passkey?.label || '',
    createdAt: momentOf(passkey?.created),
    lastUsedAt: momentOf(passkey?.last_used_at),
    isCurrent: Boolean(passkey?.is_current),
  };
}

/** A personal key as the screens use it. The key itself is never in a list. */
export function readPersonalKey(key) {
  return {
    id: key?.id || '',
    name: key?.name || '',
    hint: key?.key_hint || key?.public_id || '',
    organizationId: key?.organization_id || '',
    organizationName: key?.organization_name || '',
    expiresAt: momentOf(key?.expires_at),
    lastUsedAt: momentOf(key?.last_used_at),
  };
}

/** A connected application as the screens use it. */
export function readConnectedApplication(consent) {
  const permissions = Array.isArray(consent?.permissions)
    ? consent.permissions.map((permission) => permission?.title || permission?.name).filter(Boolean)
    : (Array.isArray(consent?.scopes) ? consent.scopes : []).filter((scope) => typeof scope === 'string');

  return {
    id: consent?.id || '',
    name: consent?.client_name || consent?.client_id || '',
    organizationId: consent?.organization_id || '',
    organizationName: consent?.organization_name || '',
    permissions,
    grantedAt: momentOf(consent?.granted_at) || momentOf(consent?.created),
  };
}

/** Several things as one phrase ("read members, read teams and run workflows"), each starting in lower case. */
export function phraseOf(things = [], locale = 'en') {
  const lowered = things.map((thing) => String(thing).charAt(0).toLowerCase() + String(thing).slice(1));

  try {
    return new Intl.ListFormat(intlLocaleOf(locale), { style: 'long', type: 'conjunction' }).format(lowered);
  } catch (failure) {
    return lowered.join(', ');
  }
}

/** What the "create a key" form offers. */
export function readKeyOptions(answer) {
  const result = answer?.result;

  if (!answer?.success || !result || typeof result !== 'object') {
    return { ok: false, organizations: [], scopes: [], lifetime: { defaultDays: 90, maxDays: 365 } };
  }

  const listOf = (value) => (Array.isArray(value) ? value : []);

  return {
    ok: true,
    organizations: listOf(result.organizations)
      .filter((organization) => organization?.id)
      .map((organization) => ({ value: organization.id, label: organization.name || organization.id })),
    scopes: listOf(result.scopes)
      .filter((scope) => scope?.name)
      .map((scope) => ({ value: scope.name, label: scope.title || scope.name })),
    lifetime: {
      defaultDays: Number(result.lifetime?.default_days) || 90,
      maxDays: Number(result.lifetime?.max_days) || 365,
    },
  };
}

/** The lifetimes a key may be given, in days: the usual ones that fit under the maximum of the service. */
export function keyLifetimesOf({ maxDays = 365 } = {}) {
  const usual = [30, 60, 90, 180, 365].filter((days) => days <= maxDays);

  return usual.includes(maxDays) ? usual : [...usual, maxDays];
}

/** The seed of an authenticator in groups of four, as a person copies it by hand. */
export const groupedSeedOf = (seed = '') =>
  (
    String(seed)
      .replace(/\s+/g, '')
      .match(/.{1,4}/g) || []
  ).join(' ');

/** What an authenticator enrolment answered, whatever the service called the seed. */
export function readAuthenticatorSetup(result) {
  const address = result?.otpauth_uri || result?.otpauth_url || '';
  const seed = result?.secret || result?.seed || '';

  return address && seed && result?.id ? { id: result.id, address, seed } : null;
}

/** The text of the file a person downloads with their recovery codes. */
export function recoveryFileOf({ codes = [], title = '', note = '' } = {}) {
  const heading = [title, note].filter(Boolean);

  return [...heading, ...(heading.length ? [''] : []), ...codes, ''].join('\n');
}

/** What the row of the two steps says: which method is the active one, if any. */
export function twoStepSummaryOf({ factors = [], isRequired = false } = {}) {
  const kinds = factors.map((factor) => readFactor(factor).kind);
  const first = [FACTOR_KINDS.authenticator, FACTOR_KINDS.email, FACTOR_KINDS.phone].find((kind) => kinds.includes(kind)) || null;

  return { isActive: Boolean(first), kind: first, isRequiredWithoutOwn: isRequired && !first };
}

/**
 * An account that enters with nothing but a password: the panel suggests a stronger way. An account
 * without a password (a quick sign-up) enters with a code to its address and is not told so.
 */
export const isPasswordOnly = ({ factorCount = 0, passkeyCount = 0, isManagedByProvider = false, hasPassword = true } = {}) =>
  hasPassword && !isManagedByProvider && factorCount === 0 && passkeyCount === 0;

/** The initials an application or an organization is drawn with when it has no logo. */
export function initialsOf(name = '') {
  const words = String(name).trim().split(/\s+/).filter(Boolean);

  if (!words.length) {
    return '?';
  }

  return (words.length === 1 ? words[0].slice(0, 1) : words[0].charAt(0) + words[1].charAt(0)).toUpperCase();
}

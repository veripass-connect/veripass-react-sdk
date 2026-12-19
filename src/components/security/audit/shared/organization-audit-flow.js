/**
 * What the security log of an organization is made of, without a screen: the readers of what the
 * service answers, the filters of the list, how an entry is told and what an export is cut into.
 */
export const AUDIT_PERMISSION = 'audit.read';

export const AUDIT_ACTIONS = Object.freeze({
  signIn: 'sign_in',
  secondStep: 'second_step',
  change: 'change',
  accessDenied: 'access_denied',
  policyDecision: 'policy_decision',
  directoryChange: 'directory_change',
  delegation: 'delegation',
  sessionsClosed: 'sessions_closed',
  logRead: 'log_read',
  logSealed: 'log_sealed',
  consent: 'consent',
  tokenGrant: 'token_grant',
  tokenRevoked: 'token_revoked',
  applicationRegistered: 'application_registered',
  biometric: 'biometric',
  verification: 'verification',
  verificationRequest: 'verification_request',
});

export const AUDIT_OUTCOMES = Object.freeze({
  success: 'success',
  failure: 'failure',
  denied: 'denied',
  challenged: 'challenged',
});

export const ACTOR_KINDS = Object.freeze({
  person: 'person',
  service: 'service',
  agent: 'agent',
  directory: 'directory',
  platform: 'platform',
  system: 'system',
  unknown: 'unknown',
});

export const AUDIT_PERIODS = Object.freeze({
  today: 'today',
  week: 'week',
  month: 'month',
  all: 'all',
  between: 'between',
});

/** How an entry ended, as the list paints it: nothing to see, something refused or failed, something asked. */
export const ENTRY_TONES = Object.freeze({ plain: 'plain', bad: 'bad', ask: 'ask' });

/** What a fact of an entry holds, so the screen knows how to write it. */
export const FACT_KINDS = Object.freeze({
  text: 'text',
  code: 'code',
  person: 'person',
  permission: 'permission',
  permissions: 'permissions',
  resource: 'resource',
  application: 'application',
  rules: 'rules',
  methods: 'methods',
  number: 'number',
  read: 'read',
});

export const VERIFY_STATES = Object.freeze({ idle: 'idle', running: 'running', done: 'done', failed: 'failed' });
export const EXPORT_STATES = Object.freeze({
  closed: 'closed',
  counting: 'counting',
  ready: 'ready',
  running: 'running',
  done: 'done',
  failed: 'failed',
});

/** Why a chain does not hold, as the service names it. Any other reason is told with the general sentence. */
export const BROKEN_REASONS = Object.freeze([
  'entry_changed',
  'previous_hash_mismatch',
  'missing_entry',
  'sealed_entries_missing',
  'seal_changed',
  'previous_seal_mismatch',
  'entries_do_not_match_seal',
]);

/** What can be written in the chain of an organization, in the order the filter offers it. */
export const ORGANIZATION_ACTIONS = Object.freeze([
  'signIn',
  'secondStep',
  'change',
  'accessDenied',
  'policyDecision',
  'directoryChange',
  'delegation',
  'sessionsClosed',
  'consent',
  'tokenGrant',
  'tokenRevoked',
  'logRead',
  'logSealed',
]);

export const ENTRIES_PAGE = 50;
export const SEALS_PAGE = 200;
export const SEALS_SHOWN = 3;
export const SEALS_STEP = 10;
export const EXPORT_FILE_ENTRIES = 5000;

export const DEFAULT_FILTERS = Object.freeze({
  action: '',
  outcome: '',
  actor: '',
  period: AUDIT_PERIODS.week,
  from: '',
  to: '',
});

const DAY = 24 * 60 * 60 * 1000;
const RULE_DENIED = 'access_rule_denied';
const DATE_INPUT = /^(\d{4})-(\d{2})-(\d{2})$/;

const languageOf = (locale) => (String(locale || '').startsWith('es') ? 'es' : 'en');
const nameOf = (value) => (typeof value === 'string' ? value : value?.name || '');
const textOf = (value) => (typeof value === 'string' ? value : '');
const numberOf = (value) => (Number.isFinite(Number(value)) && value !== null && value !== '' ? Number(value) : null);
const listOf = (value) => (Array.isArray(value) ? value : []);

/* Reading what the service answers */

export function readEntry(item = {}) {
  const actor = item.actor || {};
  const target = item.target || {};
  const origin = item.origin || {};

  return {
    id: textOf(item.id),
    sequence: numberOf(item.sequence) || 0,
    at: numberOf(item.occurred_at),
    action: nameOf(item.action),
    outcome: nameOf(item.outcome),
    actor: {
      kind: nameOf(actor.kind) || ACTOR_KINDS.unknown,
      userId: textOf(actor.user_id),
      clientId: textOf(actor.client_id),
    },
    target: {
      id: textOf(target.id),
      userId: textOf(target.user_id),
      type: textOf(target.type),
      collection: textOf(target.collection),
    },
    origin: {
      ip: textOf(origin.ip_address),
      country: textOf(origin.country),
      userAgent: textOf(origin.user_agent),
    },
    detail: item.detail && typeof item.detail === 'object' ? item.detail : {},
    hash: textOf(item.hash),
    previousHash: textOf(item.previous_hash),
  };
}

/** A page of entries: `{ ok, entries, total }`. An answer that cannot be read is a failure, never an empty list. */
export function readEntries(answer) {
  const items = answer?.result?.items;

  if (!answer?.success || !Array.isArray(items)) {
    return { ok: false, entries: [], total: 0 };
  }

  return { ok: true, entries: items.map(readEntry), total: numberOf(answer.result.totalItems) ?? items.length };
}

/** One entry asked by its id or by its number: `{ ok, entry }`. `entry` is null when there is none the person may see. */
export function readOneEntry(answer) {
  if (!answer?.success) {
    return { ok: false, entry: null };
  }

  const found = Array.isArray(answer.result?.items) ? answer.result.items[0] : answer.result;

  return { ok: true, entry: found?.id ? readEntry(found) : null };
}

export function readSeal(item = {}) {
  return {
    id: textOf(item.id),
    day: textOf(item.day),
    first: numberOf(item.first_sequence) || 0,
    last: numberOf(item.last_sequence) || 0,
    count: numberOf(item.entry_count) || 0,
    hash: textOf(item.hash),
    lastHash: textOf(item.last_hash),
    previousSealHash: textOf(item.previous_seal_hash),
    sealedAt: numberOf(item.sealed_at),
    algorithms: listOf(item.signatures)
      .map((signature) => textOf(signature?.algorithm))
      .filter(Boolean),
  };
}

/** The seals of a chain, the newest first: `{ ok, seals, total }`. */
export function readSeals(answer) {
  const items = answer?.result?.items;

  if (!answer?.success || !Array.isArray(items)) {
    return { ok: false, seals: [], total: 0 };
  }

  return { ok: true, seals: items.map(readSeal), total: numberOf(answer.result.totalItems) ?? items.length };
}

/** The actions and the outcomes the service knows, by name, in the order it gives them. */
export function readCatalog(answer) {
  const namesOf = (catalog) =>
    Object.values(catalog || {})
      .map(nameOf)
      .filter(Boolean);

  if (!answer?.success) {
    return { actions: [], outcomes: [] };
  }

  return { actions: namesOf(answer.result?.actions), outcomes: namesOf(answer.result?.outcomes) };
}

/** A part of a verification: `{ ok, valid, entries, seals, unsealed, broken, nextFrom }`. */
export function readVerification(answer) {
  const result = answer?.result;

  if (!answer?.success || !result || typeof result.valid !== 'boolean') {
    return { ok: false, valid: false, entries: 0, seals: 0, unsealed: 0, broken: null, nextFrom: null };
  }

  return {
    ok: true,
    valid: result.valid,
    entries: numberOf(result.entries_checked) || 0,
    seals: numberOf(result.seals_checked) || 0,
    unsealed: numberOf(result.unsealed_entries) || 0,
    broken: result.broken ? { sequence: numberOf(result.broken.sequence) || 0, reason: textOf(result.broken.reason) } : null,
    nextFrom: numberOf(result.next_from),
  };
}

/** A verification made of several parts: the counts add up and it stops being whole at the first part that does not hold. */
export function addVerification(whole, part) {
  if (!whole) {
    return part;
  }

  return {
    ...part,
    valid: whole.valid && part.valid,
    entries: whole.entries + part.entries,
    seals: whole.seals + part.seals,
    broken: whole.broken || part.broken,
  };
}

/** The sentence a broken chain is told with: the reason of the service when the screen knows it, `other` when not. */
export const brokenReasonOf = (reason) => (BROKEN_REASONS.includes(reason) ? reason : 'other');

/** A part of an export as the service answers it, to be saved as it came: `{ ok, file, first, last, nextFrom }`. */
export function readExport(answer) {
  const result = answer?.result;

  if (!answer?.success || !result || !Array.isArray(result.entries)) {
    return { ok: false, file: null, first: 0, last: 0, nextFrom: null };
  }

  const sequences = result.entries.map((entry) => numberOf(entry?.sequence) || 0);

  return {
    ok: true,
    file: result,
    first: sequences[0] || 0,
    last: sequences[sequences.length - 1] || 0,
    nextFrom: numberOf(result.next_from),
  };
}

/* Filters */

/** A day typed in a date field (`2026-12-01`) as a moment of the person's own clock: its first instant, or its last. */
export function dayInputOf(value, { isEnd = false } = {}) {
  const found = DATE_INPUT.exec(String(value || ''));

  if (!found) {
    return null;
  }

  const [, year, month, day] = found.map(Number);
  const moment = isEnd ? new Date(year, month - 1, day, 23, 59, 59, 999) : new Date(year, month - 1, day);

  return Number.isFinite(moment.getTime()) ? moment.getTime() : null;
}

/** From when to when a period reaches: `{ from, to }` in milliseconds, null where it has no end. */
export function rangeOf(filters = DEFAULT_FILTERS, { now = Date.now() } = {}) {
  const startOfToday = new Date(now).setHours(0, 0, 0, 0);

  switch (filters.period) {
    case AUDIT_PERIODS.today:
      return { from: startOfToday, to: null };
    case AUDIT_PERIODS.week:
      return { from: startOfToday - 6 * DAY, to: null };
    case AUDIT_PERIODS.month:
      return { from: startOfToday - 29 * DAY, to: null };
    case AUDIT_PERIODS.between:
      return { from: dayInputOf(filters.from), to: dayInputOf(filters.to, { isEnd: true }) };
    default:
      return { from: null, to: null };
  }
}

/** Whether the two days of "between two dates" are the wrong way round. */
export function isRangeBackwards(filters = DEFAULT_FILTERS) {
  const { from, to } = rangeOf({ ...filters, period: AUDIT_PERIODS.between });

  return filters.period === AUDIT_PERIODS.between && from !== null && to !== null && from > to;
}

/** What is asked of the service for a page of the list. */
export function queryOf({ organizationId, filters = DEFAULT_FILTERS, page = 1, now = Date.now() }) {
  const { from, to } = rangeOf(filters, { now });

  return {
    queryselector: 'organization-id',
    search: organizationId,
    page,
    pageSize: ENTRIES_PAGE,
    ...(filters.action ? { action: filters.action } : {}),
    ...(filters.outcome ? { outcome: filters.outcome } : {}),
    ...(filters.actor ? { actor: filters.actor } : {}),
    ...(from !== null ? { from } : {}),
    ...(to !== null ? { to } : {}),
  };
}

/** Whether the list is narrowed by something the person chose. The period it opens with does not count. */
export const hasFilters = (filters = DEFAULT_FILTERS) =>
  Object.keys(DEFAULT_FILTERS).some((key) => (filters[key] || '') !== DEFAULT_FILTERS[key]);

/* How an entry is told */

/** Whether a rule of the organization is what refused it. */
export function isRefusedByRule(entry) {
  if (entry.outcome !== AUDIT_OUTCOMES.denied) {
    return false;
  }

  return (
    entry.action === AUDIT_ACTIONS.policyDecision ||
    (entry.action === AUDIT_ACTIONS.signIn && entry.detail.reason === RULE_DENIED)
  );
}

/** The key of the sentence that says how an entry ended. */
export const outcomeKeyOf = (entry) => (isRefusedByRule(entry) ? 'deniedByRule' : entry.outcome || AUDIT_OUTCOMES.success);

export function toneOf(entry) {
  if (entry.outcome === AUDIT_OUTCOMES.challenged) {
    return ENTRY_TONES.ask;
  }

  return [AUDIT_OUTCOMES.denied, AUDIT_OUTCOMES.failure].includes(entry.outcome) ? ENTRY_TONES.bad : ENTRY_TONES.plain;
}

/**
 * What happened, as a key of the texts and what fills it. A change is told with the permission it
 * was let through with; an access a person gave is told apart from one that ended.
 */
export function whatOf(entry) {
  if (entry.action === AUDIT_ACTIONS.change && entry.detail.permission) {
    return { key: 'changeWith', permission: textOf(entry.detail.permission) };
  }

  if (entry.action === AUDIT_ACTIONS.consent && entry.detail.given === false) {
    return { key: 'consentEnded' };
  }

  return { key: Object.keys(AUDIT_ACTIONS).find((name) => AUDIT_ACTIONS[name] === entry.action) || 'other' };
}

/** The key of the title of an opened sign-in: one that did not end well says so in its title. */
export function signInTitleKeyOf(entry) {
  if (entry.action !== AUDIT_ACTIONS.signIn || entry.outcome === AUDIT_OUTCOMES.success) {
    return '';
  }

  return isRefusedByRule(entry) ? 'signInDeniedByRule' : `signIn_${entry.outcome}`;
}

/** Who did it, as a kind and the id its name is looked up with. An application that acts for a person is told by the person. */
export function whoOf(entry) {
  const { kind, userId, clientId } = entry.actor;

  if (kind === ACTOR_KINDS.person) {
    return { kind, userId, clientId: '' };
  }

  if ([ACTOR_KINDS.service, ACTOR_KINDS.agent].includes(kind)) {
    return { kind, userId: '', clientId };
  }

  return { kind: Object.values(ACTOR_KINDS).includes(kind) ? kind : ACTOR_KINDS.unknown, userId: '', clientId: '' };
}

const fact = (key, kind, value) => ({ key, kind, value });
const hasValue = (entry) => (Array.isArray(entry.value) ? entry.value.length > 0 : entry.value !== '' && entry.value !== null);

/**
 * What an opened entry says besides who, from where and how it ended: `[{ key, kind, value }]`.
 * `key` names the label in the texts and `kind` how the value is written. Only what the entry
 * holds is listed: a fact without a value is left out.
 */
export function factsOf(entry) {
  const { detail, target, actor } = entry;
  const rules = listOf(detail.rules)
    .map((rule) => textOf(rule?.name))
    .filter(Boolean);
  const permissions = listOf(detail.permissions).map(textOf).filter(Boolean);
  const byAction = {
    [AUDIT_ACTIONS.signIn]: () => [
      fact('rule', FACT_KINDS.rules, rules),
      fact('methods', FACT_KINDS.methods, listOf(detail.methods).map(nameOf).filter(Boolean)),
      fact('provider', FACT_KINDS.text, textOf(detail.provider)),
    ],
    [AUDIT_ACTIONS.change]: () => [
      fact('route', FACT_KINDS.code, textOf(detail.route)),
      fact('record', FACT_KINDS.code, target.id),
      fact('status', FACT_KINDS.number, numberOf(detail.status)),
    ],
    [AUDIT_ACTIONS.accessDenied]: () => [
      fact('route', FACT_KINDS.code, textOf(detail.route)),
      fact('missingPermission', FACT_KINDS.permission, textOf(detail.permission)),
    ],
    [AUDIT_ACTIONS.policyDecision]: () => [
      fact('route', FACT_KINDS.code, textOf(detail.route)),
      fact('permission', FACT_KINDS.permission, textOf(detail.permission)),
      fact('rule', FACT_KINDS.rules, rules),
    ],
    [AUDIT_ACTIONS.directoryChange]: () => [
      fact('route', FACT_KINDS.code, [textOf(detail.method), target.collection].filter(Boolean).join(' ')),
      fact('record', FACT_KINDS.code, target.id),
      fact('status', FACT_KINDS.number, numberOf(detail.status)),
    ],
    [AUDIT_ACTIONS.delegation]: () => [
      fact('forPerson', FACT_KINDS.person, target.userId),
      fact('resource', FACT_KINDS.resource, textOf(detail.resource)),
      fact('permissions', FACT_KINDS.permissions, permissions),
    ],
    [AUDIT_ACTIONS.sessionsClosed]: () => [
      fact('ofPerson', FACT_KINDS.person, target.userId),
      fact('sessions', FACT_KINDS.number, numberOf(detail.sessions)),
    ],
    [AUDIT_ACTIONS.logRead]: () => [
      fact('read', FACT_KINDS.read, textOf(detail.read)),
      fact('entries', FACT_KINDS.number, numberOf(detail.entries ?? detail.entries_checked)),
    ],
    [AUDIT_ACTIONS.consent]: () => [
      fact('application', FACT_KINDS.application, target.id),
      fact('ofPerson', FACT_KINDS.person, target.userId),
    ],
    [AUDIT_ACTIONS.tokenGrant]: () => [
      fact('application', FACT_KINDS.application, actor.kind === ACTOR_KINDS.person ? actor.clientId : ''),
      fact('grant', FACT_KINDS.code, textOf(detail.grant)),
      fact('resource', FACT_KINDS.resource, textOf(detail.resource)),
      fact('permissions', FACT_KINDS.permissions, permissions),
      fact('error', FACT_KINDS.text, textOf(detail.reason) || textOf(detail.error)),
    ],
    [AUDIT_ACTIONS.tokenRevoked]: () => [
      fact('application', FACT_KINDS.application, actor.kind === ACTOR_KINDS.person ? actor.clientId : ''),
    ],
    [AUDIT_ACTIONS.logSealed]: () => [fact('entries', FACT_KINDS.number, numberOf(detail.entries ?? detail.entry_count))],
  };

  return (byAction[entry.action]?.() || []).filter(hasValue);
}

/** The people an entry names, by id, so their names are asked once. */
export const peopleIdsOf = (entries = []) => [
  ...new Set(entries.flatMap((entry) => [entry.actor.userId, entry.target.userId]).filter(Boolean)),
];

/** The names of some clients by their id, out of the list of the organization. A client without a name is left out. */
export function readClientNames(answer) {
  const items = answer?.success && Array.isArray(answer.result?.items) ? answer.result.items : [];

  return Object.fromEntries(items.filter((item) => item?.id && item.name).map((item) => [item.id, item.name]));
}

/** The names of some APIs by their identifier. */
export function readResourceNames(answer) {
  const items = answer?.success && Array.isArray(answer.result?.items) ? answer.result.items : [];

  return Object.fromEntries(items.filter((item) => item?.identifier && item.name).map((item) => [item.identifier, item.name]));
}

/* Moments and numbers */

const sameDay = (one, other) => new Date(one).setHours(0, 0, 0, 0) === new Date(other).setHours(0, 0, 0, 0);

/** The hour of a moment ("14:32"), with seconds when asked. */
export function hourOf(moment, { locale = 'en', hasSeconds = false } = {}) {
  if (!moment) {
    return '';
  }

  return new Intl.DateTimeFormat(languageOf(locale), {
    hour: '2-digit',
    minute: '2-digit',
    ...(hasSeconds ? { second: '2-digit' } : {}),
    hourCycle: 'h23',
  }).format(new Date(moment));
}

/**
 * When an entry happened, as a row says it: `{ kind: 'today' | 'yesterday', hour }` for the last
 * two days and `{ kind: 'day', day }` before that, with the year only when it is another one.
 */
export function rowMomentOf(moment, { now = Date.now(), locale = 'en' } = {}) {
  if (!moment) {
    return { kind: 'day', day: '' };
  }

  if (sameDay(moment, now)) {
    return { kind: 'today', hour: hourOf(moment, { locale }) };
  }

  if (sameDay(moment, now - DAY)) {
    return { kind: 'yesterday', hour: hourOf(moment, { locale }) };
  }

  const isThisYear = new Date(moment).getFullYear() === new Date(now).getFullYear();
  const day = new Intl.DateTimeFormat(languageOf(locale), {
    day: 'numeric',
    month: 'long',
    ...(isThisYear ? {} : { year: 'numeric' }),
  }).format(new Date(moment));

  return { kind: 'day', day };
}

/** A day of a seal (`2026-12-17`, a day of the universal clock) as a person reads it. */
export function sealDayOf(day, locale = 'en') {
  const found = DATE_INPUT.exec(String(day || ''));

  if (!found) {
    return '';
  }

  const [, year, month, date] = found.map(Number);

  return new Intl.DateTimeFormat(languageOf(locale), { dateStyle: 'long', timeZone: 'UTC' }).format(
    new Date(Date.UTC(year, month - 1, date)),
  );
}

/** The day and the hour a seal was put, in the universal clock: `{ day, hour }`. */
export function sealMomentOf(moment, locale = 'en') {
  if (!moment) {
    return { day: '', hour: '' };
  }

  const language = languageOf(locale);

  return {
    day: new Intl.DateTimeFormat(language, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(moment)),
    hour: new Intl.DateTimeFormat(language, { hour: 'numeric', minute: '2-digit', hourCycle: 'h23', timeZone: 'UTC' }).format(
      new Date(moment),
    ),
  };
}

/** A count as a person reads it ("12,840", "12.840"). */
export const countOf = (value, locale = 'en') =>
  new Intl.NumberFormat(languageOf(locale), { useGrouping: 'always', maximumFractionDigits: 0 }).format(Number(value) || 0);

/* Seals and export */

/** The seal an entry is inside of, out of the ones known, or null while it has none. */
export const sealOfEntry = (entry, seals = []) =>
  seals.find((seal) => entry.sequence >= seal.first && entry.sequence <= seal.last) || null;

/** Whether an entry is sealed by a seal older than the ones known. */
export const isSealedBefore = (entry, seals = []) =>
  Boolean(seals.length) && !sealOfEntry(entry, seals) && entry.sequence < seals[seals.length - 1].first;

/** How many files an export of that many entries is cut into. */
export const exportFilesOf = (entries) => Math.max(1, Math.ceil((Number(entries) || 0) / EXPORT_FILE_ENTRIES));

/** The name of a file of an export: the entries it holds are in it, so the files sort by themselves. */
export function exportFileNameOf({ first, last }) {
  const padded = (value) => String(value).padStart(8, '0');

  return `veripass-security-log-${padded(first)}-${padded(last)}.json`;
}

/**
 * What the person-verification screens decide, without React: how an answer of the service is read,
 * which step comes next, what a field must hold before it is sent, how the link for a second device
 * is built and how large a sample may be.
 */

import { intlLocaleOf, languageOf } from '../../../../i18n/locale.js';

export const VERIFICATION_LEVELS = Object.freeze({ unverified: 'unverified', basic: 'basic', verified: 'verified' });

/** How much Veripass trusts a verified person, as their public profile shows it: one of the three, or none while not verified. */
export const ASSURANCE_LEVELS = Object.freeze({ basic: 'basic', substantial: 'substantial', high: 'high' });

export const CASE_STATUSES = Object.freeze({
  draft: 'draft',
  submitted: 'submitted',
  needsMore: 'needs_more',
  verified: 'verified',
});

export const VERIFICATION_PARTS = Object.freeze({ data: 'data', document: 'document', face: 'face' });
export const PART_STATES = Object.freeze({ done: 'done', todo: 'todo', unavailable: 'unavailable' });
export const LOAD_STATES = Object.freeze({ loading: 'loading', ready: 'ready', failed: 'failed' });

/** The screens of the assistant. `data`, `document`, `face` and `send` carry the four marks of its progress. */
export const ASSISTANT_VIEWS = Object.freeze({
  intro: 'intro',
  data: 'data',
  document: 'document',
  face: 'face',
  send: 'send',
  result: 'result',
});

export const PROGRESS_OF_VIEW = Object.freeze({
  [ASSISTANT_VIEWS.data]: 0,
  [ASSISTANT_VIEWS.document]: 1,
  [ASSISTANT_VIEWS.face]: 2,
  [ASSISTANT_VIEWS.send]: 3,
});

export const RESULT_KINDS = Object.freeze({ verified: 'verified', identified: 'identified', pending: 'pending' });

export const VERIFICATION_NAMESPACE = 'veripass';

export const VERIFICATION_EVENTS = Object.freeze({
  started: 'person-verification::started',
  dataSaved: 'person-verification::data-saved',
  documentRead: 'person-verification::document-read',
  faceEnrolled: 'person-verification::face-enrolled',
  voiceEnrolled: 'person-verification::voice-enrolled',
  handoffCreated: 'person-verification::handoff-created',
  handoffFinished: 'person-verification::handoff-finished',
  submitted: 'person-verification::submitted',
  closed: 'person-verification::closed',
  challengePassed: 'person-verification::challenge-passed',
  challengeFailed: 'person-verification::challenge-failed',
  requestDismissed: 'person-verification::request-dismissed',
});

/** The status a person gives a request an organization made of them when they put it away. */
export const REQUEST_DISMISSED = 'dismissed';

export const MODALITIES = Object.freeze({ face: 'face', voice: 'voice' });
export const FACE_POSITIONS = Object.freeze({ center: 'center', up: 'up', right: 'right', down: 'down', left: 'left' });

export const HANDOFF_STATES = Object.freeze({
  waiting: 'waiting',
  opened: 'opened',
  finished: 'finished',
  cancelled: 'cancelled',
  expired: 'expired',
});

/** The most a sample may weigh once decoded, as the service counts it. `fileBytes` is the most a chosen file may weigh before it is even opened. */
export const SAMPLE_LIMITS = Object.freeze({
  documentBytes: 1536 * 1024,
  frameBytes: 300 * 1024,
  recordingBytes: 600 * 1024,
  fileBytes: 20 * 1024 * 1024,
});

export const MEDIA_PROBLEMS = Object.freeze({
  none: 'none',
  denied: 'denied',
  failed: 'failed',
  notImage: 'not_image',
  tooLarge: 'too_large',
});

/** What the service asks of a drawing before it calls it a signature. */
export const SIGNATURE_LIMITS = Object.freeze({
  strokes: 60,
  points: 4000,
  minPoints: 12,
  minDurationMs: 300,
  maxDurationMs: 120000,
  minExtent: 0.05,
});

export const SIGNATURE_PROBLEMS = Object.freeze({ empty: 'empty', short: 'short', long: 'long' });

export const SAMPLE_OUTCOMES = Object.freeze({
  passed: 'passed',
  failed: 'failed',
  spent: 'spent',
  unavailable: 'unavailable',
  gone: 'gone',
  limited: 'limited',
  error: 'error',
});

export const START_OUTCOMES = Object.freeze({
  started: 'started',
  cancelled: 'cancelled',
  notOffered: 'not_offered',
  nothingEnrolled: 'nothing_enrolled',
  limited: 'limited',
  unavailable: 'unavailable',
  gone: 'gone',
  error: 'error',
});

export const DOCUMENT_OUTCOMES = Object.freeze({
  read: 'read',
  mismatch: 'mismatch',
  unread: 'unread',
  wrongKind: 'wrong_kind',
  altered: 'altered',
  expired: 'expired',
  unavailable: 'unavailable',
  engineDown: 'engine_down',
  tooLarge: 'too_large',
  limited: 'limited',
  failed: 'failed',
});

export const DATA_ERRORS = Object.freeze({
  required: 'required',
  numberInvalid: 'number_invalid',
  dateInvalid: 'date_invalid',
  underAge: 'under_age',
  typeUnsupported: 'type_unsupported',
  countryUnsupported: 'country_unsupported',
});

export const DOCUMENT_SIDES = Object.freeze({ front: 'front', back: 'back' });
export const DATE_ORDERS = Object.freeze({ dayFirst: 'day_first', monthFirst: 'month_first', yearFirst: 'year_first' });

const DATA = VERIFICATION_PARTS.data;
const DOCUMENT = VERIFICATION_PARTS.document;
const FACE = VERIFICATION_PARTS.face;

/** Every check of the engine with the part of the assistant that fixes it. */
export const CHECK_PARTS = Object.freeze({
  country_supported: DATA,
  names_present: DATA,
  birth_date_valid: DATA,
  of_age: DATA,
  document_type_supported: DATA,
  document_number_valid: DATA,
  document_unique: DATA,
  document_read: DOCUMENT,
  document_of_declared_kind: DOCUMENT,
  document_not_altered: DOCUMENT,
  document_current: DOCUMENT,
  document_number_matches: DOCUMENT,
  document_names_match: DOCUMENT,
  document_birth_date_matches: DOCUMENT,
  face_enrolled: FACE,
  face_matches_document: FACE,
});

const DOCUMENT_UNIQUE = 'document_unique';
const ONE_SIDED = ['passport'];
const NUMBER_ENDING = 4;
const MAX_AGE_YEARS = 130;
const RING_MARKS = 60;
const SIDE_ANGLES = Object.freeze({ up: -90, right: 0, down: 90, left: 180 });
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;
const LINK_SECRET = /^[A-Za-z0-9_-]{16,256}$/;
const DARK_LUMINANCE = 48;
const STATUS_GONE = [404, 410];

const statusOf = (answer) => Number(answer?.status) || Number(answer?.transport?.status) || 0;
const nameOf = (value) => (typeof value === 'string' ? value : value?.name || '');
const textOf = (value) => (typeof value === 'string' ? value.trim() : '');
const momentOf = (value) => {
  const moment = typeof value === 'object' && value !== null ? value.timestamp : value;
  const milliseconds = typeof moment === 'number' ? moment : Date.parse(moment);

  return Number.isFinite(milliseconds) && milliseconds > 0 ? milliseconds : null;
};

/* The case */

/** A document number as it is compared: upper case, without spaces, dots or dashes. */
export const compactNumber = (value) =>
  String(value ?? '')
    .toUpperCase()
    .replace(/[\s.-]/g, '');

/** The last characters of a number, which is all a screen ever shows of it. */
export const numberEndingOf = (value) => compactNumber(value).slice(-NUMBER_ENDING);

const levelOf = (value) => {
  const name = nameOf(value);

  return Object.values(VERIFICATION_LEVELS).includes(name) ? name : VERIFICATION_LEVELS.unverified;
};

function documentOf(document) {
  if (!document?.read_at) {
    return null;
  }

  return {
    type: document.type || '',
    countryCode: String(document.country_code || '').toLowerCase(),
    numberEnding: document.number_ending || '',
    expiresOn: document.expires_on || null,
    matches: {
      number: document.matches?.number === true,
      names: document.matches?.names === true,
      birthDate: document.matches?.birth_date === true,
    },
  };
}

/**
 * The verification of the signed-in person as the screens use it. `missing` holds the codes of the
 * checks that failed the last time the case was decided.
 */
/**
 * What organizations asked of the person, as the service answers it: `[{ id, askedAt, organization }]`.
 * An answer that could not be read is no request: nothing is asked of the person on a guess.
 */
export function readRequests(answer) {
  const items = answer?.success && Array.isArray(answer.result?.items) ? answer.result.items : [];

  return items
    .filter((item) => item && typeof item.id === 'string' && item.id)
    .map((item) => ({
      id: item.id,
      askedAt: Number(item.asked_at) || 0,
      organization: {
        id: item.organization?.id || '',
        name: item.organization?.display_name || '',
        logoUrl: item.organization?.logo_url || '',
      },
    }));
}

export function readStatus(answer) {
  const result = answer?.result;

  if (!answer?.success || !result || typeof result !== 'object') {
    return { ok: false };
  }

  const verificationCase = result.case || null;
  const person = verificationCase?.person || {};

  return {
    ok: true,
    hasCase: Boolean(verificationCase),
    level: levelOf(result.level),
    isVerified: result.is_verified === true,
    assuranceLevel: Object.values(ASSURANCE_LEVELS).includes(result.assurance_level) ? result.assurance_level : '',
    hasSecondFactor: result.has_second_factor === true,
    caseStatus: nameOf(verificationCase?.case_status),
    person: {
      countryCode: String(verificationCase?.country_code || '').toLowerCase(),
      firstName: person.first_name || '',
      lastName: person.last_name || '',
      birthDate: person.birth_date || '',
      documentType: person.document_type || '',
      documentNumber: person.document_number || '',
    },
    document: documentOf(verificationCase?.document),
    missing: (Array.isArray(result.missing) ? result.missing : [])
      .filter((check) => check?.ok !== true)
      .map((check) => check?.code)
      .filter(Boolean),
    decidedAt: momentOf(verificationCase?.decided_at),
  };
}

/** What the person enrolled, and whether face and voice are offered here at all. */
export function readBiometrics(answer) {
  const result = answer?.result;

  if (!answer?.success || !result || typeof result !== 'object') {
    return { ok: false, isOffered: false, face: null, voice: null };
  }

  const templateOf = (modality) => {
    const template = (Array.isArray(result.items) ? result.items : []).find((item) => nameOf(item?.modality) === modality);

    if (!template) {
      return null;
    }

    return {
      enrolledAt: momentOf(template.enrolled_at) || momentOf(template.created),
      matchesDocument: typeof template.matches_document === 'boolean' ? template.matches_document : null,
    };
  };

  return {
    ok: true,
    isOffered: result.is_offered === true,
    face: templateOf(MODALITIES.face),
    voice: templateOf(MODALITIES.voice),
  };
}

const partsOfMissing = (missing = []) => new Set(missing.map((code) => CHECK_PARTS[code]).filter(Boolean));

/**
 * Where each part of a verification stands. A part the environment cannot do (no engine to read
 * documents or to compare faces) is `unavailable`, never `todo`: nothing the person does would finish it.
 */
export function partsOf({ status, biometrics = null } = {}) {
  const allDone = { data: PART_STATES.done, document: PART_STATES.done, face: PART_STATES.done };

  if (status?.level === VERIFICATION_LEVELS.verified) {
    return allDone;
  }

  const failing = partsOfMissing(status?.missing);
  const pending = biometrics && !biometrics.isOffered ? PART_STATES.unavailable : PART_STATES.todo;
  const isDataDone = Boolean(status?.hasCase) && !failing.has(DATA);
  const isDocumentDone = Boolean(status?.document) && !failing.has(DOCUMENT);
  const isFaceDone = biometrics?.ok
    ? Boolean(biometrics.face) && biometrics.face.matchesDocument !== false
    : Boolean(status?.hasCase) && !failing.has(FACE);

  return {
    data: isDataDone ? PART_STATES.done : PART_STATES.todo,
    document: isDocumentDone ? PART_STATES.done : pending,
    face: isFaceDone ? PART_STATES.done : pending,
  };
}

/** The first part still to do, in the order a person does them, or null. */
export const firstPendingPartOf = (parts = {}) => [DATA, DOCUMENT, FACE].find((part) => parts[part] === PART_STATES.todo) || null;

/** How a finished or interrupted verification is told: verified, identified (nothing else can be done here) or pending. */
export function resultKindOf({ status, parts }) {
  if (status?.level === VERIFICATION_LEVELS.verified) {
    return RESULT_KINDS.verified;
  }

  return firstPendingPartOf(parts) ? RESULT_KINDS.pending : RESULT_KINDS.identified;
}

/** A verification that was started and is not finished. */
export const isHalfway = ({ status, parts }) =>
  status?.level !== VERIFICATION_LEVELS.verified && Object.values(parts || {}).includes(PART_STATES.done);

/** The parts still to do, in the order a person does them. */
export const pendingPartsOf = (parts = {}) => [DATA, DOCUMENT, FACE].filter((part) => parts[part] === PART_STATES.todo);

/**
 * The screen the assistant opens on. Somebody who never started sees what it takes first; somebody
 * who left one step undone is told so before being taken to it.
 */
export function entryViewOf({ status, parts }) {
  if (status?.level === VERIFICATION_LEVELS.verified) {
    return ASSISTANT_VIEWS.result;
  }

  if (!status?.hasCase) {
    return ASSISTANT_VIEWS.intro;
  }

  const pending = pendingPartsOf(parts);
  const isOneStepLeft = pending.length === 1 && pending[0] !== DATA;

  return isOneStepLeft ? ASSISTANT_VIEWS.result : nextViewOf({ status, parts });
}

/**
 * The screen that follows what is already done. A level only rises when the case is sent, so a
 * case with everything done is sent again; one that already reached all it can here is not.
 */
export function nextViewOf({ status, parts }) {
  const pending = firstPendingPartOf(parts);

  if (pending) {
    return ASSISTANT_VIEWS[pending];
  }

  const isAllDone = Object.values(parts || {}).every((state) => state === PART_STATES.done);
  const isVerified = status?.level === VERIFICATION_LEVELS.verified;
  const isIdentifiedHere = !isAllDone && status?.level === VERIFICATION_LEVELS.basic;

  return isVerified || isIdentifiedHere ? ASSISTANT_VIEWS.result : ASSISTANT_VIEWS.send;
}

/** The parts of a verification with those the environment turned out not to offer marked so. */
export function withUnavailable(parts = {}, unavailable = []) {
  return Object.fromEntries(
    Object.entries(parts).map(([part, state]) => [
      part,
      state === PART_STATES.todo && unavailable.includes(part) ? PART_STATES.unavailable : state,
    ]),
  );
}

/** The level a record of a host says a person has. The level wins over the old boolean. */
export function levelOfEntity(entity) {
  const named = nameOf(entity?.profile?.verification_level) || nameOf(entity?.verification_level);

  if (Object.values(VERIFICATION_LEVELS).includes(named)) {
    return named;
  }

  const isVerified = entity?.profile?.is_verified === true || entity?.is_verified === true;

  return isVerified ? VERIFICATION_LEVELS.verified : VERIFICATION_LEVELS.unverified;
}

/** Whether a record of a host is the person of the session. Without a record there is nobody else to mean. */
export function isSamePerson(entity, user) {
  if (!entity) {
    return true;
  }

  const idsOf = (value) => [value?.identity, value?.id, value?.user_id].filter((id) => typeof id === 'string' && id);
  const mine = [...idsOf(user), ...idsOf(user?.payload)];

  return idsOf(entity).some((id) => mine.includes(id));
}

/* Dates */

const DATE_ORDER_BY_LANGUAGE = Object.freeze({ es: DATE_ORDERS.dayFirst, zh: DATE_ORDERS.yearFirst });

/** The order a person of the locale types a date in: day first in Spanish, year first in Chinese, month first in English. */
export const dateOrderOf = (locale) => DATE_ORDER_BY_LANGUAGE[languageOf(locale)] || DATE_ORDERS.monthFirst;

const pad = (value, length = 2) => String(value).padStart(length, '0');
const isRealDate = (iso) => {
  const time = Date.parse(`${iso}T00:00:00Z`);

  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === iso;
};

/* The three parts of a typed date, by the order the person types them in. */
const DATE_PARTS_OF = Object.freeze({
  [DATE_ORDERS.dayFirst]: ([day, month, year]) => ({ day, month, year }),
  [DATE_ORDERS.monthFirst]: ([month, day, year]) => ({ day, month, year }),
  [DATE_ORDERS.yearFirst]: ([year, month, day]) => ({ day, month, year }),
});

const DATE_TEXT_OF = Object.freeze({
  [DATE_ORDERS.dayFirst]: ({ day, month, year }) => `${day}/${month}/${year}`,
  [DATE_ORDERS.monthFirst]: ({ day, month, year }) => `${month}/${day}/${year}`,
  [DATE_ORDERS.yearFirst]: ({ day, month, year }) => `${year}/${month}/${day}`,
});

/** A date typed with slashes, dashes or dots as `YYYY-MM-DD`, or '' when it is not a day that exists. */
export function toIsoDate(text, order = DATE_ORDERS.dayFirst) {
  const parts = String(text ?? '')
    .trim()
    .split(/[/.\-\s]+/)
    .filter(Boolean);

  if (parts.length !== 3 || !parts.every((part) => /^\d+$/.test(part))) {
    return '';
  }

  const { day, month, year } = (DATE_PARTS_OF[order] || DATE_PARTS_OF[DATE_ORDERS.dayFirst])(parts);

  if (year.length !== 4) {
    return '';
  }

  const iso = `${year}-${pad(month)}-${pad(day)}`;

  return isRealDate(iso) ? iso : '';
}

/** A stored date as a person types it. */
export function fromIsoDate(iso, order = DATE_ORDERS.dayFirst) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));

  if (!match) {
    return '';
  }

  const [, year, month, day] = match;

  return (DATE_TEXT_OF[order] || DATE_TEXT_OF[DATE_ORDERS.dayFirst])({ day, month, year });
}

/** Whole years between a birth date (`YYYY-MM-DD`) and `now`, in UTC as the service counts them. */
export function ageOn(iso, now = Date.now()) {
  const born = new Date(`${iso}T00:00:00Z`);
  const today = new Date(now);
  const hadBirthday =
    today.getUTCMonth() > born.getUTCMonth() ||
    (today.getUTCMonth() === born.getUTCMonth() && today.getUTCDate() >= born.getUTCDate());

  return today.getUTCFullYear() - born.getUTCFullYear() - (hadBirthday ? 0 : 1);
}

/** A day as a person reads it ("14 de marzo de 1994"), or '' when there is none. */
export function longDayOf(value, locale = 'en') {
  const isIso = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
  const milliseconds = isIso ? Date.parse(`${value}T00:00:00Z`) : momentOf(value);

  if (!milliseconds) {
    return '';
  }

  return new Intl.DateTimeFormat(intlLocaleOf(locale), { dateStyle: 'long', ...(isIso ? { timeZone: 'UTC' } : {}) }).format(
    new Date(milliseconds),
  );
}

/* The form of the data */

const countryNameOf = (code, locale) => {
  try {
    return new Intl.DisplayNames([intlLocaleOf(locale)], { type: 'region' }).of(String(code).toUpperCase()) || '';
  } catch (failure) {
    return '';
  }
};

/** The countries a person can be verified in, with the documents each accepts, as options of a form. */
export function readCountryPacks(answer, locale = 'en') {
  const items = answer?.result?.items;

  if (!answer?.success || !Array.isArray(items)) {
    return { ok: false, countries: [] };
  }

  const language = languageOf(locale);
  const countries = items
    .filter((pack) => pack?.country_code && Array.isArray(pack.documents))
    .map((pack) => ({
      value: String(pack.country_code).toLowerCase(),
      label: countryNameOf(pack.country_code, locale) || String(pack.country_code).toUpperCase(),
      minimumAge: Number(pack.minimum_age) || 0,
      documents: pack.documents
        .filter((document) => document?.type)
        .map((document) => ({
          value: document.type,
          label: document.label?.[language] || document.label?.en || document.type,
          format: typeof document.format === 'string' ? document.format : '',
          example: typeof document.placeholder === 'string' ? document.placeholder : '',
          expires: document.expires !== false,
        })),
    }));

  return { ok: true, countries };
}

/** What a number format asks, for a sentence: `{ kind: 'digits' | 'mixed' | 'other', min, max }`. */
export function describeFormat(format = '') {
  const match = /^\^(\\d|\[A-Z0-9\])\{(\d+)(?:,(\d+))?\}\$$/.exec(format);

  if (!match) {
    return { kind: 'other', min: 0, max: 0 };
  }

  const min = Number(match[2]);

  return { kind: match[1] === '\\d' ? 'digits' : 'mixed', min, max: match[3] ? Number(match[3]) : min };
}

const matchesFormat = (format, number) => {
  try {
    return !format || new RegExp(format).test(number);
  } catch (failure) {
    return true;
  }
};

/**
 * What the form holds, checked before it is sent with the rules of the country. Answers
 * `{ errors, payload }`: `errors` by field (one of `DATA_ERRORS`), `payload` as the service takes it.
 */
export function validateData({ values = {}, countries = [], order = DATE_ORDERS.dayFirst, now = Date.now() } = {}) {
  const errors = {};
  const country = countries.find((entry) => entry.value === values.countryCode) || null;
  const document = country?.documents.find((entry) => entry.value === values.documentType) || null;
  const number = compactNumber(values.documentNumber);
  const birthDate = toIsoDate(values.birthDate, order);
  const age = birthDate ? ageOn(birthDate, now) : null;

  if (!country) {
    errors.countryCode = DATA_ERRORS.required;
  }

  if (!document) {
    errors.documentType = DATA_ERRORS.required;
  }

  if (!number) {
    errors.documentNumber = DATA_ERRORS.required;
  }

  if (number && document && !matchesFormat(document.format, number)) {
    errors.documentNumber = DATA_ERRORS.numberInvalid;
  }

  if (!textOf(values.birthDate)) {
    errors.birthDate = DATA_ERRORS.required;
  }

  if (textOf(values.birthDate) && (!birthDate || age < 0 || age > MAX_AGE_YEARS)) {
    errors.birthDate = DATA_ERRORS.dateInvalid;
  }

  if (!errors.birthDate && country && age < country.minimumAge) {
    errors.birthDate = DATA_ERRORS.underAge;
  }

  if (!textOf(values.firstName)) {
    errors.firstName = DATA_ERRORS.required;
  }

  if (!textOf(values.lastName)) {
    errors.lastName = DATA_ERRORS.required;
  }

  return {
    errors,
    payload: {
      country_code: values.countryCode || '',
      first_name: textOf(values.firstName),
      last_name: textOf(values.lastName),
      birth_date: birthDate,
      document_type: values.documentType || '',
      document_number: number,
    },
  };
}

const FIELD_ERRORS_OF_CHECK = Object.freeze({
  country_supported: { countryCode: DATA_ERRORS.countryUnsupported },
  names_present: { firstName: DATA_ERRORS.required, lastName: DATA_ERRORS.required },
  birth_date_valid: { birthDate: DATA_ERRORS.dateInvalid },
  of_age: { birthDate: DATA_ERRORS.underAge },
  document_type_supported: { documentType: DATA_ERRORS.typeUnsupported },
  document_number_valid: { documentNumber: DATA_ERRORS.numberInvalid },
});

/**
 * What the service found wrong in the declared data: `{ errors, isTaken }`. A document a verified
 * person already holds is not an error of a field: it is said above the form.
 */
export function dataProblemsOf({ missing = [], values = {} } = {}) {
  const errors = missing.reduce((all, code) => ({ ...(FIELD_ERRORS_OF_CHECK[code] || {}), ...all }), {});

  // The service tells one failure for both names: only the empty one is marked.
  if (missing.includes('names_present')) {
    ['firstName', 'lastName'].filter((field) => textOf(values[field])).forEach((field) => delete errors[field]);
  }

  return { errors, isTaken: missing.includes(DOCUMENT_UNIQUE) };
}

/** The values of the form from a stored case. */
export function valuesOfStatus(status, order = DATE_ORDERS.dayFirst) {
  const person = status?.person || {};

  return {
    countryCode: person.countryCode || '',
    documentType: person.documentType || '',
    documentNumber: person.documentNumber || '',
    birthDate: fromIsoDate(person.birthDate, order),
    firstName: person.firstName || '',
    lastName: person.lastName || '',
  };
}

/* The document */

/** The sides of a document that are photographed. A passport has one page of data. */
export const documentSidesOf = (type) =>
  ONE_SIDED.includes(type) ? [DOCUMENT_SIDES.front] : [DOCUMENT_SIDES.front, DOCUMENT_SIDES.back];

const DOCUMENT_FAILURES = [
  ['document_read', DOCUMENT_OUTCOMES.unread],
  ['document_of_declared_kind', DOCUMENT_OUTCOMES.wrongKind],
  ['document_not_altered', DOCUMENT_OUTCOMES.altered],
  ['document_current', DOCUMENT_OUTCOMES.expired],
  ['document_number_matches', DOCUMENT_OUTCOMES.mismatch],
  ['document_names_match', DOCUMENT_OUTCOMES.mismatch],
  ['document_birth_date_matches', DOCUMENT_OUTCOMES.mismatch],
];

/** What happened to a document that was sent to be read: `{ outcome, status? }`. */
export function readDocumentAnswer(answer) {
  if (answer?.success) {
    const status = readStatus(answer);

    if (!status.ok) {
      return { outcome: DOCUMENT_OUTCOMES.failed };
    }

    const failure = DOCUMENT_FAILURES.find(([code]) => status.missing.includes(code));

    return { outcome: failure ? failure[1] : DOCUMENT_OUTCOMES.read, status };
  }

  const outcomes = {
    400: DOCUMENT_OUTCOMES.tooLarge,
    409: DOCUMENT_OUTCOMES.unavailable,
    413: DOCUMENT_OUTCOMES.tooLarge,
    422: DOCUMENT_OUTCOMES.unread,
    429: DOCUMENT_OUTCOMES.limited,
    503: DOCUMENT_OUTCOMES.engineDown,
  };

  return { outcome: outcomes[statusOf(answer)] || DOCUMENT_OUTCOMES.failed };
}

/** What agrees and what does not between the document and what was typed, in the order the screen lists it. */
export function mismatchLinesOf(status) {
  const matches = status?.document?.matches || {};

  return [
    {
      field: 'number',
      isMatch: matches.number === true,
      typedEnding: numberEndingOf(status?.person?.documentNumber),
      readEnding: status?.document?.numberEnding || '',
    },
    { field: 'names', isMatch: matches.names === true },
    { field: 'birthDate', isMatch: matches.birthDate === true },
  ];
}

/* Samples: pictures, frames and recordings */

/** A data address without its heading: only the base64 travels. */
export const stripDataUrl = (value) => String(value || '').replace(/^data:[^,]*,/, '');

/** The bytes a base64 text decodes to. */
export function base64BytesOf(base64) {
  const text = stripDataUrl(base64);
  const padding = text.endsWith('==') ? 2 : text.endsWith('=') ? 1 : 0;

  return Math.max(0, Math.floor((text.length * 3) / 4) - padding);
}

/** Whether the service would take this sample: base64, not empty and no heavier than its kind allows. */
export function fitsSample(base64, maxBytes) {
  const text = stripDataUrl(base64);

  return text.length > 0 && text.length <= Math.ceil((maxBytes * 4) / 3) && BASE64.test(text);
}

/** The size a picture is drawn at so its longest side is `maxSide` at most. It is never enlarged. */
export function scaleToFit({ width, height, maxSide }) {
  const longest = Math.max(width, height);

  if (!longest || longest <= maxSide) {
    return { width: Math.round(width) || 0, height: Math.round(height) || 0 };
  }

  const ratio = maxSide / longest;

  return { width: Math.round(width * ratio), height: Math.round(height * ratio) };
}

/** How bright a frame is, from 0 to 255, out of its RGBA pixels. */
export function luminanceOf(pixels) {
  const count = Math.floor((pixels?.length || 0) / 4);

  if (!count) {
    return 0;
  }

  let total = 0;

  for (let index = 0; index < count * 4; index += 4) {
    total += 0.2126 * pixels[index] + 0.7152 * pixels[index + 1] + 0.0722 * pixels[index + 2];
  }

  return total / count;
}

export const isTooDark = (luminance) => Number(luminance) < DARK_LUMINANCE;

/* Challenges: the face and the voice */

/** A challenge the service wrote: `{ ok, id, steps, expiresAt }`. */
export function readChallenge(answer) {
  const result = answer?.result;
  const steps = Array.isArray(result?.steps) ? result.steps.map(nameOf).filter(Boolean) : [];

  if (!answer?.success || !result?.id || !steps.length) {
    return { ok: false };
  }

  return { ok: true, id: result.id, modality: nameOf(result.modality), steps, expiresAt: momentOf(result.expires_at) };
}

/** What happened when a challenge was asked for. `answer.isCancelled` comes from the dialog "Confirm it is you". */
export function readStartAnswer(answer) {
  const challenge = readChallenge(answer);

  if (challenge.ok) {
    return { outcome: START_OUTCOMES.started, challenge };
  }

  if (answer?.isCancelled) {
    return { outcome: START_OUTCOMES.cancelled };
  }

  const status = statusOf(answer);
  const outcomes = {
    409: START_OUTCOMES.notOffered,
    429: START_OUTCOMES.limited,
    503: START_OUTCOMES.unavailable,
  };

  if (STATUS_GONE.includes(status)) {
    return { outcome: START_OUTCOMES.gone };
  }

  return { outcome: outcomes[status] || START_OUTCOMES.error };
}

/**
 * What the service decided of the samples of a challenge. `failed` leaves tries on the same
 * challenge; `spent` does not; `unavailable` gave the try back because the engine did not answer.
 */
export function readSampleAnswer(answer) {
  const result = answer?.result;

  if (answer?.success && result?.passed === true) {
    return { outcome: SAMPLE_OUTCOMES.passed, reason: '', attemptsLeft: Number(result.attempts_left) || 0 };
  }

  if (answer?.success && result) {
    const attemptsLeft = Number(result.attempts_left) || 0;

    return {
      outcome: attemptsLeft > 0 ? SAMPLE_OUTCOMES.failed : SAMPLE_OUTCOMES.spent,
      reason: nameOf(result.reason),
      attemptsLeft,
    };
  }

  const status = statusOf(answer);
  const outcomes = { 409: SAMPLE_OUTCOMES.gone, 429: SAMPLE_OUTCOMES.limited, 503: SAMPLE_OUTCOMES.unavailable };

  if (STATUS_GONE.includes(status)) {
    return { outcome: SAMPLE_OUTCOMES.gone, reason: '', attemptsLeft: 0 };
  }

  return { outcome: outcomes[status] || SAMPLE_OUTCOMES.error, reason: '', attemptsLeft: 0 };
}

/** Seconds left until a moment, never below zero. */
export const secondsUntil = (moment, now = Date.now()) => (moment ? Math.max(0, Math.ceil((moment - now) / 1000)) : 0);

/** Seconds as a clock: 92 is "1:32". */
export function clockOf(seconds) {
  const whole = Math.max(0, Math.floor(Number(seconds) || 0));

  return `${Math.floor(whole / 60)}:${pad(whole % 60)}`;
}

/** Minutes left until a moment, rounded up, at least one while there is time. */
export const minutesUntil = (moment, now = Date.now()) => Math.ceil(secondsUntil(moment, now) / 60);

const sideOfAngle = (angle) =>
  Object.keys(SIDE_ANGLES).reduce((nearest, side) => {
    const distanceTo = (name) => Math.abs(((angle - SIDE_ANGLES[name] + 180 + 360) % 360) - 180);

    return distanceTo(side) < distanceTo(nearest) ? side : nearest;
  }, 'up');

/**
 * The marks of the ring around a face. A side is filled once the head reached it; the side being
 * asked fills as `progress` goes from 0 to 1. Looking straight has no side: its progress runs
 * around the whole ring, in the colour of a side that is asked and never in the one of a side done.
 */
export function ringMarksOf({ done = [], now = '', progress = 0, isComplete = false } = {}) {
  const share = Math.min(1, Math.max(0, Number(progress) || 0));
  const marks = Array.from({ length: RING_MARKS }, (unused, index) => {
    const angle = -90 + (index * 360) / RING_MARKS;

    return { index, angle, side: sideOfAngle(angle) };
  });
  const asked = marks.filter((mark) => mark.side === now);
  const reached = new Set(asked.slice(0, Math.round(share * asked.length)).map((mark) => mark.index));
  const around = now === FACE_POSITIONS.center ? Math.round(share * RING_MARKS) : 0;

  return marks.map((mark) => {
    const isFilled = isComplete || done.includes(mark.side) || reached.has(mark.index);

    return { ...mark, isFilled, isAsked: !isFilled && (mark.side === now || mark.index < around) };
  });
}

/** The heights of the bars of a voice wave, from 0 to 1, out of the levels heard so far. */
export function waveBarsOf(levels = [], bars = 44) {
  const heard = levels.slice(-bars);

  return Array.from({ length: bars }, (unused, index) => {
    const level = heard[index];

    return typeof level === 'number' ? Math.min(1, Math.max(0, level)) : null;
  });
}

/* The link for a second device */

/** The secret of a link as it arrives in the fragment of an address, or '' when the fragment is not one. */
export function tokenOfFragment(fragment) {
  const token = String(fragment || '').replace(/^#/, '');

  return LINK_SECRET.test(token) ? token : '';
}

const isWebAddress = (value) => {
  try {
    return ['https:', 'http:'].includes(new URL(value).protocol);
  } catch (failure) {
    return false;
  }
};

/**
 * The address a person opens on their phone. The one the service answers wins; otherwise the page
 * of the host with the secret in the fragment, which a browser never sends to a server. The secret
 * is never put in the query string. '' when there is no page to send the person to.
 */
export function handoffLinkOf({ url = '', continueUrl = '', token = '', origin = '' } = {}) {
  if (isWebAddress(url)) {
    return url;
  }

  if (!LINK_SECRET.test(token) || typeof continueUrl !== 'string' || !continueUrl.trim()) {
    return '';
  }

  const page = continueUrl.trim().split('#')[0];
  const isPath = page.startsWith('/') && !page.startsWith('//');
  const address = isPath && origin ? `${String(origin).replace(/\/$/, '')}${page}` : page;

  return isWebAddress(address) ? `${address}#${token}` : '';
}

/** A link as it is shown: without its scheme, which nobody types. */
export const displayLinkOf = (link) => String(link || '').replace(/^https?:\/\//, '');

/** A link for a second device as the first one follows it. */
export function readHandoff(answer) {
  const result = answer?.result;

  if (!answer?.success || !result?.id) {
    return { ok: false, isGone: STATUS_GONE.includes(statusOf(answer)), status: statusOf(answer) };
  }

  const state = nameOf(result.status);

  return {
    ok: true,
    id: result.id,
    step: nameOf(result.step),
    state: Object.values(HANDOFF_STATES).includes(state) ? state : HANDOFF_STATES.waiting,
    openedDevice: result.opened_device || '',
    expiresAt: momentOf(result.expires_at),
    token: typeof result.token === 'string' ? result.token : '',
    url: typeof result.url === 'string' ? result.url : '',
  };
}

export const isHandoffOver = (state) => [HANDOFF_STATES.cancelled, HANDOFF_STATES.expired].includes(state);

/**
 * What the second device learns when it opens a link: the pass and how far the person got. Only a
 * link that is not there (404) or no longer works (410) is gone; any other failure, a 429 among
 * them, can be tried again.
 */
export function readOpenedHandoff(answer) {
  const result = answer?.result;

  if (!answer?.success || typeof result?.pass !== 'string' || !result.pass) {
    return { ok: false, isGone: STATUS_GONE.includes(statusOf(answer)) };
  }

  const progress = result.progress || {};
  const stateOf = (isDone) => (isDone === true ? PART_STATES.done : PART_STATES.todo);

  return {
    ok: true,
    pass: result.pass,
    step: nameOf(result.handoff?.step),
    expiresAt: momentOf(result.handoff?.expires_at),
    personName: result.person?.display_name || '',
    parts: { data: stateOf(progress.data), document: stateOf(progress.document), face: stateOf(progress.face) },
  };
}

/* The signature */

/** A point of a stroke inside the box: `x` and `y` from 0 to 1, `t` in whole milliseconds since the first touch. */
export function strokePointOf({ x, y, time, box, startedAt }) {
  const unit = (value, size) => Math.min(1, Math.max(0, size > 0 ? value / size : 0));
  const rounded = (value) => Math.round(value * 10000) / 10000;

  return [rounded(unit(x, box.width)), rounded(unit(y, box.height)), Math.max(0, Math.round(time - startedAt))];
}

/** Why a drawing is not a signature yet, or '' when the service would take it. */
export function signatureProblemOf(strokes = []) {
  const points = strokes.flat();

  if (!points.length) {
    return SIGNATURE_PROBLEMS.empty;
  }

  const duration = points[points.length - 1][2] - points[0][2];
  const extentOf = (axis) => Math.max(...points.map((point) => point[axis])) - Math.min(...points.map((point) => point[axis]));
  const isShort =
    points.length < SIGNATURE_LIMITS.minPoints ||
    duration < SIGNATURE_LIMITS.minDurationMs ||
    Math.max(extentOf(0), extentOf(1)) < SIGNATURE_LIMITS.minExtent;

  if (isShort) {
    return SIGNATURE_PROBLEMS.short;
  }

  const isLong =
    strokes.length > SIGNATURE_LIMITS.strokes ||
    points.length > SIGNATURE_LIMITS.points ||
    duration > SIGNATURE_LIMITS.maxDurationMs;

  return isLong ? SIGNATURE_PROBLEMS.long : '';
}

/** The strokes of a drawing as the path of an SVG the size of its box. */
export const strokesPathOf = (strokes = [], { width = 1, height = 1 } = {}) =>
  strokes
    .filter((stroke) => stroke.length)
    .map((stroke) =>
      stroke.map(([x, y], index) => `${index ? 'L' : 'M'}${(x * width).toFixed(1)} ${(y * height).toFixed(1)}`).join(''),
    )
    .join('');

/** An event as a host receives it, in the shape the older components of the SDK use. */
export const eventOf = (action, payload = null) => ({ action, namespace: VERIFICATION_NAMESPACE, payload, error: null });

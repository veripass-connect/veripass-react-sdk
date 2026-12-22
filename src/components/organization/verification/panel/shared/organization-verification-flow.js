/**
 * What the verification of an organization is made of, without a screen: the readers of what the
 * service answers, where the company stands, how each of its steps is told and how the list of
 * its people is counted.
 */
import { languageOf, intlLocaleOf } from '../../../../../i18n/locale.js';
import { fill } from '../../../../auth/access/shared/access.copy.js';
import { findIsicEntry } from '../../kyb-wizard/isic-catalog.js';
import { draftFromCase, missingByStep } from '../../kyb-wizard/kyb-wizard.helpers.js';

export const LEVELS = Object.freeze({ verified: 'verified', basic: 'basic', unverified: 'unverified' });
export const LEVEL_ORDER = Object.freeze([LEVELS.verified, LEVELS.basic, LEVELS.unverified]);
export const LOAD_STATES = Object.freeze({ loading: 'loading', ready: 'ready', failed: 'failed', forbidden: 'forbidden' });

/** Where the company stands: what its card says and what can be done from it. */
export const COMPANY_STATES = Object.freeze({
  verified: 'verified',
  registered: 'registered',
  started: 'started',
  empty: 'empty',
  more: 'more',
  informal: 'informal',
  country: 'country',
});

export const STEP_KEYS = Object.freeze(['company', 'location', 'activity', 'representative', 'owners', 'documents']);
export const STEP_STATES = Object.freeze({ done: 'done', todo: 'todo', later: 'later', bad: 'bad', none: 'none' });
export const COMPANY_ACTIONS = Object.freeze({
  detail: 'detail',
  continue: 'continue',
  start: 'start',
  fix: 'fix',
  change: 'change',
});
export const PEOPLE_PAGE = 25;
export const SEARCH_DELAY = 300;
export const NO_FILTERS = Object.freeze({ level: '', text: '' });
/** What can be done about asking a person to verify. */
export const ASK_STATES = Object.freeze({
  ask: 'ask',
  remind: 'remind',
  recent: 'recent',
  verified: 'verified',
  readOnly: 'readOnly',
});
export const ASK_OUTCOMES = Object.freeze({ done: 'done', refused: 'refused', failed: 'failed' });
export const ASK_AUDIENCES = Object.freeze({ person: 'person', missing: 'missing' });
export const VERIFICATION_PANEL_EVENTS = Object.freeze({ asked: 'veripass-organization-verification::asked' });
export const DEFAULT_REMINDER_DAYS = 7;

const VERIFIED_STEPS = Object.freeze(['owners', 'documents']);
const INFORMAL_LEGAL_FORM = 'informal';
const CASE_DRAFT = 'draft';
const STEP_DONE = 'done';
const STEP_PENDING = 'pending';
const STEP_SKIPPED = 'skipped';
const STATUS_FORBIDDEN = 403;
const DAY_MS = 24 * 60 * 60 * 1000;
const DOCUMENT_PREFIX = 'document_';
const TAX_ID_FIELD = 'tax_id';
const TAX_ID_UNIQUE = 'tax_id_unique';
const TAX_ID_MISSING = 'tax_id_missing';
const COUNTRY_SUPPORTED = 'country_supported';
const FORMAL_BUSINESS = 'formal_business';
/** The countries whose tax number carries a check digit. */
const CHECK_DIGIT_COUNTRIES = Object.freeze(['CO']);
const ACTIONS_BY_STATE = Object.freeze({
  [COMPANY_STATES.verified]: [COMPANY_ACTIONS.detail],
  [COMPANY_STATES.registered]: [COMPANY_ACTIONS.continue],
  [COMPANY_STATES.started]: [COMPANY_ACTIONS.continue],
  [COMPANY_STATES.empty]: [COMPANY_ACTIONS.start],
  [COMPANY_STATES.more]: [COMPANY_ACTIONS.fix, COMPANY_ACTIONS.detail],
  [COMPANY_STATES.informal]: [COMPANY_ACTIONS.change],
  [COMPANY_STATES.country]: [COMPANY_ACTIONS.change],
});

const textOf = (value) => (typeof value === 'string' ? value.trim() : '');
const nameOf = (value) => (typeof value === 'string' ? value : textOf(value?.name));
const lowerFirst = (text) => (/^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]/.test(text) ? `${text[0].toLowerCase()}${text.slice(1)}` : text);

/** A label of a country pack is a string or `{ en, es, zh }`. */
export function localize(value, locale = 'en') {
  if (!value) {
    return '';
  }

  if (typeof value === 'string') {
    return value;
  }

  return value[languageOf(locale)] || value.en || Object.values(value)[0] || '';
}

export function countryNameOf(code, locale = 'en') {
  const country = textOf(code).toUpperCase();

  if (!/^[A-Z]{2}$/.test(country)) {
    return country;
  }

  try {
    return new Intl.DisplayNames([intlLocaleOf(locale)], { type: 'region' }).of(country) || country;
  } catch (error) {
    return country;
  }
}

export function listOf(items, locale = 'en') {
  return new Intl.ListFormat(intlLocaleOf(locale), { style: 'long', type: 'conjunction' }).format(items);
}

export const countOf = (value, locale = 'en') =>
  new Intl.NumberFormat(intlLocaleOf(locale), { maximumFractionDigits: 2 }).format(Number(value) || 0);

/** A day as it is said in a sentence: "December 12, 2026", "12 de diciembre de 2026". */
export function dayOf(moment, locale = 'en') {
  const milliseconds = Number(moment);

  if (!Number.isFinite(milliseconds) || milliseconds <= 0) {
    return '';
  }

  return new Intl.DateTimeFormat(intlLocaleOf(locale), { dateStyle: 'long' }).format(new Date(milliseconds));
}

export function hourOf(moment, locale = 'en') {
  const milliseconds = Number(moment);

  if (!Number.isFinite(milliseconds) || milliseconds <= 0) {
    return '';
  }

  return new Intl.DateTimeFormat(intlLocaleOf(locale), { hour: 'numeric', minute: '2-digit' }).format(new Date(milliseconds));
}

/* The answers of the service */

const isRefused = (answer) => !answer?.success && Number(answer?.status) === STATUS_FORBIDDEN;

/** The case of the company as the service answers it: ready, not allowed to see it, or failed. */
export function readCompany(answer) {
  if (answer?.success && answer.result && typeof answer.result === 'object') {
    return { state: LOAD_STATES.ready, verificationCase: answer.result };
  }

  return { state: isRefused(answer) ? LOAD_STATES.forbidden : LOAD_STATES.failed, verificationCase: null };
}

/** The country packs of an answer, or none: a panel without them still says the level. */
export function readPacks(answer) {
  if (!answer?.success) {
    return [];
  }

  if (Array.isArray(answer.result)) {
    return answer.result;
  }

  return Array.isArray(answer.result?.items) ? answer.result.items : [];
}

export const packOf = (packs, countryCode) =>
  (packs || []).find((pack) => pack.country_code === textOf(countryCode).toUpperCase()) || null;

/* The company */

const levelOf = (value) => (Object.values(LEVELS).includes(nameOf(value)) ? nameOf(value) : LEVELS.unverified);
const stepOf = (check) => (textOf(check?.code).startsWith(DOCUMENT_PREFIX) ? 'documents' : textOf(check?.step));
const isMissing = (check) =>
  /_present$/.test(textOf(check?.code)) || textOf(check?.code).startsWith(DOCUMENT_PREFIX) || check?.code === TAX_ID_MISSING;

/** The checks of the last decision. While the case is being changed again they no longer tell how it stands. */
function decidedChecksOf(verificationCase) {
  const isDecided = Number(verificationCase?.decided_at) > 0 && nameOf(verificationCase?.case_status) !== CASE_DRAFT;

  return isDecided && Array.isArray(verificationCase.checks) ? verificationCase.checks : [];
}

function stepStateOf({ step, verificationCase, checks, level, isInformal, hasPack, hasCountry, isFilled }) {
  const isOfVerified = VERIFIED_STEPS.includes(step);

  if (isOfVerified && isInformal) {
    return STEP_STATES.none;
  }

  if (isOfVerified && hasCountry && !hasPack) {
    return STEP_STATES.none;
  }

  const status = textOf(verificationCase?.steps?.[step]) || STEP_PENDING;
  const own = checks.filter((check) => stepOf(check) === step);
  const failed = own.filter((check) => !check.ok);

  // Nothing decided about this step yet: it is complete when the assistant would find nothing missing in it.
  if (!own.length) {
    if (isFilled) {
      return STEP_STATES.done;
    }

    return status === STEP_SKIPPED ? STEP_STATES.later : STEP_STATES.todo;
  }

  if (!failed.length) {
    return STEP_STATES.done;
  }

  if (isOfVerified && status !== STEP_DONE) {
    return level === LEVELS.basic ? STEP_STATES.later : STEP_STATES.todo;
  }

  return failed.every(isMissing) ? STEP_STATES.todo : STEP_STATES.bad;
}

function taxWordOf({ pack, texts }) {
  return textOf(pack?.tax_id?.type) || texts.problems.taxIdWord;
}

function documentLabelOf({ pack, kind, locale }) {
  const found = (pack?.documents || []).find((document) => document.kind === kind);

  return lowerFirst(localize(found?.label, locale)) || kind;
}

/** What did not pass, said for the step it belongs to. */
function problemOf({ check, pack, texts, locale }) {
  const code = textOf(check?.code);

  if (code.startsWith(DOCUMENT_PREFIX)) {
    return fill(texts.problems.document, {
      document: documentLabelOf({ pack, kind: code.slice(DOCUMENT_PREFIX.length), locale }),
    });
  }

  return fill(texts.problems[code] || texts.problems.other, { type: taxWordOf({ pack, texts }) });
}

function summaryOf({ step, state, verificationCase, pack, countryName, texts, locale }) {
  const words = texts.steps;
  const company = verificationCase?.company || {};
  const address = company.address || {};
  const representative = verificationCase?.representative || {};
  const owners = Array.isArray(verificationCase?.owners) ? verificationCase.owners : [];
  const documents = Array.isArray(verificationCase?.documents) ? verificationCase.documents.filter((item) => item?.file_id) : [];
  const threshold = pack?.ubo_threshold_percent;

  // A step nobody filled says what it asks for, even when the organization already holds some of it in its profile.
  if (state === STEP_STATES.todo) {
    return words[`${step}Hint`];
  }

  if (step === 'company' && textOf(company.legal_name)) {
    return textOf(company.tax_id)
      ? fill(words.companyNamed, { name: company.legal_name, type: taxWordOf({ pack, texts }), number: company.tax_id })
      : fill(words.companyNoTaxId, { name: company.legal_name });
  }

  if (step === 'location') {
    const place = [
      textOf(address.line1 || address.address_line_1 || address.street_address),
      textOf(address.city),
      countryName,
    ].filter(Boolean);

    return place.length > 1 ? place.join(', ') : words.locationHint;
  }

  if (step === 'activity') {
    const entry = findIsicEntry(company.isic_code);
    const form = (pack?.legal_forms || []).find((item) => item.code === company.legal_form);
    const said = [entry ? entry[languageOf(locale)] : '', localize(form?.label, locale)].filter(Boolean);

    return said.length ? said.join('. ') : words.activityHint;
  }

  if (step === 'representative') {
    const person = [textOf(representative.first_name), textOf(representative.last_name)].filter(Boolean).join(' ');

    return person ? [person, lowerFirst(textOf(representative.role))].filter(Boolean).join(', ') : words.representativeHint;
  }

  if (step === 'owners' && owners.length && state !== STEP_STATES.none) {
    const total = countOf(
      owners.reduce((sum, owner) => sum + (Number(owner.percentage) || 0), 0),
      locale,
    );

    return owners.length === 1 ? fill(words.ownersOne, { total }) : fill(words.ownersCount, { count: owners.length, total });
  }

  if (step === 'owners') {
    return state === STEP_STATES.later && threshold ? fill(words.ownersLater, { threshold }) : words.ownersHint;
  }

  if (step === 'documents' && documents.length && state !== STEP_STATES.none) {
    return documents.length === 1
      ? fill(words.documentsOne, { country: countryName })
      : fill(words.documentsCount, { count: documents.length, country: countryName });
  }

  if (step === 'documents' && state === STEP_STATES.later && pack?.documents?.length) {
    const labels = pack.documents.map((document, index) => {
      const label = localize(document.label, locale);

      return index ? lowerFirst(label) : label;
    });

    return listOf(labels, locale);
  }

  return words[`${step}Hint`];
}

/** The lines of the detail: what was checked, said the way a person reads it, in its three groups. */
function detailLinesOf({ checks, pack, countryCode, texts, locale }) {
  const words = texts.detail;
  const type = taxWordOf({ pack, texts });
  const threshold = pack?.ubo_threshold_percent ?? '';
  const by = (...codes) => checks.filter((check) => codes.includes(check.code));
  const taxId = checks.filter((check) => check.field === TAX_ID_FIELD && check.code !== TAX_ID_UNIQUE);
  const documents = checks.filter((check) => textOf(check.code).startsWith(DOCUMENT_PREFIX));
  const failing = (found) => found.filter((check) => !check.ok);
  const documentNames = (pack?.documents || []).map((document, index) => {
    const label = localize(document.label, locale);

    return index ? lowerFirst(label) : label;
  });
  const lines = [
    { key: 'legalName', group: 'company', text: words.legalName, found: by('legal_name_present') },
    {
      key: 'taxId',
      group: 'company',
      text: fill(CHECK_DIGIT_COUNTRIES.includes(countryCode) ? words.taxIdCheckDigit : words.taxIdFormat, { type }),
      found: taxId,
    },
    { key: 'taxIdUnique', group: 'company', text: fill(words.taxIdUnique, { type }), found: by(TAX_ID_UNIQUE) },
    { key: 'country', group: 'company', text: words.countrySupported, found: failing(by(COUNTRY_SUPPORTED)) },
    { key: 'contact', group: 'company', text: words.contact, found: by('address_present', 'contact_present') },
    {
      key: 'activity',
      group: 'activity',
      text: words.activity,
      found: by('activity_present', 'legal_form_present', 'incorporated_on_present'),
    },
    {
      key: 'representative',
      group: 'activity',
      text: words.representative,
      found: by('representative_present', 'representative_document_present'),
    },
    { key: 'declarations', group: 'activity', text: words.declarations, found: by('declarations_present') },
    { key: 'formal', group: 'owners', text: words.formal, found: failing(by(FORMAL_BUSINESS)) },
    { key: 'owners', group: 'owners', text: fill(words.owners, { threshold }), found: by('owners_present', 'owners_complete') },
    { key: 'ownersTotal', group: 'owners', text: words.ownersTotal, found: by('owners_total') },
    {
      key: 'documents',
      group: 'owners',
      text: documentNames.length ? listOf(documentNames, locale) : words.documents,
      found: documents,
    },
  ];

  return lines
    .filter((line) => line.found.length)
    .map(({ found, ...line }) => {
      const failed = failing(found);
      const steps = [...new Set(found.map(stepOf))];

      if (!failed.length) {
        return { ...line, steps, state: STEP_STATES.done, label: words.passed };
      }

      if (!failed.some(isMissing)) {
        return { ...line, steps, state: STEP_STATES.bad, label: words.failed };
      }

      const missingDocuments = failed.filter((check) => textOf(check.code).startsWith(DOCUMENT_PREFIX));
      const label =
        (missingDocuments.length === 1 &&
          fill(words.missingDocument, {
            document: documentLabelOf({ pack, kind: missingDocuments[0].code.slice(DOCUMENT_PREFIX.length), locale }),
          })) ||
        (missingDocuments.length > 1 && fill(words.missingMany, { count: missingDocuments.length })) ||
        words.missing;

      return { ...line, steps, state: STEP_STATES.todo, label };
    });
}

function stateOf({ level, steps, verificationCase, failedCount, isInformal, hasPack, hasCountry }) {
  if (level === LEVELS.verified) {
    return COMPANY_STATES.verified;
  }

  if (hasCountry && !hasPack) {
    return COMPANY_STATES.country;
  }

  if (isInformal && level === LEVELS.basic) {
    return COMPANY_STATES.informal;
  }

  if (failedCount > 0) {
    return COMPANY_STATES.more;
  }

  if (level === LEVELS.basic) {
    return COMPANY_STATES.registered;
  }

  const isTouched = steps.some((step) => step.state !== STEP_STATES.todo) || Number(verificationCase?.decided_at) > 0;

  return isTouched ? COMPANY_STATES.started : COMPANY_STATES.empty;
}

/**
 * Where the company stands, ready to be drawn: its state, its six steps with what each one says,
 * the lines of its detail and what can be done from its card.
 *
 * @param {Object} args
 * @param {Object} args.verificationCase What `GET /identity/verification/organization/current` answers.
 * @param {Array<Object>} args.packs The country packs.
 * @param {Object} args.texts `copy.organizationVerification`.
 * @param {string} [args.locale='en']
 */
export function companyOf({ verificationCase, packs = [], texts, locale = 'en' }) {
  const company = verificationCase?.company || {};
  const countryCode = textOf(verificationCase?.country_code || company.country_code).toUpperCase();
  const pack = packOf(packs, countryCode);
  const hasCountry = Boolean(countryCode);
  // Without the packs nothing says a country has no rules: the panel keeps to what the case says.
  const hasPack = Boolean(pack) || !packs.length;
  const countryName = countryNameOf(countryCode, locale);
  const level = levelOf(verificationCase?.level);
  const isInformal = company.legal_form === INFORMAL_LEGAL_FORM;
  const checks = decidedChecksOf(verificationCase);
  // A country without rules is where the company stands, not something wrong with one of its steps.
  const ofSteps = checks.filter((check) => check.code !== COUNTRY_SUPPORTED);
  // Without the packs the assistant cannot say what a step is missing: the step is as the case left it.
  const missing = pack ? missingByStep({ draft: draftFromCase({ verificationCase }), pack }) : null;
  const isFilledOf = (step) => (missing ? !missing[step].length : textOf(verificationCase?.steps?.[step]) === STEP_DONE);
  const steps = STEP_KEYS.map((step) => {
    const state = stepStateOf({
      step,
      verificationCase,
      checks: ofSteps,
      level,
      isInformal,
      hasPack,
      hasCountry,
      isFilled: isFilledOf(step),
    });
    const firstFailed = ofSteps.find((check) => stepOf(check) === step && !check.ok);
    const isTold = [STEP_STATES.bad, STEP_STATES.todo].includes(state) && firstFailed;
    const summary =
      (state === STEP_STATES.none && isInformal && texts.steps.informal) ||
      (state === STEP_STATES.none && fill(texts.steps.noRules, { country: countryName })) ||
      (isTold && problemOf({ check: firstFailed, pack, texts, locale })) ||
      summaryOf({ step, state, verificationCase, pack, countryName, texts, locale });

    return { key: step, title: texts.steps[step], state, summary };
  });
  const open = steps.filter((step) => [STEP_STATES.bad, STEP_STATES.todo].includes(step.state)).map((step) => step.key);
  const lines = detailLinesOf({ checks, pack, countryCode, texts, locale });
  const failedLines = lines.filter((line) => line.state !== STEP_STATES.done && line.steps.some((step) => open.includes(step)));
  const state = stateOf({ level, steps, verificationCase, failedCount: failedLines.length, isInformal, hasPack, hasCountry });

  return {
    state,
    level,
    canManage: verificationCase?.can_manage === true,
    name: textOf(company.display_name) || textOf(company.legal_name),
    countryCode,
    countryName,
    decidedAt: Number(verificationCase?.decided_at) || 0,
    engine: textOf(verificationCase?.engine_version),
    steps,
    lines,
    failedCount: failedLines.length,
    firstOpenStep: open[0] || '',
    actions: ACTIONS_BY_STATE[state],
    supportedCountries: packs.map((item) => countryNameOf(item.country_code, locale)).filter(Boolean),
  };
}

const levelTitleOf = ({ level, state, texts }) =>
  (level === LEVELS.verified && texts.company.verifiedTitle) ||
  (level === LEVELS.basic && texts.company.registeredTitle) ||
  (state === COMPANY_STATES.more ? texts.company.moreTitle : texts.company.unverifiedTitle);

/** The title, the sentence and the small print of the card of the company. */
export function companyTextOf({ company, texts, locale = 'en' }) {
  const words = texts.company;
  const day = dayOf(company.decidedAt, locale);
  const count = words.numbers[company.failedCount] || countOf(company.failedCount, locale);
  const readOnly = company.canManage ? '' : words.readOnlyNote;
  const told = {
    [COMPANY_STATES.verified]: {
      title: words.verifiedTitle,
      lead: day ? fill(words.verifiedLead, { day }) : words.verifiedLeadNoDay,
      note: '',
    },
    [COMPANY_STATES.registered]: { title: words.registeredTitle, lead: words.registeredLead, note: words.registeredNote },
    [COMPANY_STATES.started]: { title: words.unverifiedTitle, lead: words.startedLead, note: words.startedNote },
    [COMPANY_STATES.empty]: { title: words.unverifiedTitle, lead: words.emptyLead, note: words.emptyNote },
    [COMPANY_STATES.more]: {
      title: words.moreTitle,
      lead: fill(company.failedCount === 1 ? words.moreLeadOne : words.moreLead, { day, count }),
      note: company.level === LEVELS.basic ? words.moreNoteRegistered : words.moreNoteUnverified,
    },
    [COMPANY_STATES.informal]: { title: words.registeredTitle, lead: words.informalLead, note: words.informalNote },
    [COMPANY_STATES.country]: {
      title: words.unverifiedTitle,
      lead: fill(words.countryLead, { country: company.countryName }),
      note: company.supportedCountries.length
        ? fill(words.countryNote, { countries: listOf(company.supportedCountries, locale) })
        : '',
    },
  }[company.state];

  return { ...told, note: company.state === COMPANY_STATES.verified ? '' : readOnly || told.note };
}

/** The facts at the top of the detail. */
export function detailFactsOf({ company, texts, locale = 'en' }) {
  const words = texts.detail;
  const day = dayOf(company.decidedAt, locale);

  return [
    { key: 'level', label: words.level, value: levelTitleOf({ level: company.level, state: '', texts }) },
    {
      key: 'decided',
      label: words.decided,
      value: day ? fill(words.decidedAt, { day, hour: hourOf(company.decidedAt, locale) }) : '',
    },
    { key: 'country', label: words.country, value: company.countryName },
    { key: 'engine', label: words.engine, value: company.engine },
  ];
}

/** The lines of the detail in their groups, without the groups that have none. */
export function detailGroupsOf({ company, texts }) {
  const words = texts.detail;

  return [
    { key: 'company', title: words.groupCompany },
    { key: 'activity', title: words.groupActivity },
    { key: 'owners', title: words.groupOwners },
  ]
    .map((group) => ({ ...group, lines: company.lines.filter((line) => line.group === group.key) }))
    .filter((group) => group.lines.length);
}

/* The people */

const NO_COUNTS = Object.freeze({ total: 0, verified: 0, basic: 0, unverified: 0 });

/** That a person was asked to verify, and from when they can be reminded. */
function requestOf(request) {
  if (!request?.id) {
    return null;
  }

  return {
    id: textOf(request.id),
    askedAt: Number(request.asked_at) || 0,
    asks: Number(request.asks) || 1,
    nextAskAt: Number(request.next_ask_at) || 0,
  };
}

function personOf(item) {
  const level = levelOf(item?.level);

  return {
    id: textOf(item?.user_id),
    name: textOf(item?.display_name),
    email: textOf(item?.email),
    avatarUrl: textOf(item?.picture_url),
    level,
    request: level === LEVELS.verified ? null : requestOf(item?.request),
  };
}

const NO_ASKING = Object.freeze({ missing: 0, basic: 0, unverified: 0, recent: 0, askable: 0 });

/** Who asking everybody would reach, as the service counts them. */
function askingOf(asking) {
  const missing = Number(asking?.missing) || 0;
  const basic = Math.min(missing, Number(asking?.basic) || 0);

  return {
    missing,
    basic,
    unverified: missing - basic,
    recent: Number(asking?.recent) || 0,
    askable: Number(asking?.askable) || 0,
  };
}

/** A page of the people of the organization: ready, not allowed to see them, or failed. */
export function readPeople(answer) {
  const result = answer?.result;

  if (!answer?.success || !Array.isArray(result?.items)) {
    return {
      state: isRefused(answer) ? LOAD_STATES.forbidden : LOAD_STATES.failed,
      people: [],
      total: 0,
      counts: NO_COUNTS,
      canAsk: false,
      asking: NO_ASKING,
      reminderDays: DEFAULT_REMINDER_DAYS,
    };
  }

  return {
    state: LOAD_STATES.ready,
    people: result.items.map(personOf).filter((person) => person.id),
    total: Number(result.totalItems) || 0,
    counts: { ...NO_COUNTS, ...(result.counts || {}) },
    canAsk: result.can_ask === true,
    asking: result.can_ask === true ? askingOf(result.asking) : NO_ASKING,
    reminderDays: Number(result.reminder_days) || DEFAULT_REMINDER_DAYS,
  };
}

/** What can be done about asking this person: only the level, the permission and the last time say it. */
export function askStateOf({ person, canAsk, now }) {
  if (person.level === LEVELS.verified) {
    return ASK_STATES.verified;
  }

  if (!canAsk) {
    return ASK_STATES.readOnly;
  }

  if (!person.request) {
    return ASK_STATES.ask;
  }

  return now < person.request.nextAskAt ? ASK_STATES.recent : ASK_STATES.remind;
}

const isSameDay = (one, other) => new Date(one).toDateString() === new Date(other).toDateString();

/** A day without its year: "December 12", "12 de diciembre". */
export function shortDayOf(moment, locale = 'en') {
  const milliseconds = Number(moment);

  if (!Number.isFinite(milliseconds) || milliseconds <= 0) {
    return '';
  }

  return new Intl.DateTimeFormat(intlLocaleOf(locale), { day: 'numeric', month: 'long' }).format(new Date(milliseconds));
}

/** "Asked today", "Asked on December 12", or nothing for a person nobody asked. */
export function askedNoteOf({ person, texts, locale = 'en', now }) {
  const words = texts.people;

  if (!person.request?.askedAt) {
    return '';
  }

  return isSameDay(person.request.askedAt, now)
    ? words.askedNoteToday
    : fill(words.askedNote, { day: shortDayOf(person.request.askedAt, locale) });
}

/** Why a person cannot be asked now, for the action that keeps its place. Empty when they can. */
export function askReasonOf({ person, canAsk, texts, locale = 'en', now }) {
  const words = texts.people;
  const state = askStateOf({ person, canAsk, now });

  if (state === ASK_STATES.verified) {
    return words.reasonVerified;
  }

  if (state === ASK_STATES.readOnly) {
    return words.reasonReadOnly;
  }

  if (state !== ASK_STATES.recent) {
    return '';
  }

  const days = Math.max(1, Math.ceil((person.request.nextAskAt - now) / DAY_MS));

  return fill(words.reasonRecent, {
    asked: isSameDay(person.request.askedAt, now)
      ? words.askedToday
      : fill(words.askedOn, { day: shortDayOf(person.request.askedAt, locale) }),
    days: days === 1 ? words.dayOne : fill(words.dayMany, { count: countOf(days, locale) }),
  });
}

/** Why everybody who is missing cannot be asked now. Empty when somebody can. */
export function askAllReasonOf({ canAsk, asking, reminderDays, texts, locale = 'en' }) {
  const words = texts.people;

  if (!canAsk) {
    return words.reasonReadOnly;
  }

  if (!asking.missing) {
    return words.reasonNobody;
  }

  return asking.askable ? '' : fill(words.reasonAllRecent, { days: countOf(reminderDays, locale) });
}

const peopleTextOf = (count, words, locale) =>
  count === 1 ? words.ask.peopleOne : fill(words.ask.peopleMany, { count: countOf(count, locale) });

/** What the dialog that asks everybody says: how many, of which levels, who is left out and its button. */
export function askAllTextsOf({ asking, reminderDays, texts, locale = 'en' }) {
  const words = texts.people;
  const parts = [LEVELS.basic, LEVELS.unverified]
    .filter((level) => asking[level] > 0)
    .map((level) =>
      asking[level] === 1 ? words.partOne[level] : fill(words.part[level], { count: countOf(asking[level], locale) }),
    );
  const days = countOf(reminderDays, locale);

  return {
    total: peopleTextOf(asking.missing, words, locale),
    parts: listOf(parts, locale),
    skip: asking.recent
      ? fill(words.ask.skip, { days, recent: peopleTextOf(asking.recent, words, locale) })
      : fill(words.ask.skipNone, { days }),
    confirm:
      asking.askable === 1 ? words.ask.confirmAllOne : fill(words.ask.confirmAllMany, { count: countOf(asking.askable, locale) }),
  };
}

/** What asking answered: who was asked, who was left out and how many are still to ask. */
export function readAsk(answer) {
  const result = answer?.result;

  if (!answer?.success || !Array.isArray(result?.asked)) {
    return {
      outcome: isRefused(answer) ? ASK_OUTCOMES.refused : ASK_OUTCOMES.failed,
      asked: [],
      skipped: 0,
      remaining: 0,
    };
  }

  return {
    outcome: ASK_OUTCOMES.done,
    asked: result.asked
      .map((entry) => ({ id: textOf(entry?.user_id), request: requestOf(entry?.request) }))
      .filter((entry) => entry.id),
    skipped: Array.isArray(result.skipped) ? result.skipped.length : 0,
    remaining: Number(result.remaining) || 0,
  };
}

/** The list after some of its people were asked: each of them carries their request. */
export function withAsked(people, asked) {
  const requests = new Map(asked.map((entry) => [entry.id, entry.request]));

  return people.map((person) => (requests.has(person.id) ? { ...person, request: requests.get(person.id) } : person));
}

/** What the list says after asking: a person, several, nobody, and how many are left. */
export function askedTextOf({ read, person = null, texts, locale = 'en' }) {
  const words = texts.people.ask;
  const count = read.asked.length;

  if (!count) {
    return words.doneNone;
  }

  const said = person
    ? fill(words.done, { person: person.name || person.email })
    : count === 1
      ? words.doneAllOne
      : fill(words.doneAllMany, { count: countOf(count, locale) });

  return read.remaining ? `${said} ${fill(words.remaining, { count: countOf(read.remaining, locale) })}` : said;
}

/** The people of two pages, each one once and in the order they came. */
export function addPeople(current, more) {
  const known = new Set(current.map((person) => person.id));

  return [...current, ...more.filter((person) => !known.has(person.id))];
}

export const hasFilters = (filters) => Boolean(filters?.level || textOf(filters?.text));

/** What a person is missing to be verified, as a key of the texts. Only the level says it. */
export const missingKeyOf = (level) =>
  ({ [LEVELS.verified]: 'nothing', [LEVELS.basic]: 'documentAndFace' })[level] || 'everything';

/** The sentence over the list: how many people there are and how far they were checked. */
export function countTextOf({ counts, texts, locale = 'en' }) {
  const words = texts.people;
  const total = Number(counts?.total) || 0;

  if (!total) {
    return '';
  }

  const present = LEVEL_ORDER.filter((level) => Number(counts[level]) > 0);

  if (total === 1) {
    return words.countOne[present[0] || LEVELS.unverified];
  }

  const parts = present.map((level) =>
    Number(counts[level]) === 1 ? words.partOne[level] : fill(words.part[level], { count: countOf(counts[level], locale) }),
  );

  return fill(words.count, { total: countOf(total, locale), parts: listOf(parts, locale) });
}

/** The sentence under the list: how many are shown out of how many. */
export function footTextOf({ shown, total, filters, texts, locale = 'en' }) {
  const words = texts.people;
  const hasMore = shown < total;
  const said = countOf(total, locale);

  if (!total) {
    return '';
  }

  if (!hasFilters(filters)) {
    return hasMore
      ? fill(words.showing, { shown: countOf(shown, locale), total: said })
      : fill(total === 1 ? words.allOne : words.all, { total: said });
  }

  const text =
    filters.level && !textOf(filters.text)
      ? fill(total === 1 ? words.ofLevelOne[filters.level] : words.ofLevel[filters.level], { total: said })
      : fill(total === 1 ? words.matchingOne : words.matching, { total: said });

  return fill(hasMore ? words.shown : words.noMore, { text, shown: countOf(shown, locale) });
}

/** The sentence of a list that has nobody for those filters. */
export function noneTextOf({ filters, texts }) {
  const words = texts.people;

  if (filters.level && textOf(filters.text)) {
    return words.noneBoth;
  }

  return filters.level ? words.noneLevel : words.noneText;
}

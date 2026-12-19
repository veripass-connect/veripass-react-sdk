/**
 * Stand-ins of the services of the verification of an organization, for the stories and the
 * tests: a company in each of the places it can stand and 38 people in their three levels. Every
 * value is made up.
 */
export const ORGANIZATION_ID = 'org-acme';
export const ORGANIZATION_NAME = 'Acme S.A.S.';

const ok = (result) => ({ success: true, status: 200, result, transport: {} });
const refused = (status) => ({ success: false, status, result: null, transport: {} });
const never = () => new Promise(() => {});
const at = (year, month, day, hour, minute) => new Date(year, month - 1, day, hour, minute).getTime();

export const PACKS = [
  {
    country_code: 'CO',
    currency_code: 'COP',
    tax_id: { type: 'NIT' },
    legal_forms: [
      { code: 'sas', label: { en: 'S.A.S.', es: 'Sociedad por acciones simplificada' } },
      { code: 'informal', label: { en: 'Informal business', es: 'Negocio informal' } },
    ],
    documents: [
      { kind: 'incorporation', label: { en: 'Existence and legal representation', es: 'Existencia y representación' } },
      { kind: 'tax_registration', label: { en: 'RUT', es: 'RUT' } },
      { kind: 'representative_id', label: { en: "Representative's ID", es: 'Cédula del representante' } },
    ],
    ubo_threshold_percent: 5,
  },
  {
    country_code: 'US',
    currency_code: 'USD',
    tax_id: { type: 'EIN' },
    legal_forms: [{ code: 'llc', label: { en: 'LLC', es: 'LLC' } }],
    documents: [{ kind: 'incorporation', label: { en: 'Articles of organization', es: 'Acta de constitución' } }],
    ubo_threshold_percent: 25,
  },
];

const COMPANY = {
  legal_name: 'Acme S.A.S.',
  display_name: 'Acme S.A.S.',
  tax_id: '901.234.567-8',
  country_code: 'CO',
  address: { line1: 'Calle 93 # 11-27', city: 'Bogotá' },
  phone: { number: '6015550100' },
  email: 'hola@acme.example',
  website: 'https://acme.example',
  isic_code: 'J62',
  size: '11-50',
  legal_form: 'sas',
  incorporated_on: '2019-03-04',
};
const REPRESENTATIVE = {
  user_id: 'user-laura',
  first_name: 'Laura',
  last_name: 'Rojas',
  role: 'Representante legal',
  document_type: 'cc',
  document_number: '52123456',
};
const OWNERS = [
  { first_name: 'Laura', last_name: 'Rojas', document_number: '52123456', percentage: 60 },
  { first_name: 'Diego', last_name: 'Mora', document_number: '80123456', percentage: 40 },
];
const DOCUMENTS = ['incorporation', 'tax_registration', 'representative_id'].map((kind) => ({
  kind,
  file_id: `file-${kind}`,
  file_name: `${kind}.pdf`,
  country_code: 'CO',
}));
const BASIC_CODES = [
  ['legal_name_present', 'company', 'legal_name'],
  ['tax_id_valid', 'company', 'tax_id'],
  ['tax_id_unique', 'company', 'tax_id'],
  ['country_supported', 'location', 'country_code'],
  ['address_present', 'location', 'address'],
  ['contact_present', 'location', 'contact'],
  ['activity_present', 'activity', 'isic_code'],
  ['legal_form_present', 'activity', 'legal_form'],
  ['incorporated_on_present', 'activity', 'incorporated_on'],
  ['representative_present', 'representative', 'names'],
  ['representative_document_present', 'representative', 'document'],
  ['declarations_present', 'representative', 'declarations'],
];
const VERIFIED_CODES = [
  ['formal_business', 'activity', 'legal_form'],
  ['document_incorporation', 'documents', 'incorporation'],
  ['document_tax_registration', 'documents', 'tax_registration'],
  ['document_representative_id', 'documents', 'representative_id'],
  ['owners_present', 'owners', 'owners'],
  ['owners_complete', 'owners', 'owners'],
  ['owners_total', 'owners', 'percentage'],
];
const NAMED = {
  unverified: { id: 0, name: 'unverified', title: 'Unverified' },
  basic: { id: 1, name: 'basic', title: 'Registered, not verified' },
  verified: { id: 2, name: 'verified', title: 'Verified' },
};

/** Every check of the engine, passed but the ones named in `failed` (a code, or `[old, new]` to rename it). */
const checksOf = (failed = []) =>
  [...BASIC_CODES, ...VERIFIED_CODES].map(([code, step, field]) => {
    const hit = failed.find((item) => (Array.isArray(item) ? item[0] : item) === code);

    return { code: Array.isArray(hit) ? hit[1] : code, ok: !hit, step, field };
  });
const stepsOf = (done, rest = 'pending') =>
  Object.fromEntries(
    ['company', 'location', 'activity', 'representative', 'owners', 'documents'].map((step) => [
      step,
      done.includes(step) ? 'done' : rest,
    ]),
  );
const ALL = ['company', 'location', 'activity', 'representative', 'owners', 'documents'];
const FIRST_FOUR = ALL.slice(0, 4);
const base = {
  id: 'idverif-acme',
  subject_kind: { name: 'organization' },
  organization_id: ORGANIZATION_ID,
  country_code: 'CO',
  company: COMPANY,
  representative: REPRESENTATIVE,
  declarations: { funds_origin: 'sales', monthly_volume: 'cop_50m' },
  owners: OWNERS,
  documents: DOCUMENTS,
  engine_version: 'kyb-1',
  ubo_threshold_percent: 5,
  can_manage: true,
};

/** The case of the company in each place it can stand. */
export const CASES = {
  verified: {
    ...base,
    level: NAMED.verified,
    case_status: { name: 'verified' },
    steps: stepsOf(ALL),
    checks: checksOf(),
    decided_at: at(2026, 12, 12, 10, 14),
  },
  registered: {
    ...base,
    level: NAMED.basic,
    case_status: { name: 'submitted' },
    steps: stepsOf(FIRST_FOUR, 'skipped'),
    owners: [],
    documents: [],
    checks: checksOf([
      'document_incorporation',
      'document_tax_registration',
      'document_representative_id',
      'owners_present',
      'owners_complete',
    ]),
    decided_at: at(2026, 12, 15, 9, 30),
  },
  empty: {
    ...base,
    id: '',
    level: NAMED.unverified,
    case_status: { name: 'draft' },
    steps: stepsOf([]),
    company: { country_code: '' },
    country_code: '',
    representative: {},
    declarations: {},
    owners: [],
    documents: [],
    checks: [],
    decided_at: 0,
  },
  more: {
    ...base,
    level: NAMED.basic,
    case_status: { name: 'needs_more' },
    steps: stepsOf(ALL),
    owners: [
      { ...OWNERS[0], percentage: 70 },
      { ...OWNERS[1], percentage: 40 },
    ],
    documents: DOCUMENTS.slice(0, 2),
    checks: checksOf([['tax_id_valid', 'tax_id_check_digit'], 'owners_total', 'document_representative_id']),
    decided_at: at(2026, 12, 18, 16, 2),
  },
  informal: {
    ...base,
    level: NAMED.basic,
    case_status: { name: 'submitted' },
    steps: stepsOf(FIRST_FOUR),
    company: {
      ...COMPANY,
      legal_name: 'Panadería La Espiga',
      display_name: 'Panadería La Espiga',
      tax_id: '',
      isic_code: 'C10',
      legal_form: 'informal',
    },
    owners: [],
    documents: [],
    checks: checksOf([
      'formal_business',
      'document_incorporation',
      'document_tax_registration',
      'document_representative_id',
      'owners_present',
      'owners_complete',
    ]),
    decided_at: at(2026, 12, 16, 11, 5),
  },
  country: {
    ...base,
    level: NAMED.unverified,
    case_status: { name: 'needs_more' },
    country_code: 'DE',
    steps: stepsOf(FIRST_FOUR),
    company: {
      ...COMPANY,
      legal_name: 'Acme GmbH',
      display_name: 'Acme GmbH',
      tax_id: '',
      country_code: 'DE',
      address: { line1: '', city: 'Berlín' },
      legal_form: '',
    },
    representative: { ...REPRESENTATIVE, role: 'Gerente' },
    owners: [],
    documents: [],
    checks: [{ code: 'country_supported', ok: false, step: 'location', field: 'country_code' }],
    decided_at: at(2026, 12, 17, 8, 45),
  },
};

const FIRST_NAMES = [
  'Laura',
  'Diego',
  'Sara',
  'Andrés',
  'Camila',
  'Julián',
  'Marta',
  'Rosa',
  'Felipe',
  'Paula',
  'Tomás',
  'Elena',
  'Nicolás',
];
const LAST_NAMES = [
  'Rojas',
  'Mora',
  'Peña',
  'Lara',
  'Gómez',
  'Torres',
  'Vélez',
  'Ortiz',
  'Niño',
  'Zuluaga',
  'Cano',
  'Arias',
  'Duque',
];
const LEVEL_OF = ['verified', 'verified', 'basic', 'unverified', 'verified', 'basic', 'unverified'];
const QUOTA = { verified: 21, basic: 9, unverified: 8 };

/** 38 people: 21 verified, 9 identified and 8 not verified, in the order of their names. */
export const PEOPLE = (() => {
  const left = { ...QUOTA };
  const people = [];

  for (let index = 0; people.length < 38; index += 1) {
    const wanted = LEVEL_OF[index % LEVEL_OF.length];
    const level = left[wanted] > 0 ? wanted : Object.keys(left).find((name) => left[name] > 0);
    const first = FIRST_NAMES[index % FIRST_NAMES.length];
    const last = LAST_NAMES[(index * 5 + Math.floor(index / FIRST_NAMES.length)) % LAST_NAMES.length];

    left[level] -= 1;
    people.push({
      user_id: `user-${index + 1}`,
      display_name: `${first} ${last}`,
      email: `${first}.${last}${index + 1}@acme.example`.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''),
      picture_url: '',
      level,
      is_verified: level === 'verified',
      request: null,
    });
  }

  return people;
})();

const DAY = 24 * 60 * 60 * 1000;
const REMINDER_DAYS = 7;
const requestOf = (id, askedAt, asks = 1) => ({ id, asked_at: askedAt, asks, next_ask_at: askedAt + REMINDER_DAYS * DAY });

/** Who was already asked: one person today, one a week and a half ago. */
const askedOf = (now) => ({ 'user-3': requestOf('idvreq-3', now - 10 * DAY), 'user-6': requestOf('idvreq-6', now - 60 * 1000) });

/** Who asking everybody would reach now: nobody verified, nobody asked in the last days. */
const askingOf = (people, now) => {
  const missing = people.filter((person) => person.level !== 'verified');
  const recent = missing.filter((person) => person.request && now < person.request.next_ask_at).length;

  return {
    missing: missing.length,
    basic: missing.filter((person) => person.level === 'basic').length,
    recent,
    askable: missing.length - recent,
  };
};

const countsOf = (people) => ({
  total: people.length,
  verified: people.filter((person) => person.level === 'verified').length,
  basic: people.filter((person) => person.level === 'basic').length,
  unverified: people.filter((person) => person.level === 'unverified').length,
});

/**
 * @param {Object} [scenario]
 * @param {string} [scenario.company='verified'] A key of `CASES`, or `forbidden`, `failed`, `loading`.
 * @param {boolean} [scenario.canManage=true] False for a person who only sees.
 * @param {string} [scenario.people='many'] `many`, `one`, `nobody`, `forbidden`, `failed`.
 * @param {string} [scenario.asking='works'] `works`, `fails`, `refused`: what asking a person to verify answers.
 * @param {boolean} [scenario.isAsked=true] False when nobody was asked yet.
 */
export function organizationVerificationServicesOf({
  company = 'verified',
  canManage = true,
  people = 'many',
  asking = 'works',
  isAsked = true,
} = {}) {
  const now = Date.now();
  const asked = isAsked ? askedOf(now) : {};
  const everyone = ({ many: PEOPLE, one: PEOPLE.slice(0, 1), nobody: [] }[people] || PEOPLE).map((person) => ({
    ...person,
    request: person.is_verified ? null : asked[person.user_id] || null,
  }));
  const calls = { people: [], asked: [] };

  return {
    calls,
    verificationService: {
      getCountryPacks: async () => ok(PACKS),
      getCurrent: async () => {
        if (company === 'loading') {
          return never();
        }

        if (company === 'forbidden' || company === 'failed') {
          return refused(company === 'forbidden' ? 403 : 500);
        }

        return ok({ ...CASES[company], can_manage: canManage });
      },
      saveStep: async () => ok(CASES[company]),
      submit: async () => ok(CASES[company]),
      uploadDocument: async () => ok({ id: 'file-new' }),
    },
    requestService: {
      getPeople: async ({ level = '', text = '', page = 1, pageSize = 25 }) => {
        calls.people.push({ level, text, page });

        if (people === 'forbidden' || people === 'failed') {
          return refused(people === 'forbidden' ? 403 : 500);
        }

        const wanted = text.trim().toLowerCase();
        const found = everyone.filter(
          (person) =>
            (!level || person.level === level) &&
            (!wanted || `${person.display_name} ${person.email}`.toLowerCase().includes(wanted)),
        );

        return ok({
          items: found.slice((page - 1) * pageSize, page * pageSize),
          totalItems: found.length,
          totalPages: Math.ceil(found.length / pageSize),
          currentPage: page,
          pageSize,
          counts: countsOf(everyone),
          can_ask: canManage,
          asking: canManage ? askingOf(everyone, Date.now()) : null,
          reminder_days: REMINDER_DAYS,
        });
      },
      create: async ({ user_id: userId = '', audience = '' }) => {
        calls.asked.push({ userId, audience });

        if (asking !== 'works') {
          return refused(asking === 'refused' ? 403 : 500);
        }

        const at = Date.now();
        const wanted = everyone.filter((person) => (userId ? person.user_id === userId : !person.is_verified));
        const skipped = wanted.filter((person) => person.request && at < person.request.next_ask_at);
        const reached = wanted.filter((person) => !skipped.includes(person));

        reached.forEach((person) => {
          person.request = requestOf(person.request?.id || `idvreq-${person.user_id}`, at, (person.request?.asks || 0) + 1);
        });

        return ok({
          asked: reached.map((person) => ({ user_id: person.user_id, request: person.request })),
          skipped: skipped.map((person) => ({ user_id: person.user_id, reason: 'recent' })),
          remaining: 0,
          reminder_days: REMINDER_DAYS,
        });
      },
    },
  };
}

import { intlLocaleOf, languageOf } from '../../../../i18n/locale.js';
import { findIsicEntry } from './isic-catalog.js';

export const NAMESPACE = 'veripass-kyb-wizard';

export const ACTIONS = {
  LOADED: `${NAMESPACE}::loaded`,
  STEP_CHANGED: `${NAMESPACE}::step-changed`,
  STEP_SAVED: `${NAMESPACE}::step-saved`,
  STEP_SKIPPED: `${NAMESPACE}::step-skipped`,
  DOCUMENT_UPLOADED: `${NAMESPACE}::document-uploaded`,
  SUBMITTED: `${NAMESPACE}::submitted`,
  DECIDED: `${NAMESPACE}::decided`,
  CLOSED: `${NAMESPACE}::closed`,
};

/** Window events the host listens to (`window.addEventListener(name, handler)`). */
export const VERIFICATION_EVENTS = {
  submitted: 'veripass::verification-submitted',
  decided: 'veripass::verification-decided',
};

export const LEVELS = { unverified: 'unverified', basic: 'basic', verified: 'verified' };
export const STEP_STATUS = { done: 'done', skipped: 'skipped', pending: 'pending' };
export const INFORMAL_LEGAL_FORM = 'informal';
export const MAX_DOCUMENT_MB = 10;
export const ACCEPTED_DOCUMENT_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/heic', 'image/heif', 'image/webp'];

/** Saved steps, in order; `review` is local only. */
export const STEP_KEYS = ['company', 'location', 'activity', 'representative', 'owners', 'documents'];
export const ALL_STEPS = [...STEP_KEYS, 'review'];

export const STEP_COPY_KEYS = {
  company: 'stepCompany',
  location: 'stepLocation',
  activity: 'stepActivity',
  representative: 'stepRepresentative',
  owners: 'stepOwners',
  documents: 'stepDocuments',
  review: 'stepReview',
};

/** The step each engine check belongs to when the engine does not say it. */
const CHECK_STEPS = {
  website_invalid: 'location',
  email_invalid: 'location',
  legal_name_present: 'company',
  tax_id_valid: 'company',
  tax_id_missing: 'company',
  tax_id_format: 'company',
  tax_id_prefix: 'company',
  tax_id_check_digit: 'company',
  tax_id_unique: 'company',
  country_supported: 'company',
  address_present: 'location',
  contact_present: 'location',
  activity_present: 'activity',
  legal_form_present: 'activity',
  incorporated_on_present: 'activity',
  formal_business: 'activity',
  representative_present: 'representative',
  representative_document_present: 'representative',
  declarations_present: 'representative',
  owners_present: 'owners',
  owners_complete: 'owners',
  owners_total: 'owners',
};

// The country is asked in the company step (the engine still files its check under location).
export const stepOfCheck = (check) =>
  (check?.code === 'country_supported' && 'company') ||
  check?.step ||
  CHECK_STEPS[check?.code] ||
  (String(check?.code || '').startsWith('document_') ? 'documents' : 'review');

// ------------------------------------------------------------------------------------------------------------------
// Values
// ------------------------------------------------------------------------------------------------------------------

export const filled = (value) => (typeof value === 'string' ? value.trim().length > 0 : value !== undefined && value !== null);

/** A pack label is a string or `{ en, es, ... }`. */
export const localize = (value, locale = 'en') => {
  if (!value) {
    return '';
  }

  if (typeof value === 'string') {
    return value;
  }

  return value[locale] || value[String(locale).slice(0, 2)] || value.en || Object.values(value)[0] || '';
};

/** A level or status may come as a string or as `{ name }`. */
export const nameOf = (value, fallback = '') => (typeof value === 'string' ? value : value?.name || fallback);

export const packOf = (packs, countryCode) =>
  (packs || []).find((pack) => pack.country_code === String(countryCode || '').toUpperCase()) || null;

// ------------------------------------------------------------------------------------------------------------------
// Tax id (live, friendly validation; Veripass re-checks on submit)
// ------------------------------------------------------------------------------------------------------------------

const UNUSED_EIN_PREFIXES = new Set([
  '00',
  '07',
  '08',
  '09',
  '17',
  '18',
  '19',
  '28',
  '29',
  '49',
  '69',
  '70',
  '78',
  '79',
  '89',
  '96',
  '97',
]);
const NIT_WEIGHTS = [3, 7, 13, 17, 19, 23, 29, 37, 41, 43, 47, 53, 59, 67, 71];

const nitCheckDigit = (body) => {
  const sum = body
    .split('')
    .reverse()
    .reduce((total, digit, index) => total + Number(digit) * NIT_WEIGHTS[index], 0);
  const remainder = sum % 11;

  return remainder > 1 ? 11 - remainder : remainder;
};

const TAX_ID_VALIDATORS = {
  US: (value) => {
    const digits = String(value || '').replace(/[\s-]/g, '');
    if (!/^\d{9}$/.test(digits)) {
      return 'tax_id_format';
    }

    return UNUSED_EIN_PREFIXES.has(digits.slice(0, 2)) ? 'tax_id_prefix' : '';
  },
  CO: (value) => {
    const compact = String(value || '').replace(/[\s.]/g, '');
    const match = compact.match(/^(\d{6,15})-?(\d)$/);
    if (!match) {
      return 'tax_id_format';
    }

    return nitCheckDigit(match[1]) === Number(match[2]) ? '' : 'tax_id_check_digit';
  },
};

/** '' when the tax id looks valid for its country (or there is no local rule), else the reason code. */
export const taxIdProblem = (countryCode, value) => {
  if (!filled(value)) {
    return 'tax_id_missing';
  }

  const validator = TAX_ID_VALIDATORS[String(countryCode || '').toUpperCase()];
  return validator ? validator(value) : String(value).trim().length >= 4 ? '' : 'tax_id_format';
};

/** Normalizes a tax id for display: letters and digits, with the NIT / EIN dash restored. */
export const formatTaxId = (countryCode, value) => {
  const compact = String(value || '').replace(/[^0-9A-Za-z]/g, '');
  if (String(countryCode).toUpperCase() === 'CO' && /^\d{7,16}$/.test(compact)) {
    return `${compact.slice(0, -1)}-${compact.slice(-1)}`;
  }

  if (String(countryCode).toUpperCase() === 'US' && /^\d{9}$/.test(compact)) {
    return `${compact.slice(0, 2)}-${compact.slice(2)}`;
  }

  return compact;
};

export const isDocumentNumberValid = (value) => /^[A-Za-z0-9-]{4,20}$/.test(String(value || ''));
export const isEmailValid = (value) => !filled(value) || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value).trim());
export const isWebsiteValid = (value) =>
  !filled(value) || /^(https?:\/\/)?[\w-]+(\.[\w-]+)+([/?#].*)?$/i.test(String(value).trim());
export const normalizeWebsite = (value) => {
  const trimmed = String(value || '').trim();
  if (!trimmed || !isWebsiteValid(trimmed)) {
    return trimmed;
  }

  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
};

export const isPastDate = (value) => {
  if (!filled(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00`);
  return !Number.isNaN(date.getTime()) && date.getTime() <= Date.now();
};

export const todayIso = () => new Date().toISOString().slice(0, 10);

// ------------------------------------------------------------------------------------------------------------------
// Option lists (labels come from copy)
// ------------------------------------------------------------------------------------------------------------------

export const SIZE_OPTIONS = [
  { code: '1', copyKey: 'sizeOptionSolo' },
  { code: '2-10', copyKey: 'sizeOptionMicro' },
  { code: '11-50', copyKey: 'sizeOptionSmall' },
  { code: '51-200', copyKey: 'sizeOptionMedium' },
  { code: '201-1000', copyKey: 'sizeOptionLarge' },
  { code: '1000+', copyKey: 'sizeOptionEnterprise' },
];

const DOCUMENT_TYPES_BY_COUNTRY = {
  CO: [
    { code: 'CC', copyKey: 'documentTypeCitizenshipCard' },
    { code: 'CE', copyKey: 'documentTypeForeignerId' },
    { code: 'PA', copyKey: 'documentTypePassport' },
  ],
  US: [
    { code: 'DL', copyKey: 'documentTypeDriversLicense' },
    { code: 'STATE_ID', copyKey: 'documentTypeStateId' },
    { code: 'PA', copyKey: 'documentTypePassport' },
  ],
};

const DEFAULT_DOCUMENT_TYPES = [
  { code: 'NATIONAL_ID', copyKey: 'documentTypeNationalId' },
  { code: 'PA', copyKey: 'documentTypePassport' },
];

export const documentTypesFor = (countryCode) =>
  DOCUMENT_TYPES_BY_COUNTRY[String(countryCode || '').toUpperCase()] || DEFAULT_DOCUMENT_TYPES;

export const ROLE_OPTIONS = [
  'roleOptionLegalRepresentative',
  'roleOptionOwner',
  'roleOptionCeo',
  'roleOptionPartner',
  'roleOptionDirector',
  'roleOptionManager',
];

export const FUNDS_ORIGIN_OPTIONS = [
  { code: 'operations', copyKey: 'fundsOriginOperations' },
  { code: 'owner_capital', copyKey: 'fundsOriginOwnerCapital' },
  { code: 'loans', copyKey: 'fundsOriginLoans' },
  { code: 'investment', copyKey: 'fundsOriginInvestment' },
  { code: 'donations', copyKey: 'fundsOriginDonations' },
  { code: 'other', copyKey: 'fundsOriginOther' },
];

/** Monthly volume bands in each currency (upper bounds); the last band is open. */
const VOLUME_BOUNDS = {
  USD: [10000, 50000, 250000, 1000000],
  COP: [20000000, 100000000, 500000000, 2000000000],
};

// Spanish amounts keep the Colombian layout ("$ 20.000.000") the wizard always showed.
const moneyLocaleOf = (locale) => (languageOf(locale) === 'es' ? 'es-CO' : intlLocaleOf(locale));

const formatMoney = (amount, currency, locale) => {
  try {
    return new Intl.NumberFormat(moneyLocaleOf(locale), {
      style: 'currency',
      currency,
      currencyDisplay: 'narrowSymbol',
      maximumFractionDigits: 0,
    }).format(amount);
  } catch (error) {
    return `${currency} ${amount}`;
  }
};

export const volumeOptionsFor = ({ currency = 'USD', locale = 'en', t }) => {
  const bounds = VOLUME_BOUNDS[currency] || VOLUME_BOUNDS.USD;
  const code = VOLUME_BOUNDS[currency] ? currency : 'USD';
  const money = (amount) => formatMoney(amount, code, locale);

  return [
    ...bounds.map((upper, index) => ({
      code: `${code.toLowerCase()}_${index}`,
      label:
        index === 0
          ? t('volumeUpTo', { amount: money(upper) })
          : t('volumeBetween', { from: money(bounds[index - 1]), to: money(upper) }),
    })),
    { code: `${code.toLowerCase()}_${bounds.length}`, label: t('volumeOver', { amount: money(bounds[bounds.length - 1]) }) },
  ];
};

// ------------------------------------------------------------------------------------------------------------------
// Draft <-> case
// ------------------------------------------------------------------------------------------------------------------

export const emptyDraft = () => ({
  company: { legal_name: '', tax_id: '' },
  location: {
    country_code: '',
    address: { line1: '', line2: '', city: '', region: '', postal_code: '' },
    phone: null,
    email: '',
    website: '',
  },
  activity: { isic_code: '', size: '', legal_form: '', incorporated_on: '' },
  representative: {
    user_id: '',
    first_name: '',
    last_name: '',
    document_type: '',
    document_number: '',
    role: '',
    funds_origin: '',
    monthly_volume: '',
  },
  owners: [],
  documents: [],
});

const userProfileOf = (user) => user?.payload?.profile || user?.profile || {};

/** Builds the editable draft from the case Veripass returns (and the signed-in user when the case has no representative). */
export const draftFromCase = ({ verificationCase, organization, user }) => {
  const draft = emptyDraft();
  const company = verificationCase?.company || {};
  const representative = verificationCase?.representative || {};
  const declarations = verificationCase?.declarations || {};
  const organizationProfile = organization?.profile || organization?.organization_profile || {};
  const organizationInformation = organization?.information || {};
  const userProfile = userProfileOf(user);
  const address = company.address || organizationProfile.primary_address || {};

  draft.company = {
    legal_name: company.legal_name || organizationProfile.legal_name || '',
    tax_id: company.tax_id || organizationProfile.primary_national_id?.identification || '',
  };

  draft.location = {
    country_code: (
      company.country_code ||
      verificationCase?.country_code ||
      organizationInformation.headquarters?.country ||
      ''
    ).toUpperCase(),
    address: {
      line1: address.line1 || address.address_line_1 || address.street_address || address.formatted_address || '',
      line2: address.line2 || address.address_line_2 || '',
      city: address.city || '',
      region: address.region || address.state || '',
      postal_code: address.postal_code || address.zip_code || '',
    },
    phone: company.phone || organizationProfile.primary_phone_number || null,
    email: company.email || organizationProfile.primary_email_address || '',
    website: company.website || organizationInformation.website_url || '',
  };

  draft.activity = {
    isic_code: company.isic_code || '',
    size: company.size || '',
    legal_form: company.legal_form || '',
    incorporated_on: company.incorporated_on ? String(company.incorporated_on).slice(0, 10) : '',
  };

  draft.representative = {
    user_id: representative.user_id || user?.payload?.id || user?.id || '',
    first_name: representative.first_name || userProfile.first_name || '',
    last_name: representative.last_name || userProfile.last_name || '',
    document_type: representative.document_type || '',
    document_number: representative.document_number || userProfile.primary_national_id?.identification || '',
    role: representative.role || '',
    funds_origin: declarations.funds_origin || '',
    monthly_volume: declarations.monthly_volume || '',
  };

  draft.owners = (verificationCase?.owners || []).map((owner) => ({
    first_name: owner.first_name || '',
    last_name: owner.last_name || '',
    document_type: owner.document_type || '',
    document_number: owner.document_number || '',
    percentage: owner.percentage === 0 || owner.percentage ? String(owner.percentage) : '',
  }));

  draft.documents = (verificationCase?.documents || []).map((document) => ({
    kind: document.kind,
    file_id: document.file_id,
    file_name: document.file_name || '',
    country_code: document.country_code || '',
  }));

  return draft;
};

/** What PATCH sends for each step. */
export const payloadOfStep = (step, draft) => {
  if (step === 'company') {
    return { legal_name: draft.company.legal_name.trim(), tax_id: draft.company.tax_id.trim() };
  }

  if (step === 'location') {
    const phone = draft.location.phone;
    return {
      country_code: draft.location.country_code,
      address: { ...draft.location.address, country: draft.location.country_code },
      phone: phone?.phone_number ? { ...phone, number: phone.international_phone_number || phone.phone_number } : null,
      email: draft.location.email.trim(),
      website: normalizeWebsite(draft.location.website),
    };
  }

  if (step === 'activity') {
    return { ...draft.activity };
  }

  if (step === 'representative') {
    return { ...draft.representative };
  }

  if (step === 'owners') {
    return { owners: draft.owners.map((owner) => ({ ...owner, percentage: Number(owner.percentage || 0) })) };
  }

  if (step === 'documents') {
    return { documents: draft.documents };
  }

  return {};
};

// ------------------------------------------------------------------------------------------------------------------
// Completion and level preview (mirrors the Veripass engine; Veripass decides)
// ------------------------------------------------------------------------------------------------------------------

export const ownersTotal = (owners) => owners.reduce((sum, owner) => sum + (Number(owner.percentage) || 0), 0);

/** A document type is valid only among the ones of the country (changing the country invalidates the others). */
const isDocumentTypeOf = (countryCode, documentType) =>
  documentTypesFor(countryCode).some((option) => option.code === documentType);

/** A monthly volume is valid only in the currency of the country's pack (`cop_1`, `usd_0`, …). */
const isVolumeOf = (pack, volume) => String(volume || '').startsWith(`${String(pack?.currency_code || 'USD').toLowerCase()}_`);

const isOwnerComplete = (owner, threshold, countryCode) => {
  const percentage = Number(owner.percentage);
  return (
    filled(owner.first_name) &&
    filled(owner.last_name) &&
    isDocumentTypeOf(countryCode, owner.document_type) &&
    isDocumentNumberValid(owner.document_number) &&
    percentage >= threshold &&
    percentage <= 100
  );
};

/**
 * The uploaded document of a kind for the country of the draft: a document proves a kind only for the country it was
 * uploaded for (a Colombian certificate is not a US good standing).
 */
export const documentOf = (draft, kind) =>
  draft.documents.find(
    (item) =>
      item.kind === kind &&
      filled(item.file_id) &&
      String(item.country_code || '').toUpperCase() === String(draft.location.country_code || '').toUpperCase(),
  ) || null;

/** The missing items of each step, as engine check codes. */
export const missingByStep = ({ draft, pack }) => {
  const isInformal = draft.activity.legal_form === INFORMAL_LEGAL_FORM;
  const country = draft.location.country_code;
  const taxId = draft.company.tax_id;
  const taxIdIssue = taxIdProblem(country, taxId);
  const threshold = pack?.ubo_threshold_percent ?? 25;
  const address = draft.location.address;
  const representative = draft.representative;

  const company = [];
  if (!pack) company.push('country_supported');
  if (!filled(draft.company.legal_name)) company.push('legal_name_present');
  if (taxIdIssue && !(isInformal && !filled(taxId))) company.push(taxIdIssue);

  const location = [];
  if (!filled(address.line1) || !filled(address.city)) location.push('address_present');
  const hasValidWebsite = filled(draft.location.website) && isWebsiteValid(draft.location.website);
  if (!hasValidWebsite && !filled(draft.location.phone?.phone_number)) location.push('contact_present');
  if (filled(draft.location.website) && !isWebsiteValid(draft.location.website)) location.push('website_invalid');
  if (filled(draft.location.email) && !isEmailValid(draft.location.email)) location.push('email_invalid');

  const activity = [];
  if (!findIsicEntry(draft.activity.isic_code)) activity.push('activity_present');
  if (!(pack?.legal_forms || []).some((form) => form.code === draft.activity.legal_form)) activity.push('legal_form_present');
  if (!isInformal && !filled(draft.activity.incorporated_on)) activity.push('incorporated_on_present');

  const representativeMissing = [];
  if (!filled(representative.first_name) || !filled(representative.last_name) || !filled(representative.role)) {
    representativeMissing.push('representative_present');
  }
  if (!isDocumentTypeOf(country, representative.document_type) || !isDocumentNumberValid(representative.document_number)) {
    representativeMissing.push('representative_document_present');
  }
  if (!filled(representative.funds_origin) || !isVolumeOf(pack, representative.monthly_volume)) {
    representativeMissing.push('declarations_present');
  }

  const owners = [];
  if (!draft.owners.length) owners.push('owners_present');
  if (draft.owners.length && !draft.owners.every((owner) => isOwnerComplete(owner, threshold, country)))
    owners.push('owners_complete');
  if (ownersTotal(draft.owners) > 100.0001) owners.push('owners_total');

  const documents = (pack?.documents || [])
    .filter((document) => !documentOf(draft, document.kind))
    .map((document) => `document_${document.kind}`);
  if (!pack) documents.push('country_supported');

  return { company, location, activity, representative: representativeMissing, owners, documents, isInformal };
};

/** What stops "Continue" on a step: what the step itself can fix, and nothing a later step decides. */
export const blockingOf = ({ step, missing, pack }) => {
  const codes = missing[step] || [];
  const allowsInformal = (pack?.legal_forms || []).some((form) => form.code === INFORMAL_LEGAL_FORM);

  if (step === 'company') {
    return codes.filter((code) => code !== 'country_supported' && !(code === 'tax_id_missing' && allowsInformal));
  }

  return codes.filter((code) => code !== 'country_supported');
};

/** A share as it is typed: digits and one decimal mark. */
export const shareOf = (text) => {
  const [whole, ...rest] = String(text)
    .replace(',', '.')
    .replace(/[^0-9.]/g, '')
    .split('.');

  return rest.length ? `${whole}.${rest.join('')}` : whole;
};

/** A date as a sentence writes it ("14 March 2019"), from the `YYYY-MM-DD` a field keeps or from a date. */
export const dateTextOf = (value, locale) => {
  const date = value instanceof Date ? value : new Date(`${String(value).slice(0, 10)}T12:00:00`);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  return new Intl.DateTimeFormat(intlLocaleOf(locale), { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
};

export const BASIC_STEPS = ['company', 'location', 'activity', 'representative'];
export const VERIFIED_STEPS = ['owners', 'documents'];

export const previewLevel = ({ draft, pack }) => {
  const missing = missingByStep({ draft, pack });
  const basicMissing = BASIC_STEPS.flatMap((step) => missing[step].map((code) => ({ code, step })));
  const basicCodes = new Set(basicMissing.map((item) => item.code));
  const verifiedMissing = [
    ...(missing.isInformal ? [{ code: 'formal_business', step: 'activity' }] : []),
    ...VERIFIED_STEPS.flatMap((step) => missing[step].map((code) => ({ code, step }))),
  ].filter((item) => !basicCodes.has(item.code));

  const level = basicMissing.length ? LEVELS.unverified : verifiedMissing.length ? LEVELS.basic : LEVELS.verified;

  return { level, basicMissing, verifiedMissing, missing };
};

/** done when complete, skipped when the person chose "later" and it is still incomplete, else pending. */
export const statusOfStep = ({ step, missing, skippedSteps }) => {
  if (step === 'review') {
    return STEP_STATUS.pending;
  }

  if (!missing[step]?.length) {
    return STEP_STATUS.done;
  }

  return skippedSteps.has(step) ? STEP_STATUS.skipped : STEP_STATUS.pending;
};

// ------------------------------------------------------------------------------------------------------------------
// Events
// ------------------------------------------------------------------------------------------------------------------

export const dispatchVerificationEvent = (name, detail) => {
  if (typeof window === 'undefined') {
    return;
  }

  window.dispatchEvent(new CustomEvent(name, { detail }));
};

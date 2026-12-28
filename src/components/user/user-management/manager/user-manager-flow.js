/**
 * What the account manager decides, without React: its sections and the address each one has,
 * whose account is shown, what a card edits and how the activity of the account is told.
 */
import { countryOf, deviceOf } from '../../../security/account/shared/security-flow.js';
import { CONTRACT_STATUSES, canSign } from '../../../../services/identity/identity-contract/contract-signing.js';
import { LOAD_STATES, isRefused, itemsOf, momentOf, phoneTextOf } from '../shared/people-flow.js';

export const USER_SECTIONS = Object.freeze({
  overview: 'overview',
  profile: 'profile',
  identity: 'identity',
  information: 'information',
  accessMap: 'access-map',
  security: 'security',
  biometrics: 'biometrics',
  contracts: 'contracts',
  sensitive: 'sensitive-information',
  logs: 'logs',
  metadata: 'metadata',
  settings: 'settings',
});

/** The sections in the order of the navigation. The keys are the hashes hosts link to. */
export const SECTION_GROUPS = Object.freeze([
  {
    key: 'general',
    sections: [USER_SECTIONS.overview, USER_SECTIONS.profile, USER_SECTIONS.identity, USER_SECTIONS.information],
  },
  { key: 'access', sections: [USER_SECTIONS.accessMap, USER_SECTIONS.security] },
  { key: 'trust', sections: [USER_SECTIONS.biometrics, USER_SECTIONS.contracts, USER_SECTIONS.sensitive] },
  { key: 'system', sections: [USER_SECTIONS.logs, USER_SECTIONS.metadata, USER_SECTIONS.settings] },
]);

export const SECTION_KEYS = Object.freeze(SECTION_GROUPS.flatMap((group) => group.sections));

/** Where a host is asked to go through `onNavigate(target, userId, detail)`. */
export const NAVIGATION_TARGETS = Object.freeze({
  devices: 'devices',
  organizations: 'organizations',
  contractSign: 'contract-sign',
  users: 'users',
  teams: 'teams',
  roles: 'roles',
  account: 'account',
  profileEdit: 'profile-edit',
});

export const USER_EVENTS = Object.freeze({
  updated: 'veripass-user-manager::updated',
  resetLinkSent: 'veripass-user-manager::reset-link-sent',
  created: 'veripass-user-quick-standard::created',
  createError: 'veripass-user-quick-standard::error',
  profileAssigned: 'veripass-assign-access-profile::assigned',
  profileError: 'veripass-assign-access-profile::error',
});

export const ACTIVITY_PAGE = 10;

/** The section a hash names ("#security"), or the overview when it names none. */
export function sectionOfHash(hash = '') {
  const key = String(hash || '').replace(/^#/, '');

  return SECTION_KEYS.includes(key) ? key : USER_SECTIONS.overview;
}

/** How the account answered: ready with its record, not there, not allowed, or failed. */
export function readAccount(answer) {
  const items = itemsOf(answer);

  if (items) {
    return items[0] ? { state: LOAD_STATES.ready, account: items[0] } : { state: LOAD_STATES.missing, account: null };
  }

  return { state: isRefused(answer) ? LOAD_STATES.refused : LOAD_STATES.failed, account: null };
}

/** Whether the account shown is the one of the person who looks. */
export const isOwnAccount = (account, personIds = []) =>
  Boolean(account) && [account.id, account.identity].some((id) => id && personIds.includes(id));

const textOf = (value) => (value === null || value === undefined ? '' : String(value));

/** The cards of the profile and the fields each one edits. */
export const PROFILE_CARDS = Object.freeze({
  name: ['first_name', 'last_name', 'display_name', 'username'],
  contact: ['primary_email_address', 'primary_phone_number'],
});
/** The fields of the profile only the service may write. */
export const PROFILE_LOCKED_FIELDS = Object.freeze(['primary_email_address']);
export const ADDRESS_FIELDS = Object.freeze(['country', 'region', 'city', 'postal_code', 'address_line_1', 'address_line_2']);
export const GENDERS = Object.freeze(['female', 'male', 'non_binary', 'undisclosed']);

const ONLY_DIAL_CODE = /^\+\d{1,4}$/;

/** A phone typed by a person as the object the service keeps. The country is kept while its dial code is. */
export function phoneOfText(text, previous = null) {
  const typed = textOf(text).trim();

  if (ONLY_DIAL_CODE.test(typed)) {
    return null;
  }

  const withCode = /^\+(\d{1,4})[\s-]+(.+)$/.exec(typed);
  const dialCode = withCode ? withCode[1] : textOf(previous?.country?.dial_code).replace(/^\+/, '');
  const number = (withCode ? withCode[2] : typed).replace(/\D/g, '');
  const isSameCountry = dialCode === textOf(previous?.country?.dial_code).replace(/^\+/, '');

  if (!number) {
    return null;
  }

  return {
    country: isSameCountry && previous?.country ? previous.country : { dial_code: dialCode },
    phone_number: number,
    international_phone_number: dialCode ? `+${dialCode}${number}` : number,
  };
}

/** The values of a card of the profile as its fields take them. */
export const profileDraftOf = (fields, profile = {}) =>
  Object.fromEntries(
    fields.map((field) => [field, field === 'primary_phone_number' ? phoneTextOf(profile?.[field]) : textOf(profile?.[field])]),
  );

/** What changed in a card of the profile, as the service takes it. Locked fields are never sent. */
export function profileChangesOf(fields, profile = {}, draft = {}) {
  const before = profileDraftOf(fields, profile);

  return Object.fromEntries(
    fields
      .filter((field) => !PROFILE_LOCKED_FIELDS.includes(field) && textOf(draft[field]).trim() !== before[field].trim())
      .map((field) => [
        field,
        field === 'primary_phone_number' ? phoneOfText(draft[field], profile?.[field]) : textOf(draft[field]).trim(),
      ]),
  );
}

const nationalityOf = (nationality) => ({
  code: textOf(nationality?.iso_code || nationality?.country_code || nationality?.code).toUpperCase(),
  name: textOf(nationality?.country_name || nationality?.name),
});

export const personalDraftOf = (information = {}) => ({
  birthdate: textOf(information?.birthdate).slice(0, 10),
  gender: textOf(information?.gender),
  principal_nationality: nationalityOf(information?.principal_nationality),
});

export function personalChangesOf(information = {}, draft = {}) {
  const before = personalDraftOf(information);
  const changes = {};

  ['birthdate', 'gender'].forEach((field) => {
    if (textOf(draft[field]).trim() !== before[field]) {
      changes[field] = textOf(draft[field]).trim();
    }
  });

  if (draft.principal_nationality?.code !== before.principal_nationality.code) {
    changes.principal_nationality = draft.principal_nationality?.code
      ? { iso_code: draft.principal_nationality.code, country_name: draft.principal_nationality.name }
      : {};
  }

  return changes;
}

export const addressDraftOf = (residence = {}) => ({
  ...Object.fromEntries(ADDRESS_FIELDS.map((field) => [field, textOf(residence?.[field])])),
  country_code: textOf(residence?.country_code).toUpperCase(),
});

export function addressChangesOf(residence = {}, draft = {}) {
  const before = addressDraftOf(residence);

  return Object.fromEntries(
    [...ADDRESS_FIELDS, 'country_code']
      .filter((field) => textOf(draft[field]).trim() !== before[field])
      .map((field) => [field, textOf(draft[field]).trim()]),
  );
}

/** The nine lists of the identity of an account, in the two groups the screen draws under its documents. */
export const CONTACT_GROUPS = Object.freeze([
  { key: 'contact', lists: ['email_addresses', 'phone_numbers', 'addresses'] },
  {
    key: 'online',
    lists: [
      'social_media_profiles',
      'personal_websites',
      'professional_portfolios',
      'web3_wallets',
      'gaming_usernames',
      'online_marketplace_usernames',
    ],
  },
]);
export const CONTACT_LISTS = Object.freeze(CONTACT_GROUPS.flatMap((group) => group.lists));

const ADDRESS_ORDER = ['address_line_1', 'address_line_2', 'city', 'region', 'postal_code', 'country'];

/** An entry of a list as one line: a text as it is, a phone as it is dialled, an address by its parts. */
export function entryTextOf(entry) {
  const value = entry && typeof entry === 'object' && 'entry' in entry ? entry.entry : entry;

  if (typeof value === 'string') {
    return value.trim();
  }

  if (!value || typeof value !== 'object') {
    return textOf(value);
  }

  const phone = phoneTextOf(value);

  if (phone) {
    return phone;
  }

  const address = ADDRESS_ORDER.map((field) => textOf(value[field]).trim()).filter(Boolean);

  return address.length ? address.join(', ') : JSON.stringify(value);
}

/** The entries of a list that say something, each with the place it has in the stored list. */
export const entriesOfList = (list = []) =>
  (Array.isArray(list) ? list : [])
    .map((entry, index) => ({ index, text: entryTextOf(entry), isPrimary: Boolean(entry?.is_primary) }))
    .filter((entry) => entry.text);

/** A list with one more entry. The first entry of a list is its primary one. */
export const listWithEntry = (list = [], text = '') => {
  const kept = Array.isArray(list) ? list.filter((entry) => entryTextOf(entry)) : [];

  return [...kept, { entry: text.trim(), is_primary: kept.length === 0 }];
};

export const listWithoutEntry = (list = [], index) => (Array.isArray(list) ? list.filter((entry, place) => place !== index) : []);

const userAgentOf = (event) =>
  textOf(event?.context?.user_agent || event?.extra?.user_agent || event?.context?.client?.user_agent || event?.device_id);

const countryCodeOf = (event) => {
  const location = event?.location;

  return typeof location === 'string' ? location : textOf(location?.country_code || location?.country || location?.iso_code);
};

/** The activity of an account as its table tells it, the most recent first. */
export function readActivity(events = [], { locale = 'en' } = {}) {
  return events
    .map((event) => {
      const device = deviceOf(userAgentOf(event));
      const code = countryCodeOf(event);

      return {
        id: event.id,
        what: textOf(event.title || event.activity || event.message).trim(),
        browser: device.browser,
        system: device.system,
        country: countryOf(code, locale) || (code.length > 2 ? code : ''),
        at: momentOf(event.created) || momentOf(event.timestamp),
      };
    })
    .sort((left, right) => (right.at || 0) - (left.at || 0));
}

/** The contracts of a person as their table tells them: the ones that wait for a signature first, then the most recent. */
export function readContracts(contracts = [], personIds = []) {
  return contracts
    .map((contract) => ({
      id: contract.id,
      name: textOf(contract.name || contract.title).trim(),
      organization: textOf(contract.organization_name).trim(),
      isPending: personIds.some((id) => canSign(contract, id)),
      isSigned: contract.status?.name === CONTRACT_STATUSES.signed,
      statusTitle: textOf(contract.status?.title || contract.status?.name),
      at: momentOf(contract.effective_from) || momentOf(contract.created),
    }))
    .sort((left, right) => Number(right.isPending) - Number(left.isPending) || (right.at || 0) - (left.at || 0));
}

/** Where a contract is signed: the page of the host, with the way back to this section. */
export const contractSignUrlOf = ({ signPath, contractId, returnPath }) =>
  `${String(signPath).replace(/\/+$/, '')}/${contractId}?return_path=${encodeURIComponent(returnPath)}`;

/** The two notices a person chooses, and where each is kept in the settings of the account. */
export const NOTICE_SETTINGS = Object.freeze([
  { key: 'product', bag: 'marketing_preferences', field: 'product_news' },
  { key: 'activity', bag: 'notification_preferences', field: 'activity' },
]);
export const ACCOUNT_LANGUAGES = Object.freeze(['es', 'en', 'zh']);

export const CREATE_FIELDS = Object.freeze(['document', 'firstName', 'lastName', 'email', 'phone']);
export const CREATE_ERRORS = Object.freeze({
  document: 'documentRequired',
  firstName: 'firstNameRequired',
  lastName: 'lastNameRequired',
  email: 'emailInvalid',
});
export const emptyCreateDraft = () => Object.fromEntries(CREATE_FIELDS.map((field) => [field, '']));

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** What is wrong with a person to create, by field. A person who already has an account only needs their document. */
export function createErrorsOf(draft = {}, { isExisting = false } = {}) {
  if (!textOf(draft.document).trim()) {
    return { document: CREATE_ERRORS.document };
  }

  if (isExisting) {
    return {};
  }

  return {
    ...(textOf(draft.firstName).trim() ? {} : { firstName: CREATE_ERRORS.firstName }),
    ...(textOf(draft.lastName).trim() ? {} : { lastName: CREATE_ERRORS.lastName }),
    ...(EMAIL_PATTERN.test(textOf(draft.email).trim()) ? {} : { email: CREATE_ERRORS.email }),
  };
}

/** One of a list chosen by a text, always the same for the same text. */
export function pickBySeed(list = [], seed = '') {
  const total = [...String(seed)].reduce((sum, character) => sum + character.charCodeAt(0), 0);

  return list.length ? list[total % list.length] : null;
}

/** The account the service is asked to create. It has no password: the person creates theirs from the email they get. */
export function createPayloadOf(draft, { profilePictures = [], coverImages = [] } = {}) {
  const document = textOf(draft.document).trim();
  const firstName = textOf(draft.firstName).trim();
  const lastName = textOf(draft.lastName).trim();
  const phone = phoneOfText(draft.phone);

  return {
    profile: {
      primary_national_id: { identification: document },
      first_name: firstName,
      last_name: lastName,
      display_name: `${firstName} ${lastName}`.trim(),
      primary_email_address: textOf(draft.email).trim().toLowerCase(),
      ...(phone ? { primary_phone_number: phone } : {}),
      profile_ui_settings: {
        profile_picture_url: pickBySeed(profilePictures, document)?.uri || '',
        cover_picture_url: pickBySeed(coverImages, document)?.uri || '',
      },
    },
    security: { require_password_reset: true },
  };
}

/**
 * A person as the quick view and the person card read them. Hosts hand an account (`{ id,
 * identity, profile }`) or the profile laid flat with the id of the account on it.
 */
export function personOf(entity) {
  const profile = entity?.profile || entity || {};

  return { id: textOf(entity?.id), identity: textOf(entity?.identity), profile, created: entity?.created || null };
}

export const PUBLIC_PROFILE_ORIGIN = 'https://me.veripass.com.co';

/**
 * The person's own page in their portal, or '' when it is not offered: the account is somebody else's, the host said no
 * (`personalPortalUrl=""`), or the host is that portal. Without a username, or when the host names a page of the
 * portal and not only its address, it is what the host says.
 */
export function personalPortalUrlOf({ url = PUBLIC_PROFILE_ORIGIN, isOwn = false, username = '', currentOrigin = '' } = {}) {
  if (!isOwn || !/^https?:\/\//i.test(url || '')) {
    return '';
  }

  const portal = new URL(url);
  if (portal.origin === currentOrigin) {
    return '';
  }

  return (portal.pathname === '/' && publicProfileUrlOf(username, portal.origin)) || url;
}

/** The public address of a person, by their username, or '' when they have none. */
export const publicProfileUrlOf = (username, origin = PUBLIC_PROFILE_ORIGIN) => {
  const handle = textOf(username).trim();

  return handle ? `${String(origin).replace(/\/+$/, '')}/${encodeURIComponent(handle)}` : '';
};

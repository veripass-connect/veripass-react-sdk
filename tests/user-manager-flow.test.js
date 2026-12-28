import { test } from 'node:test';
import assert from 'node:assert/strict';

import { METADATA_BAGS, METADATA_ERRORS } from '../src/components/user/user-management/manager/user-metadata-values.js';
import {
  ACCOUNT_LANGUAGES,
  ADDRESS_FIELDS,
  CONTACT_GROUPS,
  CONTACT_LISTS,
  CREATE_ERRORS,
  GENDERS,
  NAVIGATION_TARGETS,
  NOTICE_SETTINGS,
  PROFILE_CARDS,
  SECTION_GROUPS,
  SECTION_KEYS,
  USER_EVENTS,
  USER_SECTIONS,
  addressChangesOf,
  addressDraftOf,
  contractSignUrlOf,
  createErrorsOf,
  createPayloadOf,
  emptyCreateDraft,
  entriesOfList,
  entryTextOf,
  isOwnAccount,
  listWithEntry,
  listWithoutEntry,
  personOf,
  personalChangesOf,
  personalDraftOf,
  phoneOfText,
  pickBySeed,
  profileChangesOf,
  profileDraftOf,
  publicProfileUrlOf,
  readAccount,
  readActivity,
  readContracts,
  sectionOfHash,
  personalPortalUrlOf,
} from '../src/components/user/user-management/manager/user-manager-flow.js';
import { USER_MANAGER_COPY, userManagerCopyOf } from '../src/components/user/user-management/manager/user-manager.copy.js';
import { LOAD_STATES } from '../src/components/user/user-management/shared/people-flow.js';

const textsOf = (value) =>
  Object.values(value).flatMap((child) => (child && typeof child === 'object' ? textsOf(child) : [child]));
const ok = (result) => ({ success: true, status: 200, result });
const CHROME_MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const PROFILE = {
  first_name: 'Laura Marcela',
  last_name: 'Rojas Pineda',
  display_name: 'Laura Rojas',
  username: 'laura.rojas',
  primary_email_address: 'laura.rojas@acme.co',
  primary_phone_number: { country: { dial_code: '57', iso_code: 'CO' }, phone_number: '300 555 0142' },
};

test('the account keeps its twelve sections, by the keys hosts link to', () => {
  assert.deepEqual(SECTION_KEYS, [
    'overview',
    'profile',
    'identity',
    'information',
    'access-map',
    'security',
    'biometrics',
    'contracts',
    'sensitive-information',
    'logs',
    'metadata',
    'settings',
  ]);
  assert.deepEqual(Object.values(USER_SECTIONS).sort(), [...SECTION_KEYS].sort());
  assert.deepEqual(
    SECTION_GROUPS.map((group) => group.key),
    ['general', 'access', 'trust', 'system'],
  );
});

test('the hash of the address chooses the section; an unknown one is the overview', () => {
  assert.equal(sectionOfHash('#security'), 'security');
  assert.equal(sectionOfHash('contracts'), 'contracts');
  assert.equal(sectionOfHash('#sensitive-information'), 'sensitive-information');
  assert.equal(sectionOfHash('#nothing'), 'overview');
  assert.equal(sectionOfHash(''), 'overview');
  assert.equal(sectionOfHash(undefined), 'overview');
});

test('the events and the pages asked to the host keep their names', () => {
  assert.equal(USER_EVENTS.created, 'veripass-user-quick-standard::created');
  assert.equal(USER_EVENTS.createError, 'veripass-user-quick-standard::error');
  assert.equal(USER_EVENTS.profileAssigned, 'veripass-assign-access-profile::assigned');
  assert.equal(USER_EVENTS.profileError, 'veripass-assign-access-profile::error');
  assert.equal(USER_EVENTS.updated, 'veripass-user-manager::updated');
  assert.equal(USER_EVENTS.resetLinkSent, 'veripass-user-manager::reset-link-sent');
  assert.deepEqual(NAVIGATION_TARGETS, {
    devices: 'devices',
    organizations: 'organizations',
    contractSign: 'contract-sign',
    users: 'users',
    teams: 'teams',
    roles: 'roles',
    account: 'account',
    profileEdit: 'profile-edit',
  });
});

test('an account is read ready, missing, refused or failed', () => {
  assert.deepEqual(readAccount(ok({ items: [{ id: 'a' }] })), { state: LOAD_STATES.ready, account: { id: 'a' } });
  assert.equal(readAccount(ok({ items: [] })).state, LOAD_STATES.missing);
  assert.equal(readAccount({ success: false, status: 403 }).state, LOAD_STATES.refused);
  assert.equal(readAccount({ success: false, status: 500 }).state, LOAD_STATES.failed);
  assert.equal(readAccount(undefined).state, LOAD_STATES.failed);
});

test('an account is the own one when the session knows it by its id or its identity', () => {
  const account = { id: 'user-laura', identity: 'vp-laura' };

  assert.equal(isOwnAccount(account, ['vp-laura']), true);
  assert.equal(isOwnAccount(account, ['user-laura']), true);
  assert.equal(isOwnAccount(account, ['user-diego']), false);
  assert.equal(isOwnAccount(account, []), false);
  assert.equal(isOwnAccount(null, ['user-laura']), false);
  assert.equal(isOwnAccount({ id: '', identity: '' }, ['']), false);
});

test('a typed phone becomes the object the service keeps', () => {
  assert.deepEqual(phoneOfText('+57 301 555 0199'), {
    country: { dial_code: '57' },
    phone_number: '3015550199',
    international_phone_number: '+573015550199',
  });
  assert.deepEqual(phoneOfText('301 555 0199', PROFILE.primary_phone_number), {
    country: { dial_code: '57', iso_code: 'CO' },
    phone_number: '3015550199',
    international_phone_number: '+573015550199',
  });
  assert.deepEqual(phoneOfText('+1 929 588 6646', PROFILE.primary_phone_number).country, { dial_code: '1' });
  assert.equal(phoneOfText('3015550199').international_phone_number, '3015550199');
  assert.equal(phoneOfText('  '), null);
  assert.equal(phoneOfText('+57'), null);
});

test('a card of the profile sends only what changed, never the email', () => {
  const nameDraft = profileDraftOf(PROFILE_CARDS.name, PROFILE);
  const contactDraft = profileDraftOf(PROFILE_CARDS.contact, PROFILE);

  assert.deepEqual(nameDraft, {
    first_name: 'Laura Marcela',
    last_name: 'Rojas Pineda',
    display_name: 'Laura Rojas',
    username: 'laura.rojas',
  });
  assert.deepEqual(contactDraft, { primary_email_address: 'laura.rojas@acme.co', primary_phone_number: '+57 300 555 0142' });
  assert.deepEqual(profileChangesOf(PROFILE_CARDS.name, PROFILE, nameDraft), {});
  assert.deepEqual(profileChangesOf(PROFILE_CARDS.contact, PROFILE, contactDraft), {});
  assert.deepEqual(profileChangesOf(PROFILE_CARDS.name, PROFILE, { ...nameDraft, display_name: ' Laura M. Rojas ' }), {
    display_name: 'Laura M. Rojas',
  });
  assert.deepEqual(
    Object.keys(
      profileChangesOf(PROFILE_CARDS.contact, PROFILE, {
        primary_email_address: 'otra@acme.co',
        primary_phone_number: '+57 301 000 0000',
      }),
    ),
    ['primary_phone_number'],
  );
});

test('personal data and the address send only what changed', () => {
  const information = {
    birthdate: '1994-03-14T00:00:00.000Z',
    gender: 'female',
    principal_nationality: { iso_code: 'co', country_name: 'Colombia' },
    residence: { country: 'Colombia', country_code: 'co', city: 'Bogotá', address_line_1: 'Carrera 37a # 25b-74' },
  };
  const personal = personalDraftOf(information);
  const address = addressDraftOf(information.residence);

  assert.deepEqual(personal, {
    birthdate: '1994-03-14',
    gender: 'female',
    principal_nationality: { code: 'CO', name: 'Colombia' },
  });
  assert.deepEqual(personalChangesOf(information, personal), {});
  assert.deepEqual(
    personalChangesOf(information, { ...personal, gender: 'undisclosed', principal_nationality: { code: 'MX', name: 'México' } }),
    {
      gender: 'undisclosed',
      principal_nationality: { iso_code: 'MX', country_name: 'México' },
    },
  );
  assert.deepEqual(personalChangesOf(information, { ...personal, principal_nationality: null }), { principal_nationality: {} });
  assert.deepEqual(Object.keys(address), [...ADDRESS_FIELDS, 'country_code']);
  assert.equal(address.country_code, 'CO');
  assert.deepEqual(addressChangesOf(information.residence, address), {});
  assert.deepEqual(
    addressChangesOf(information.residence, { ...address, city: ' Medellín ', country: 'México', country_code: 'MX' }),
    {
      country: 'México',
      city: 'Medellín',
      country_code: 'MX',
    },
  );
  assert.ok(GENDERS.includes('female'));
});

test('the nine lists of the identity are in two groups, each exactly once', () => {
  assert.equal(CONTACT_GROUPS.length, 2);
  assert.equal(CONTACT_LISTS.length, 9);
  assert.equal(new Set(CONTACT_LISTS).size, 9);
});

test('an entry of a list is told as a text, whatever it holds', () => {
  assert.equal(entryTextOf({ entry: ' laura@rojas.co ' }), 'laura@rojas.co');
  assert.equal(entryTextOf('linkedin.com/in/laura'), 'linkedin.com/in/laura');
  assert.equal(entryTextOf({ entry: { country: { dial_code: '57' }, phone_number: '300 555 0142' } }), '+57 300 555 0142');
  assert.equal(
    entryTextOf({ entry: { address_line_1: 'Carrera 37a # 25b-74', city: 'Bogotá', country: 'Colombia' } }),
    'Carrera 37a # 25b-74, Bogotá, Colombia',
  );
  assert.equal(entryTextOf({ entry: { handle: 'laura' } }), '{"handle":"laura"}');
  assert.equal(entryTextOf(null), '');
});

test('entries are added and removed keeping the place of the others', () => {
  const list = [{ entry: 'a@acme.co', is_primary: true }, { entry: '' }, { entry: 'b@acme.co' }];

  assert.deepEqual(entriesOfList(list), [
    { index: 0, text: 'a@acme.co', isPrimary: true },
    { index: 2, text: 'b@acme.co', isPrimary: false },
  ]);
  assert.deepEqual(listWithEntry(list, ' c@acme.co '), [
    { entry: 'a@acme.co', is_primary: true },
    { entry: 'b@acme.co' },
    { entry: 'c@acme.co', is_primary: false },
  ]);
  assert.deepEqual(listWithEntry(undefined, 'a@acme.co'), [{ entry: 'a@acme.co', is_primary: true }]);
  assert.deepEqual(listWithoutEntry(list, 2), [{ entry: 'a@acme.co', is_primary: true }, { entry: '' }]);
  assert.deepEqual(listWithoutEntry(null, 0), []);
  assert.deepEqual(entriesOfList(null), []);
});

test('the activity is told the most recent first, with where it happened', () => {
  const early = new Date(2026, 11, 3, 8, 27).getTime();
  const late = new Date(2026, 11, 18, 9, 14).getTime();
  const activity = readActivity(
    [
      {
        id: 'ev-1',
        title: ' Cambió su contraseña ',
        context: { user_agent: CHROME_MAC },
        location: { country_code: 'CO' },
        created: { timestamp: early },
      },
      { id: 'ev-2', activity: 'Entró con passkey', extra: { user_agent: CHROME_MAC }, location: 'CO', created: late },
      { id: 'ev-3', message: 'Sin fecha' },
    ],
    { locale: 'es' },
  );

  assert.deepEqual(
    activity.map((event) => event.id),
    ['ev-2', 'ev-1', 'ev-3'],
  );
  assert.deepEqual(activity[1], {
    id: 'ev-1',
    what: 'Cambió su contraseña',
    browser: 'Chrome',
    system: 'macOS',
    country: 'Colombia',
    at: early,
  });
  assert.equal(activity[0].country, 'Colombia');
  assert.equal(activity[2].at, null);
  assert.equal(activity[2].country, '');
  assert.deepEqual(readActivity(), []);
});

test('the contracts that wait for the person come first', () => {
  const contracts = readContracts(
    [
      {
        id: 'c-1',
        name: 'Acuerdo.pdf',
        organization_name: 'Acme',
        status: { name: 'signed', title: 'Firmado' },
        effective_from: 200,
        signers: [{ identity: 'vp-laura', status: 'signed' }],
      },
      {
        id: 'c-2',
        title: 'Contrato.pdf',
        status: { name: 'pending_signature' },
        effective_from: 100,
        signers: [{ identity: 'vp-laura', status: 'pending' }],
      },
      {
        id: 'c-3',
        name: 'Ajeno.pdf',
        status: { name: 'pending_signature' },
        effective_from: 300,
        signers: [{ identity: 'vp-diego', status: 'pending' }],
      },
    ],
    ['user-laura', 'vp-laura'],
  );

  assert.deepEqual(
    contracts.map((contract) => [contract.id, contract.isPending, contract.isSigned]),
    [
      ['c-2', true, false],
      ['c-3', false, false],
      ['c-1', false, true],
    ],
  );
  assert.equal(contracts[0].name, 'Contrato.pdf');
  assert.equal(contracts[2].statusTitle, 'Firmado');
  assert.equal(contracts[2].organization, 'Acme');
});

test('a contract is signed in the page of the host, with the way back', () => {
  assert.equal(
    contractSignUrlOf({ signPath: '/contracts/sign/', contractId: 'c-2', returnPath: '/account?tab=1#contracts' }),
    '/contracts/sign/c-2?return_path=%2Faccount%3Ftab%3D1%23contracts',
  );
});

test('the preferences are kept where the settings of the account keep them', () => {
  assert.deepEqual(ACCOUNT_LANGUAGES, ['es', 'en', 'zh']);
  assert.deepEqual(
    NOTICE_SETTINGS.map((notice) => `${notice.bag}.${notice.field}`),
    ['marketing_preferences.product_news', 'notification_preferences.activity'],
  );
});

test('a person to create needs a document; a new one also names and an email', () => {
  assert.deepEqual(createErrorsOf(emptyCreateDraft()), { document: CREATE_ERRORS.document });
  assert.deepEqual(createErrorsOf({ ...emptyCreateDraft(), document: '1032456789' }), {
    firstName: CREATE_ERRORS.firstName,
    lastName: CREATE_ERRORS.lastName,
    email: CREATE_ERRORS.email,
  });
  assert.deepEqual(createErrorsOf({ ...emptyCreateDraft(), document: '1032456789' }, { isExisting: true }), {});
  assert.deepEqual(createErrorsOf({ document: '1', firstName: 'Marta', lastName: 'Cano', email: 'marta.cano@acme' }), {
    email: CREATE_ERRORS.email,
  });
  assert.deepEqual(createErrorsOf({ document: '1', firstName: 'Marta', lastName: 'Cano', email: ' marta.cano@acme.co ' }), {});
});

test('a new account is asked without a password and with pictures that do not change', () => {
  const pictures = [{ uri: 'a.png' }, { uri: 'b.png' }, { uri: 'c.png' }];
  const draft = {
    document: ' 1032456789 ',
    firstName: ' Marta ',
    lastName: 'Cano',
    email: ' Marta.Cano@Acme.co ',
    phone: '+57 301 555 0199',
  };
  const payload = createPayloadOf(draft, { profilePictures: pictures, coverImages: [] });

  assert.deepEqual(payload.security, { require_password_reset: true });
  assert.equal('password' in payload.profile, false);
  assert.deepEqual(payload.profile.primary_national_id, { identification: '1032456789' });
  assert.equal(payload.profile.display_name, 'Marta Cano');
  assert.equal(payload.profile.primary_email_address, 'marta.cano@acme.co');
  assert.equal(payload.profile.primary_phone_number.international_phone_number, '+573015550199');
  assert.equal(payload.profile.profile_ui_settings.cover_picture_url, '');
  assert.deepEqual(createPayloadOf(draft, { profilePictures: pictures }), createPayloadOf(draft, { profilePictures: pictures }));
  assert.ok(pictures.includes(pickBySeed(pictures, '1032456789')));
  assert.equal(pickBySeed([], 'x'), null);
  assert.equal('primary_phone_number' in createPayloadOf({ ...draft, phone: '' }).profile, false);
});

test('a person is read from an account or from a profile laid flat', () => {
  const account = { id: 'user-laura', identity: 'vp-laura', profile: PROFILE, created: { timestamp: 1 } };

  assert.deepEqual(personOf(account), { id: 'user-laura', identity: 'vp-laura', profile: PROFILE, created: { timestamp: 1 } });
  assert.equal(personOf({ id: 'user-laura', ...PROFILE }).profile.username, 'laura.rojas');
  assert.deepEqual(personOf(null), { id: '', identity: '', profile: {}, created: null });
});

test('the public address of a person is by their username', () => {
  assert.equal(publicProfileUrlOf('laura.rojas'), 'https://me.veripass.com.co/laura.rojas');
  assert.equal(publicProfileUrlOf(' laura rojas ', 'https://me.veripass.com/'), 'https://me.veripass.com/laura%20rojas');
  assert.equal(publicProfileUrlOf(''), '');
  assert.equal(publicProfileUrlOf(null), '');
});

test('the texts of the account name everything the flow can say, in both languages', () => {
  [USER_MANAGER_COPY.en, USER_MANAGER_COPY.es].forEach((copy) => {
    SECTION_KEYS.forEach((section) => assert.ok(copy.sections[section], section));
    SECTION_GROUPS.forEach((group) => assert.ok(copy.groups[group.key], group.key));
    CONTACT_GROUPS.forEach((group) => assert.ok(copy.identity.groups[group.key], group.key));
    CONTACT_LISTS.forEach((list) => assert.ok(copy.identity.lists[list], list));
    GENDERS.forEach((gender) => assert.ok(copy.information.genders[gender], gender));
    ACCOUNT_LANGUAGES.forEach((language) => assert.ok(copy.preferences.languages[language], language));
    NOTICE_SETTINGS.forEach((notice) =>
      assert.ok(copy.preferences[notice.key] && copy.preferences[`${notice.key}Text`], notice.key),
    );
    Object.values(CREATE_ERRORS).forEach((error) => assert.ok(copy.create[error], error));
    Object.values(METADATA_BAGS).forEach((bag) => assert.ok(copy.metadata.bags[bag] && copy.metadata.leads[bag], bag));
    Object.values(METADATA_ERRORS).forEach((error) => assert.ok(copy.metadata[error], error));
    assert.ok(textsOf(copy).every((text) => typeof text === 'string' && text.trim()));
    assert.ok(textsOf(copy).every((text) => !text.includes('·')));
  });
});

test('a placeholder never repeats the label of its field', () => {
  [USER_MANAGER_COPY.en, USER_MANAGER_COPY.es].forEach((copy) => {
    const pairs = [
      [copy.create.document, copy.create.documentPlaceholder],
      [copy.create.firstName, copy.create.firstNamePlaceholder],
      [copy.create.lastName, copy.create.lastNamePlaceholder],
      [copy.create.email, copy.create.emailPlaceholder],
      [copy.create.phone, copy.create.phonePlaceholder],
      [copy.metadata.name, copy.metadata.namePlaceholder],
      [copy.metadata.value, copy.metadata.valuePlaceholder],
      [copy.access.role.application, copy.access.role.applicationPlaceholder],
      [copy.access.role.project, copy.access.role.projectPlaceholder],
      [copy.access.role.role, copy.access.role.rolePlaceholder],
      [copy.access.profile.profile, copy.access.profile.profilePlaceholder],
      [copy.preferences.language, copy.preferences.languagePlaceholder],
    ];

    pairs.forEach(([label, placeholder]) => {
      assert.ok(placeholder);
      assert.notEqual(placeholder, label);
    });
  });
});

test('the texts of a locale take the replacements of the host, by a locale or by an object', () => {
  assert.equal(userManagerCopyOf({ locale: 'es' }), USER_MANAGER_COPY.es);
  assert.equal(userManagerCopyOf({ locale: 'es', copy: { shell: { back: 'Volver' } } }).shell.back, 'Volver');
  assert.equal(
    userManagerCopyOf({ locale: 'es', copy: { shell: { back: 'Volver' } } }).shell.navigation,
    USER_MANAGER_COPY.es.shell.navigation,
  );
  assert.equal(USER_MANAGER_COPY.es.shell.back, 'Volver a la lista');
});

test("a person's own portal is offered on their own account, and nowhere it makes no sense", () => {
  assert.equal(personalPortalUrlOf({ isOwn: true, currentOrigin: 'https://product.example' }), 'https://me.veripass.com.co');
  assert.equal(personalPortalUrlOf({ isOwn: true, username: 'laura.rojas' }), 'https://me.veripass.com.co/laura.rojas');
  assert.equal(
    personalPortalUrlOf({ url: 'https://portal.example/account', isOwn: true, username: 'laura.rojas' }),
    'https://portal.example/account',
  );
  assert.equal(personalPortalUrlOf({ isOwn: false, username: 'laura.rojas' }), '');
  assert.equal(personalPortalUrlOf({ url: '', isOwn: true }), '');
  assert.equal(personalPortalUrlOf({ url: 'javascript:alert(1)', isOwn: true }), '');
  assert.equal(personalPortalUrlOf({ isOwn: true, currentOrigin: 'https://me.veripass.com.co' }), '');
});

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { countriesOf, findCountry } from '../src/components/user/user-management/shared/people-countries.js';
import {
  AVATAR_HUES,
  LOAD_STATES,
  SAVE_OUTCOMES,
  VERIFICATION_LEVELS,
  avatarHueOf,
  momentOf,
  dateInputToMoment,
  documentEndOf,
  firstNameOf,
  foldText,
  isRefused,
  itemsOf,
  longDayOf,
  matchesText,
  momentTextOf,
  momentToDateInput,
  namesPhraseOf,
  personNameOf,
  phoneTextOf,
  pluralOf,
  readItems,
  readSave,
  sessionOrganizationOf,
  sessionPersonIdsOf,
  shortDayOf,
  verificationOf,
} from '../src/components/user/user-management/shared/people-flow.js';

const NOW = new Date(2026, 11, 18, 15, 0, 0).getTime();
const ok = (result) => ({ success: true, status: 200, result });
const failed = (status) => ({ success: false, status, result: null });

test('a list answer is its items, never an empty list by mistake', () => {
  assert.deepEqual(itemsOf(ok({ items: [1, 2] })), [1, 2]);
  assert.equal(itemsOf(ok({})), null);
  assert.equal(itemsOf(failed(500)), null);
  assert.equal(itemsOf(undefined), null);
});

test('a list ends ready, refused or failed', () => {
  assert.deepEqual(readItems(ok({ items: [] })), { state: LOAD_STATES.ready, items: [] });
  assert.equal(readItems(failed(403)).state, LOAD_STATES.refused);
  assert.equal(readItems(failed(500)).state, LOAD_STATES.failed);
  assert.equal(readItems(null).state, LOAD_STATES.failed);
  assert.equal(isRefused(failed(403)), true);
  assert.equal(isRefused(ok({})), false);
});

test('a change ends done, refused, cancelled or failed', () => {
  assert.equal(readSave(ok({ id: 'a' })).outcome, SAVE_OUTCOMES.done);
  assert.deepEqual(readSave(ok({ id: 'a' })).result, { id: 'a' });
  assert.equal(readSave(failed(403)).outcome, SAVE_OUTCOMES.refused);
  assert.equal(readSave(failed(500)).outcome, SAVE_OUTCOMES.failed);
  assert.equal(readSave({ isCancelled: true }).outcome, SAVE_OUTCOMES.cancelled);
  assert.equal(readSave(undefined).outcome, SAVE_OUTCOMES.failed);
});

test('a person is called by the visible name, then names, username and email', () => {
  assert.equal(personNameOf({ display_name: ' Laura Rojas ', first_name: 'Laura Marcela' }), 'Laura Rojas');
  assert.equal(personNameOf({ first_name: 'Laura', last_name: 'Rojas' }), 'Laura Rojas');
  assert.equal(personNameOf({ username: 'laura.rojas' }), 'laura.rojas');
  assert.equal(personNameOf({ primary_email_address: 'laura@acme.co' }), 'laura@acme.co');
  assert.equal(personNameOf({}), '');
  assert.equal(personNameOf(undefined), '');
  assert.equal(firstNameOf({ first_name: 'Diego', display_name: 'D. Mora' }), 'Diego');
  assert.equal(firstNameOf({ display_name: 'Diego Mora' }), 'Diego');
});

test('the colour of a person without a picture is always the same', () => {
  assert.equal(avatarHueOf('user-laura'), avatarHueOf('user-laura'));
  assert.ok(AVATAR_HUES.includes(avatarHueOf('user-laura')));
  assert.equal(avatarHueOf('user-laura', []), '');
});

test('a phone is told as it is dialled', () => {
  assert.equal(phoneTextOf({ country: { dial_code: '57' }, phone_number: '300 555 0142' }), '+57 300 555 0142');
  assert.equal(phoneTextOf({ country: { dial_code: '+1' }, phone_number: '9295886646' }), '+1 9295886646');
  assert.equal(phoneTextOf({ international_phone_number: '+573005550142' }), '+573005550142');
  assert.equal(phoneTextOf(' +57 300 '), '+57 300');
  assert.equal(phoneTextOf(null), '');
});

test('only the end of a document is shown', () => {
  assert.equal(documentEndOf({ identification: '1020 456 789' }), '6789');
  assert.equal(documentEndOf({ identification: 80123456 }), '3456');
  assert.equal(documentEndOf(null), '');
});

test('only the service decides that a person is verified', () => {
  assert.equal(verificationOf({ is_verified: true }), VERIFICATION_LEVELS.verified);
  assert.equal(
    verificationOf({ is_verified: 'true', primary_national_id: { identification: '123456' } }),
    VERIFICATION_LEVELS.identified,
  );
  assert.equal(verificationOf({ primary_national_id: { identification: '' } }), VERIFICATION_LEVELS.none);
  assert.equal(verificationOf(), VERIFICATION_LEVELS.none);
});

test('days and moments are told in the language of the screen', () => {
  const day = new Date(2026, 11, 3, 8, 27).getTime();

  assert.equal(shortDayOf(day, 'es'), '3 dic 2026');
  assert.equal(shortDayOf({ timestamp: day }, 'en'), 'Dec 3, 2026');
  assert.equal(shortDayOf(null, 'es'), '');
  assert.equal(longDayOf(day, 'es'), '3 de diciembre de 2026');
  assert.deepEqual(momentTextOf(day, { now: NOW, locale: 'es' }), { isToday: false, hour: '8:27', day: '3 dic 2026' });
  assert.equal(momentTextOf(NOW - 60 * 60 * 1000, { now: NOW, locale: 'es' }).isToday, true);
  assert.equal(momentTextOf(undefined), null);
});

test('a date field and a moment turn into each other', () => {
  const moment = dateInputToMoment('2026-12-18');

  assert.equal(momentToDateInput(moment), '2026-12-18');
  assert.equal(dateInputToMoment('18/12/2026'), null);
  assert.equal(dateInputToMoment(''), null);
  assert.equal(momentToDateInput(null), '');
});

test('a search ignores accents and case', () => {
  assert.equal(foldText('  Jurídica '), 'juridica');
  assert.equal(matchesText(['Julián Vargas', 'julian@acme.co'], 'JULIAN'), true);
  assert.equal(matchesText(['Finanzas'], 'oper'), false);
  assert.equal(matchesText(['Finanzas'], ''), true);
});

test('counts and lists of names are said as a sentence', () => {
  const texts = { none: 'none', one: 'one', many: 'many' };

  assert.equal(pluralOf(0, texts), 'none');
  assert.equal(pluralOf(1, texts), 'one');
  assert.equal(pluralOf(7, texts), 'many');
  assert.equal(namesPhraseOf(['Finanzas', ' Operaciones ', ''], 'es'), 'Finanzas y Operaciones');
  assert.equal(namesPhraseOf(['Finance', 'Operations', 'Legal'], 'en'), 'Finance, Operations, and Legal');
  assert.equal(namesPhraseOf([], 'es'), '');
});

test('the session tells its organization and the ids of its person', () => {
  const user = {
    identity: 'vp-laura',
    id: 'user-laura',
    payload: { id: 'user-laura', organization_id: 'org-other' },
    memberships: {
      active: { organization_id: 'org-acme' },
      items: [{ organization_id: 'org-acme', context: { organization: { profile: { display_name: 'Acme S.A.S.' } } } }],
    },
  };

  assert.deepEqual(sessionOrganizationOf(user), { id: 'org-acme', name: 'Acme S.A.S.' });
  assert.deepEqual(sessionOrganizationOf({ payload: { organization_id: 'org-x' } }), { id: 'org-x', name: '' });
  assert.deepEqual(sessionOrganizationOf(null), { id: '', name: '' });
  assert.deepEqual(sessionPersonIdsOf(user), ['vp-laura', 'user-laura', 'user-laura']);
  assert.deepEqual(sessionPersonIdsOf(null), []);
});

test('countries are offered by name in the language of the screen', () => {
  const spanish = countriesOf('es');
  const english = countriesOf('en-US');

  assert.equal(spanish.length, 249);
  assert.equal(new Set(spanish.map((country) => country.code)).size, 249);
  assert.equal(spanish.find((country) => country.code === 'CO').name, 'Colombia');
  assert.equal(spanish.find((country) => country.code === 'US').name, 'Estados Unidos');
  assert.equal(english.find((country) => country.code === 'US').name, 'United States');
  assert.deepEqual(findCountry(spanish, { code: 'co' }), { code: 'CO', name: 'Colombia' });
  assert.deepEqual(findCountry(spanish, { name: 'Colombia' }), { code: 'CO', name: 'Colombia' });
  assert.deepEqual(findCountry(spanish, { code: '', name: 'Gran Colombia' }), { code: '', name: 'Gran Colombia' });
  assert.equal(findCountry(spanish, {}), null);
});

test('a moment kept as digits in a text is read like a number', () => {
  assert.equal(momentOf({ timestamp: '1798425862488' }), 1798425862488);
  assert.equal(momentOf({ timestamp: 1798425862488 }), 1798425862488);
  assert.equal(momentOf('2026-12-27T00:00:00.000Z'), Date.parse('2026-12-27T00:00:00.000Z'));
  assert.equal(momentOf({}), null);
  assert.equal(momentOf(null), null);
});

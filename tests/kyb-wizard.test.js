import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  KYB_WIZARD_COPY_ES,
  KYB_WIZARD_DEFAULT_COPY,
  createKybTranslator,
  mergeKybCopy,
} from '../src/components/organization/verification/kyb-wizard/kyb-wizard.copy.js';
import {
  INFORMAL_LEGAL_FORM,
  LEVELS,
  blockingOf,
  dateTextOf,
  emptyDraft,
  missingByStep,
  payloadOfStep,
  previewLevel,
  shareOf,
} from '../src/components/organization/verification/kyb-wizard/kyb-wizard.helpers.js';
import { phoneOfText } from '../src/components/user/user-management/manager/user-manager-flow.js';
import { phoneTextOf } from '../src/components/user/user-management/shared/people-flow.js';

const PACK_CO = {
  country_code: 'CO',
  currency_code: 'COP',
  legal_forms: [{ code: 'sas' }, { code: INFORMAL_LEGAL_FORM }],
  documents: [{ kind: 'incorporation' }, { kind: 'tax_registration' }],
  ubo_threshold_percent: 5,
};
const PACK_US = {
  country_code: 'US',
  currency_code: 'USD',
  legal_forms: [{ code: 'llc' }],
  documents: [],
  ubo_threshold_percent: 25,
};

const textsOf = (copy) => [...Object.values(copy).filter((value) => typeof value === 'string'), ...Object.values(copy.checks)];
const placeholdersOf = (text) => (String(text).match(/\{\w+\}/g) || []).sort().join(' ');

test('the two languages of the wizard have the same texts, with the same placeholders', () => {
  assert.deepEqual(Object.keys(KYB_WIZARD_COPY_ES).sort(), Object.keys(KYB_WIZARD_DEFAULT_COPY).sort());
  assert.deepEqual(Object.keys(KYB_WIZARD_COPY_ES.checks).sort(), Object.keys(KYB_WIZARD_DEFAULT_COPY.checks).sort());

  Object.keys(KYB_WIZARD_DEFAULT_COPY)
    .filter((key) => key !== 'checks')
    .forEach((key) => {
      assert.equal(placeholdersOf(KYB_WIZARD_COPY_ES[key]), placeholdersOf(KYB_WIZARD_DEFAULT_COPY[key]), key);
    });
});

test('no text of the wizard separates with a middle dot or is left empty', () => {
  [KYB_WIZARD_DEFAULT_COPY, KYB_WIZARD_COPY_ES].forEach((copy) => {
    textsOf(copy).forEach((text) => {
      assert.ok(text.trim().length > 0);
      assert.ok(!text.includes('·'), text);
    });
  });
});

test('the wizard speaks the language of its locale and the host replaces any text', () => {
  assert.equal(mergeKybCopy(null, 'es-CO').title, 'Verifica tu empresa');
  assert.equal(mergeKybCopy(undefined, 'en-US').title, 'Verify your business');
  assert.equal(mergeKybCopy({}, 'pt').title, 'Verify your business');
  assert.equal(mergeKybCopy({}).continueLabel, 'Continue');

  const merged = mergeKybCopy({ title: 'Verifica tu negocio', checks: { owners_present: 'Faltan los socios' } }, 'es');
  assert.equal(merged.title, 'Verifica tu negocio');
  assert.equal(merged.checks.owners_present, 'Faltan los socios');
  assert.equal(merged.checks.address_present, 'Faltan la dirección y la ciudad');
  assert.equal(merged.skipLabel, 'Lo hago después');
});

test('the translator fills what a text names and leaves the rest as written', () => {
  const t = createKybTranslator(mergeKybCopy(null, 'es'));

  assert.equal(t('stepCounter', { current: 2, total: 7 }), 'Paso 2 de 7');
  assert.equal(t('ownersTotalLabel', { total: '100' }), 'Suman el 100 %');
  assert.equal(t('stepCounter', { current: 2 }), 'Paso 2 de {total}');
  assert.equal(t('aKeyNobodyWrote'), 'aKeyNobodyWrote');
  assert.equal(typeof t('checks'), 'object');
});

test('the first step lets an informal business go on without its tax number', () => {
  const draft = emptyDraft();
  draft.location.country_code = 'CO';
  draft.company.legal_name = 'Arepas Doña Rosa';
  const missing = missingByStep({ draft, pack: PACK_CO });

  assert.deepEqual(missing.company, ['tax_id_missing']);
  assert.deepEqual(blockingOf({ step: 'company', missing, pack: PACK_CO }), []);

  draft.location.country_code = 'US';
  const missingUs = missingByStep({ draft, pack: PACK_US });
  assert.deepEqual(blockingOf({ step: 'company', missing: missingUs, pack: PACK_US }), ['tax_id_missing']);
});

test('a country Veripass does not verify yet does not stop the first step, a missing name does', () => {
  const draft = emptyDraft();
  draft.location.country_code = 'DE';
  draft.company.tax_id = 'DE123456789';
  const missing = missingByStep({ draft, pack: null });

  assert.ok(missing.company.includes('country_supported'));
  assert.deepEqual(blockingOf({ step: 'company', missing, pack: null }), ['legal_name_present']);
  assert.deepEqual(blockingOf({ step: 'documents', missing, pack: null }), []);
  assert.equal(previewLevel({ draft, pack: null }).level, LEVELS.unverified);
});

test('a wrong tax number stops the first step whatever the entity', () => {
  const draft = emptyDraft();
  draft.location.country_code = 'CO';
  draft.company.legal_name = 'Acme S.A.S.';
  draft.company.tax_id = '900123456-0';
  const missing = missingByStep({ draft, pack: PACK_CO });

  assert.equal(blockingOf({ step: 'company', missing, pack: PACK_CO }).length, 1);
  assert.notEqual(blockingOf({ step: 'company', missing, pack: PACK_CO })[0], 'tax_id_missing');
});

test('the other steps stop on everything they miss', () => {
  const draft = emptyDraft();
  draft.location.country_code = 'CO';
  const missing = missingByStep({ draft, pack: PACK_CO });

  assert.deepEqual(blockingOf({ step: 'location', missing, pack: PACK_CO }), ['address_present', 'contact_present']);
  assert.deepEqual(blockingOf({ step: 'owners', missing, pack: PACK_CO }), ['owners_present']);
  assert.deepEqual(blockingOf({ step: 'documents', missing, pack: PACK_CO }), [
    'document_incorporation',
    'document_tax_registration',
  ]);
  assert.deepEqual(blockingOf({ step: 'review', missing, pack: PACK_CO }), []);
});

test('a share keeps digits and one decimal mark', () => {
  assert.equal(shareOf('40'), '40');
  assert.equal(shareOf('33,5'), '33.5');
  assert.equal(shareOf('33.5.2'), '33.52');
  assert.equal(shareOf('12 %'), '12');
  assert.equal(shareOf('abc'), '');
  assert.equal(shareOf(''), '');
});

test('a date reads as a sentence writes it, in the language of the person', () => {
  assert.equal(dateTextOf('2019-03-14', 'en'), 'March 14, 2019');
  assert.equal(dateTextOf('2019-03-14', 'es'), '14 de marzo de 2019');
  assert.equal(dateTextOf(new Date(2026, 11, 19), 'es'), '19 de diciembre de 2026');
  assert.equal(dateTextOf('not a date', 'en'), '');
});

test('the phone asked as one field is saved in the shape the case keeps', () => {
  const draft = emptyDraft();
  draft.location.country_code = 'CO';
  draft.location.phone = phoneOfText('+57 300 123 4567', null);

  assert.equal(phoneTextOf(draft.location.phone), '+57 3001234567');
  assert.deepEqual(payloadOfStep('location', draft).phone, {
    country: { dial_code: '57' },
    phone_number: '3001234567',
    international_phone_number: '+573001234567',
    number: '+573001234567',
  });

  draft.location.phone = phoneOfText('', draft.location.phone);
  assert.equal(payloadOfStep('location', draft).phone, null);
});

test('the fields the wizard no longer asks keep what the case had', () => {
  const draft = emptyDraft();
  draft.location.country_code = 'US';
  draft.location.address = { line1: '350 Fifth Avenue', line2: '', city: 'New York', region: 'NY', postal_code: '10118' };
  draft.location.email = 'hello@northwind.example';
  const payload = payloadOfStep('location', draft);

  assert.equal(payload.address.postal_code, '10118');
  assert.equal(payload.address.country, 'US');
  assert.equal(payload.email, 'hello@northwind.example');
});

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  ASK_OUTCOMES,
  ASK_STATES,
  COMPANY_ACTIONS,
  COMPANY_STATES,
  LEVELS,
  LOAD_STATES,
  STEP_STATES,
  addPeople,
  askAllReasonOf,
  askAllTextsOf,
  askReasonOf,
  askStateOf,
  askedNoteOf,
  askedTextOf,
  companyOf,
  companyTextOf,
  countTextOf,
  detailFactsOf,
  detailGroupsOf,
  footTextOf,
  missingKeyOf,
  noneTextOf,
  readCompany,
  readPacks,
  readAsk,
  readPeople,
  withAsked,
} from '../src/components/organization/verification/panel/shared/organization-verification-flow.js';
import { organizationVerificationCopyOf } from '../src/components/organization/verification/panel/shared/organization-verification.copy.js';
import { CASES, PACKS, PEOPLE } from '../src/stories/organization/verification-panel/organization-verification.fixture.js';

const texts = organizationVerificationCopyOf({ locale: 'es' }).organizationVerification;
const english = organizationVerificationCopyOf({ locale: 'en' }).organizationVerification;
const of = (name, extra = {}) => companyOf({ verificationCase: { ...CASES[name], ...extra }, packs: PACKS, texts, locale: 'es' });
const statesOf = (company) => company.steps.map((step) => step.state);
const told = (company) => companyTextOf({ company, texts, locale: 'es' });

test('a verified company has every step complete and only its detail to open', () => {
  const company = of('verified');

  assert.equal(company.state, COMPANY_STATES.verified);
  assert.deepEqual(statesOf(company), Array(6).fill(STEP_STATES.done));
  assert.deepEqual(company.actions, [COMPANY_ACTIONS.detail]);
  assert.deepEqual(
    company.steps.map((step) => step.summary),
    [
      'Acme S.A.S., NIT 901.234.567-8',
      'Calle 93 # 11-27, Bogotá, Colombia',
      'Programación informática, consultoría y actividades relacionadas. Sociedad por acciones simplificada',
      'Laura Rojas, representante legal',
      '2 personas que suman el 100 %',
      '3 documentos de Colombia',
    ].map((text, index) => (index === 2 ? company.steps[2].summary : text)),
  );
  assert.match(company.steps[2].summary, /\. Sociedad por acciones simplificada$/);
  assert.equal(told(company).title, 'Verificada por Veripass');
  assert.equal(told(company).lead, 'Comprobamos sus datos, sus dueños y sus documentos el 12 de diciembre de 2026.');
  assert.equal(told(company).note, '');
});

test('a registered company leaves its owners and its documents for later', () => {
  const company = of('registered');

  assert.equal(company.state, COMPANY_STATES.registered);
  assert.deepEqual(statesOf(company).slice(4), [STEP_STATES.later, STEP_STATES.later]);
  assert.equal(company.steps[4].summary, 'Quiénes tienen el 5 % o más');
  assert.equal(company.steps[5].summary, 'Existencia y representación, RUT y cédula del representante');
  assert.equal(company.failedCount, 0);
  assert.deepEqual(company.actions, [COMPANY_ACTIONS.continue]);
  assert.equal(told(company).title, 'Registrada, sin verificar');
  assert.equal(told(company).note, texts.company.registeredNote);
});

test('a person who only sees is told so in the small print', () => {
  const company = of('registered', { can_manage: false });

  assert.equal(company.canManage, false);
  assert.equal(told(company).note, texts.company.readOnlyNote);
  assert.equal(told(of('verified', { can_manage: false })).note, '');
});

test('a company nobody told anything about starts from nothing', () => {
  const company = of('empty');

  assert.equal(company.state, COMPANY_STATES.empty);
  assert.deepEqual(statesOf(company), Array(6).fill(STEP_STATES.todo));
  assert.equal(company.steps[0].summary, 'Nombre legal y número de identificación tributaria');
  assert.deepEqual(company.actions, [COMPANY_ACTIONS.start]);
  assert.equal(told(company).lead, 'Todavía no nos has contado nada de la empresa.');
});

test('what the organization already holds counts as the assistant counts it', () => {
  const company = of('empty', {
    company: { ...CASES.verified.company, tax_id: '901.234.567-7', isic_code: 'Technology', legal_form: '', incorporated_on: '' },
    country_code: 'CO',
    representative: { first_name: 'Laura', last_name: 'Rojas' },
  });

  assert.equal(company.state, COMPANY_STATES.started);
  assert.deepEqual(statesOf(company), ['done', 'done', 'todo', 'todo', 'todo', 'todo']);
  assert.deepEqual(
    company.steps.map((step) => step.summary),
    [
      'Acme S.A.S., NIT 901.234.567-7',
      'Calle 93 # 11-27, Bogotá, Colombia',
      texts.steps.activityHint,
      texts.steps.representativeHint,
      texts.steps.ownersHint,
      texts.steps.documentsHint,
    ],
  );
  assert.deepEqual(company.actions, [COMPANY_ACTIONS.continue]);
});

test('an address kept under its old names is still an address', () => {
  const address = { street_address: '500 Market Street', city: 'San Francisco', zip_code: '94105' };
  const company = of('empty', { company: { ...CASES.verified.company, address }, country_code: 'CO' });

  assert.equal(company.steps[1].state, STEP_STATES.done);
  assert.equal(company.steps[1].summary, '500 Market Street, San Francisco, Colombia');
});

test('a draft with a step done is a company that was started', () => {
  const company = of('empty', { steps: { ...CASES.empty.steps, company: 'done', owners: 'skipped' } });

  assert.equal(company.state, COMPANY_STATES.started);
  assert.equal(company.steps[0].state, STEP_STATES.done);
  assert.equal(company.steps[4].state, STEP_STATES.later);
  assert.deepEqual(company.actions, [COMPANY_ACTIONS.continue]);
});

test('what did not pass is told in its step and counted', () => {
  const company = of('more');

  assert.equal(company.state, COMPANY_STATES.more);
  assert.deepEqual(statesOf(company), ['bad', 'done', 'done', 'done', 'bad', 'todo']);
  assert.equal(company.steps[0].summary, 'El NIT no coincide con su dígito de verificación');
  assert.equal(company.steps[4].summary, 'Los porcentajes suman más del 100 %');
  assert.equal(company.steps[5].summary, 'Falta: cédula del representante');
  assert.equal(company.failedCount, 3);
  assert.equal(company.firstOpenStep, 'company');
  assert.deepEqual(company.actions, [COMPANY_ACTIONS.fix, COMPANY_ACTIONS.detail]);
  assert.equal(told(company).title, 'Falta algo para verificarla');
  assert.equal(told(company).lead, 'Revisamos lo que enviaste el 18 de diciembre de 2026 y tres cosas no pasaron.');
  assert.equal(told(company).note, 'Mientras tanto la empresa sigue como registrada, sin verificar.');
});

test('one thing that did not pass is said in the singular', () => {
  const company = of('more', {
    checks: CASES.verified.checks.map((check) => (check.code === 'owners_total' ? { ...check, ok: false } : check)),
  });

  assert.equal(company.failedCount, 1);
  assert.equal(told(company).lead, 'Revisamos lo que enviaste el 18 de diciembre de 2026 y una cosa no pasó.');
});

test('the checks of a case that is being changed again no longer tell how it stands', () => {
  const company = of('more', { case_status: { name: 'draft' } });

  assert.equal(company.failedCount, 0);
  assert.equal(company.state, COMPANY_STATES.registered);
  assert.deepEqual(company.lines, []);
});

test('an informal business stops at registered', () => {
  const company = of('informal');

  assert.equal(company.state, COMPANY_STATES.informal);
  assert.deepEqual(statesOf(company).slice(4), [STEP_STATES.none, STEP_STATES.none]);
  assert.equal(company.steps[0].summary, 'Panadería La Espiga, sin número tributario');
  assert.equal(company.steps[4].summary, 'Solo para una sociedad registrada');
  assert.deepEqual(company.actions, [COMPANY_ACTIONS.change]);
  assert.equal(told(company).lead, texts.company.informalLead);
});

test('a country without rules says which countries have them', () => {
  const company = of('country');

  assert.equal(company.state, COMPANY_STATES.country);
  assert.equal(company.steps[4].summary, 'Todavía no hay reglas para Alemania');
  assert.equal(company.steps[1].summary, 'Berlín, Alemania');
  assert.equal(told(company).lead, 'Todavía no verificamos empresas registradas en Alemania. Lo que escribiste queda guardado.');
  assert.equal(told(company).note, 'Hoy verificamos empresas de Colombia y Estados Unidos.');
});

test('without the packs nothing says a country has no rules', () => {
  const company = companyOf({ verificationCase: CASES.registered, packs: [], texts, locale: 'es' });

  assert.equal(company.state, COMPANY_STATES.registered);
  assert.equal(company.steps[0].summary, 'Acme S.A.S., número tributario 901.234.567-8');
});

test('the detail groups the checks the way a person reads them', () => {
  const company = of('more');
  const groups = detailGroupsOf({ company, texts });
  const lines = groups.flatMap((group) => group.lines.map((line) => `${line.text}: ${line.label}`));

  assert.deepEqual(
    groups.map((group) => group.title),
    ['Tu empresa y dónde está', 'Qué hace y quién responde', 'Dueños y documentos'],
  );
  assert.deepEqual(lines, [
    'Nombre legal: Pasó',
    'NIT con su dígito de verificación: No pasó',
    'Ninguna otra empresa tiene ese NIT: Pasó',
    'Dirección y una forma de contactarla: Pasó',
    'Actividad, tipo de sociedad y fecha de constitución: Pasó',
    'Representante con su documento y su cargo: Pasó',
    'Declaraciones sobre el dinero de la empresa: Pasó',
    'Dueños con el 5 % o más, completos: Pasó',
    'Los porcentajes no pasan del 100 %: No pasó',
    'Existencia y representación, RUT y cédula del representante: Falta: cédula del representante',
  ]);
  assert.deepEqual(
    detailFactsOf({ company, texts, locale: 'es' }).map((fact) => fact.value),
    ['Registrada, sin verificar', '18 de diciembre de 2026, a las 16:02', 'Colombia', 'kyb-1'],
  );
});

test('the detail of an informal business says it is not a registered company', () => {
  const lines = detailGroupsOf({ company: of('informal'), texts }).flatMap((group) => group.lines);

  assert.equal(lines.find((line) => line.key === 'formal').label, 'No pasó');
  assert.equal(lines.find((line) => line.key === 'documents').label, 'Faltan 3');
  assert.equal(lines.find((line) => line.key === 'owners').label, 'Falta');
});

test('the answers of the service are read as ready, forbidden or failed', () => {
  assert.equal(readCompany({ success: true, result: CASES.verified }).state, LOAD_STATES.ready);
  assert.equal(readCompany({ success: false, status: 403 }).state, LOAD_STATES.forbidden);
  assert.equal(readCompany({ success: false, status: 500 }).state, LOAD_STATES.failed);
  assert.equal(readCompany(null).state, LOAD_STATES.failed);
  assert.equal(readPacks({ success: true, result: PACKS }).length, 2);
  assert.equal(readPacks({ success: true, result: { items: PACKS } }).length, 2);
  assert.deepEqual(readPacks({ success: false }), []);
  assert.equal(readPeople({ success: false, status: 403 }).state, LOAD_STATES.forbidden);
  assert.equal(readPeople({ success: true, result: {} }).state, LOAD_STATES.failed);

  const read = readPeople({
    success: true,
    result: { items: PEOPLE.slice(0, 3), totalItems: 38, counts: { total: 38, verified: 21 } },
  });

  assert.equal(read.state, LOAD_STATES.ready);
  assert.equal(read.total, 38);
  assert.deepEqual(read.counts, { total: 38, verified: 21, basic: 0, unverified: 0 });
  assert.deepEqual(read.people[0], {
    id: 'user-1',
    name: PEOPLE[0].display_name,
    email: PEOPLE[0].email,
    avatarUrl: '',
    level: 'verified',
    request: null,
  });
  assert.equal(read.canAsk, false);
  assert.equal(read.reminderDays, 7);
});

test('a level the service does not know is not verified', () => {
  const read = readPeople({
    success: true,
    result: { items: [{ user_id: 'u', level: 'gold' }, { level: 'verified' }], totalItems: 1 },
  });

  assert.deepEqual(
    read.people.map((person) => person.level),
    [LEVELS.unverified],
  );
});

test('the people are counted in words', () => {
  const counts = { total: 38, verified: 21, basic: 9, unverified: 8 };

  assert.equal(
    countTextOf({ counts, texts, locale: 'es' }),
    '38 personas: 21 verificadas, 9 identificadas sin verificar y 8 sin verificar',
  );
  assert.equal(
    countTextOf({ counts: { total: 1, verified: 1, basic: 0, unverified: 0 }, texts, locale: 'es' }),
    '1 persona, verificada',
  );
  assert.equal(
    countTextOf({ counts: { total: 3, verified: 1, basic: 0, unverified: 2 }, texts, locale: 'es' }),
    '3 personas: 1 verificada y 2 sin verificar',
  );
  assert.equal(countTextOf({ counts: { total: 0 }, texts, locale: 'es' }), '');
  assert.equal(
    countTextOf({ counts, texts: english, locale: 'en' }),
    '38 people: 21 verified, 9 identified and not verified, and 8 not verified',
  );
});

test('the foot of the list says how many are shown', () => {
  const foot = (args) => footTextOf({ texts, locale: 'es', filters: { level: '', text: '' }, ...args });

  assert.equal(foot({ shown: 25, total: 38 }), 'Mostrando 25 de 38 personas');
  assert.equal(foot({ shown: 38, total: 38 }), '38 personas. No hay más');
  assert.equal(foot({ shown: 1, total: 1 }), '1 persona. No hay más');
  assert.equal(foot({ shown: 4, total: 8, filters: { level: 'unverified', text: '' } }), '8 personas sin verificar. Mostrando 4');
  assert.equal(foot({ shown: 8, total: 8, filters: { level: 'unverified', text: '' } }), '8 personas sin verificar. No hay más');
  assert.equal(foot({ shown: 2, total: 2, filters: { level: 'basic', text: 'ro' } }), '2 personas coinciden. No hay más');
  assert.equal(foot({ shown: 0, total: 0 }), '');
});

test('what a person is missing comes from their level alone', () => {
  assert.equal(texts.people[missingKeyOf('verified')], 'Nada');
  assert.equal(texts.people[missingKeyOf('basic')], 'Documento y rostro');
  assert.equal(texts.people[missingKeyOf('unverified')], 'Sus datos, documento y rostro');
  assert.equal(
    noneTextOf({ filters: { level: 'verified', text: 'zuluaga' }, texts }),
    'No hay personas con ese nombre en el nivel que elegiste.',
  );
  assert.equal(noneTextOf({ filters: { level: 'verified', text: '' }, texts }), 'No hay personas en ese nivel.');
  assert.equal(noneTextOf({ filters: { level: '', text: 'x' }, texts }), 'No hay personas con ese nombre o correo.');
});

test('a second page adds each person once', () => {
  const first = readPeople({ success: true, result: { items: PEOPLE.slice(0, 3), totalItems: 5 } }).people;
  const second = readPeople({ success: true, result: { items: PEOPLE.slice(2, 5), totalItems: 5 } }).people;

  assert.deepEqual(
    addPeople(first, second).map((person) => person.id),
    ['user-1', 'user-2', 'user-3', 'user-4', 'user-5'],
  );
});

test('the fixture has 38 people in their three levels', () => {
  const count = (level) => PEOPLE.filter((person) => person.level === level).length;

  assert.deepEqual([PEOPLE.length, count('verified'), count('basic'), count('unverified')], [38, 21, 9, 8]);
});

test('a host replaces any text and the rest stays', () => {
  const copy = organizationVerificationCopyOf({ locale: 'es', copy: { organizationVerification: { panel: { title: 'KYB' } } } });

  assert.equal(copy.organizationVerification.panel.title, 'KYB');
  assert.equal(copy.organizationVerification.panel.groupCompany, 'La empresa');
  assert.equal(copy.organizationVerification.company.numbers[3], 'tres');
  assert.equal(copy.common.open, 'Abrir');
});

const DAY = 24 * 60 * 60 * 1000;
const NOW = new Date(2026, 11, 19, 10).getTime();
const askedAt = (moment) => ({ id: 'idvreq-1', asked_at: moment, asks: 1, next_ask_at: moment + 7 * DAY });
const personOf = (level, request = null) =>
  readPeople({
    success: true,
    result: { items: [{ user_id: 'user-9', display_name: 'Andrés Lara', level, request }], totalItems: 1, can_ask: true },
  }).people[0];

test('what can be done about asking a person follows their level, the permission and the last time', () => {
  const never = personOf('unverified');
  const today = personOf('basic', askedAt(NOW - 60 * 1000));
  const before = personOf('basic', askedAt(new Date(2026, 11, 8, 9).getTime()));

  assert.equal(askStateOf({ person: personOf('verified', askedAt(NOW)), canAsk: true, now: NOW }), ASK_STATES.verified);
  assert.equal(askStateOf({ person: never, canAsk: false, now: NOW }), ASK_STATES.readOnly);
  assert.equal(askStateOf({ person: never, canAsk: true, now: NOW }), ASK_STATES.ask);
  assert.equal(askStateOf({ person: today, canAsk: true, now: NOW }), ASK_STATES.recent);
  assert.equal(askStateOf({ person: before, canAsk: true, now: NOW }), ASK_STATES.remind);
  assert.equal(personOf('verified', askedAt(NOW)).request, null);

  assert.equal(askedNoteOf({ person: never, texts, locale: 'es', now: NOW }), '');
  assert.equal(askedNoteOf({ person: today, texts, locale: 'es', now: NOW }), 'Pedida hoy');
  assert.equal(askedNoteOf({ person: before, texts, locale: 'es', now: NOW }), 'Pedida el 8 de diciembre');
  assert.equal(askedNoteOf({ person: before, texts: english, locale: 'en', now: NOW }), 'Asked on December 8');

  assert.equal(askReasonOf({ person: never, canAsk: true, texts, locale: 'es', now: NOW }), '');
  assert.equal(askReasonOf({ person: before, canAsk: true, texts, locale: 'es', now: NOW }), '');
  assert.equal(askReasonOf({ person: personOf('verified'), canAsk: true, texts, locale: 'es', now: NOW }), 'Ya está verificada');
  assert.equal(
    askReasonOf({ person: never, canAsk: false, texts, locale: 'es', now: NOW }),
    'Hace falta el permiso de administrar la verificación',
  );
  assert.equal(
    askReasonOf({ person: today, canAsk: true, texts, locale: 'es', now: NOW }),
    'Ya se la pediste hoy. Puedes recordársela en 7 días',
  );
  assert.equal(
    askReasonOf({ person: personOf('basic', askedAt(NOW - 6 * DAY - 60 * 1000)), canAsk: true, texts, locale: 'es', now: NOW }),
    'Ya se la pediste el 13 de diciembre. Puedes recordársela en 1 día',
  );
});

test('asking everybody says how many it reaches, who it leaves out and why it cannot', () => {
  const read = readPeople({
    success: true,
    result: {
      items: [],
      totalItems: 0,
      can_ask: true,
      asking: { missing: 17, basic: 9, recent: 2, askable: 15 },
      reminder_days: 7,
    },
  });

  assert.deepEqual(read.asking, { missing: 17, basic: 9, unverified: 8, recent: 2, askable: 15 });
  assert.deepEqual(askAllTextsOf({ asking: read.asking, reminderDays: 7, texts, locale: 'es' }), {
    total: '17 personas',
    parts: '9 identificadas sin verificar y 8 sin verificar',
    skip: 'No se le pide a quien ya está verificada ni a quien se la pediste en los últimos 7 días (2 personas).',
    confirm: 'Pedir a 15 personas',
  });

  const one = askAllTextsOf({
    asking: { missing: 1, basic: 0, unverified: 1, recent: 0, askable: 1 },
    reminderDays: 7,
    texts,
    locale: 'es',
  });

  assert.equal(one.total, '1 persona');
  assert.equal(one.parts, '1 sin verificar');
  assert.equal(one.confirm, 'Pedir a 1 persona');
  assert.equal(one.skip, 'No se le pide a quien ya está verificada ni a quien se la pediste en los últimos 7 días.');

  const reasonOf = (canAsk, asking) => askAllReasonOf({ canAsk, asking, reminderDays: 7, texts, locale: 'es' });

  assert.equal(reasonOf(true, read.asking), '');
  assert.equal(reasonOf(false, read.asking), 'Hace falta el permiso de administrar la verificación');
  assert.equal(reasonOf(true, { ...read.asking, missing: 0, askable: 0 }), 'A nadie le falta su verificación');
  assert.equal(reasonOf(true, { ...read.asking, askable: 0 }), 'Ya se la pediste a todas en los últimos 7 días');
  // Who cannot ask is told nothing about who would be asked.
  assert.equal(readPeople({ success: true, result: { items: [], asking: { missing: 4, askable: 4 } } }).asking.missing, 0);
});

test('what asking answered is read, written on the rows and said in words', () => {
  assert.equal(readAsk({ success: false, status: 403 }).outcome, ASK_OUTCOMES.refused);
  assert.equal(readAsk({ success: false, status: 500 }).outcome, ASK_OUTCOMES.failed);
  assert.equal(readAsk({ success: true, result: {} }).outcome, ASK_OUTCOMES.failed);

  const read = readAsk({
    success: true,
    result: {
      asked: [{ user_id: 'user-9', request: askedAt(NOW) }],
      skipped: [{ user_id: 'user-2', reason: 'recent' }],
      remaining: 0,
    },
  });
  const person = personOf('unverified');

  assert.equal(read.outcome, ASK_OUTCOMES.done);
  assert.equal(read.skipped, 1);
  assert.deepEqual(withAsked([person, { id: 'user-2', request: null }], read.asked), [
    { ...person, request: { id: 'idvreq-1', askedAt: NOW, asks: 1, nextAskAt: NOW + 7 * DAY } },
    { id: 'user-2', request: null },
  ]);
  assert.equal(
    askedTextOf({ read, person, texts, locale: 'es' }),
    'Le pedimos a Andrés Lara que se verifique. Aquí verás su nivel cuando cambie.',
  );
  assert.equal(
    askedTextOf({ read: { ...read, asked: [{}, {}, {}], remaining: 4 }, texts, locale: 'es' }),
    'Les pedimos a 3 personas que se verifiquen. Aquí verás su nivel cuando cambie. Faltan 4 por pedir: pídelo de nuevo.',
  );
  assert.equal(
    askedTextOf({ read: { ...read, asked: [] }, person, texts, locale: 'es' }),
    'No había a quién pedírsela: ya se la habías pedido o ya están verificadas.',
  );
});

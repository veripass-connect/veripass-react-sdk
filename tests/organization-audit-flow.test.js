import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  AUDIT_PERIODS,
  DEFAULT_FILTERS,
  ENTRY_TONES,
  EXPORT_FILE_ENTRIES,
  addVerification,
  brokenReasonOf,
  countOf,
  dayInputOf,
  exportFileNameOf,
  exportFilesOf,
  factsOf,
  hasFilters,
  isRangeBackwards,
  isRefusedByRule,
  isSealedBefore,
  outcomeKeyOf,
  peopleIdsOf,
  queryOf,
  rangeOf,
  readCatalog,
  readClientNames,
  readEntries,
  readEntry,
  readExport,
  readOneEntry,
  readSeals,
  readVerification,
  rowMomentOf,
  sealDayOf,
  sealMomentOf,
  sealOfEntry,
  signInTitleKeyOf,
  toneOf,
  whatOf,
  whoOf,
} from '../src/components/security/audit/shared/organization-audit-flow.js';
import {
  ORGANIZATION_AUDIT_COPY,
  organizationAuditCopyOf,
} from '../src/components/security/audit/shared/organization-audit.copy.js';
import {
  deviceTextOf,
  entryMomentTextOf,
  entryTitleOf,
  factTextOf,
  listTextOf,
  outcomeTextOf,
  rowMomentTextOf,
  sealSummaryOf,
  whatTextOf,
  whereTextOf,
  whoTextOf,
} from '../src/components/security/audit/shared/organization-audit-telling.js';

const NOW = new Date(2026, 11, 18, 15, 0, 0).getTime();
const at = (day, hour, minute = 0, second = 0) => new Date(2026, 11, day, hour, minute, second).getTime();
const es = organizationAuditCopyOf({ locale: 'es' }).audit;
const en = organizationAuditCopyOf({ locale: 'en' }).audit;

const item = (extra = {}) => ({
  id: 'sae-1',
  chain: 'org-acme',
  sequence: 12835,
  occurred_at: at(18, 14, 10, 22),
  action: { id: 1, name: 'sign_in', title: 'Sign-in' },
  outcome: { id: 1, name: 'success', title: 'Done' },
  organization_id: 'org-acme',
  actor: { kind: 'person', user_id: 'usr-laura' },
  target: {},
  origin: { ip_address: '190.24.10.8', country: 'CO', user_agent: 'Mozilla/5.0 (Windows NT 10.0) Chrome/131.0 Safari/537.36' },
  detail: {},
  previous_hash: 'aaa',
  hash: 'bbb',
  ...extra,
});
const entryOf = (extra) => readEntry(item(extra));
const answer = (result) => ({ success: true, result });

test('reads an entry whatever is missing in it, and never invents an actor', () => {
  const bare = readEntry({ id: 'sae-2', sequence: '7', action: 'change', outcome: 'success' });

  assert.equal(bare.sequence, 7);
  assert.equal(bare.action, 'change');
  assert.equal(bare.actor.kind, 'unknown');
  assert.deepEqual(bare.detail, {});
  assert.equal(entryOf().origin.country, 'CO');
});

test('a page that cannot be read is a failure, not an empty list', () => {
  assert.deepEqual(readEntries({ success: false }), { ok: false, entries: [], total: 0 });
  assert.equal(readEntries(answer({})).ok, false);

  const page = readEntries(answer({ items: [item()], totalItems: 5204 }));

  assert.equal(page.ok, true);
  assert.equal(page.total, 5204);
  assert.equal(page.entries[0].id, 'sae-1');
});

test('one entry is read by its id or out of a list by its number, and null is nobody to show', () => {
  assert.equal(readOneEntry(answer(item())).entry.id, 'sae-1');
  assert.equal(readOneEntry(answer({ items: [item()], totalItems: 1 })).entry.sequence, 12835);
  assert.equal(readOneEntry(answer({ items: [] })).entry, null);
  assert.equal(readOneEntry(answer(null)).entry, null);
  assert.equal(readOneEntry({ success: false }).ok, false);
});

test('reads seals, catalogs and the names of clients', () => {
  const seals = readSeals(
    answer({
      items: [
        {
          id: 'sas-1',
          day: '2026-12-17',
          first_sequence: 11601,
          last_sequence: 12342,
          entry_count: 742,
          hash: 'h',
          last_hash: 'l',
          previous_seal_hash: 'p',
          sealed_at: Date.UTC(2026, 11, 18, 0, 4),
          signatures: [{ algorithm: 'ES256', key_id: 'k1', value: 'v' }, { algorithm: 'ML-DSA-65' }],
        },
      ],
      totalItems: 17,
    }),
  );

  assert.equal(seals.total, 17);
  assert.deepEqual(seals.seals[0].algorithms, ['ES256', 'ML-DSA-65']);
  assert.equal(readSeals({ success: true, result: {} }).ok, false);
  assert.deepEqual(readCatalog(answer({ actions: { signIn: { name: 'sign_in' } }, outcomes: { denied: { name: 'denied' } } })), {
    actions: ['sign_in'],
    outcomes: ['denied'],
  });
  assert.deepEqual(readClientNames(answer({ items: [{ id: 'c1', name: 'Asistente' }, { id: 'c2' }] })), { c1: 'Asistente' });
  assert.deepEqual(readClientNames({ success: false }), {});
});

test('the filters: periods, two dates and what is asked of the service', () => {
  const week = rangeOf(DEFAULT_FILTERS, { now: NOW });

  assert.equal(week.from, new Date(2026, 11, 12).getTime());
  assert.equal(week.to, null);
  assert.equal(rangeOf({ ...DEFAULT_FILTERS, period: AUDIT_PERIODS.today }, { now: NOW }).from, new Date(2026, 11, 18).getTime());
  assert.deepEqual(rangeOf({ ...DEFAULT_FILTERS, period: AUDIT_PERIODS.all }, { now: NOW }), { from: null, to: null });

  const between = { ...DEFAULT_FILTERS, period: AUDIT_PERIODS.between, from: '2026-12-01', to: '2026-12-05' };

  assert.equal(rangeOf(between).from, new Date(2026, 11, 1).getTime());
  assert.equal(rangeOf(between).to, new Date(2026, 11, 5, 23, 59, 59, 999).getTime());
  assert.equal(isRangeBackwards(between), false);
  assert.equal(isRangeBackwards({ ...between, from: '2026-12-09' }), true);
  assert.equal(isRangeBackwards({ ...between, to: '' }), false);
  assert.equal(dayInputOf('not a day'), null);

  const query = queryOf({
    organizationId: 'org-acme',
    filters: { ...DEFAULT_FILTERS, action: 'sign_in', outcome: 'denied', actor: 'usr-laura', period: AUDIT_PERIODS.all },
    page: 2,
  });

  assert.deepEqual(query, {
    queryselector: 'organization-id',
    search: 'org-acme',
    page: 2,
    pageSize: 50,
    action: 'sign_in',
    outcome: 'denied',
    actor: 'usr-laura',
  });
  assert.equal(queryOf({ organizationId: 'org-acme', now: NOW }).from, week.from);
  assert.equal(hasFilters(DEFAULT_FILTERS), false);
  assert.equal(hasFilters({ ...DEFAULT_FILTERS, period: AUDIT_PERIODS.today }), true);
  assert.equal(hasFilters({ ...DEFAULT_FILTERS, actor: 'usr-laura' }), true);
});

test('how an entry ended: a rule that refused is told apart, and the tone follows the outcome', () => {
  const byRule = entryOf({
    outcome: { name: 'denied' },
    detail: { reason: 'access_rule_denied', rules: [{ name: 'Solo desde Colombia' }] },
  });
  const wrongPassword = entryOf({ outcome: { name: 'denied' }, detail: { reason: 'wrong_credentials' } });
  const policy = entryOf({ action: { name: 'policy_decision' }, outcome: { name: 'denied' } });

  assert.equal(isRefusedByRule(byRule), true);
  assert.equal(isRefusedByRule(wrongPassword), false);
  assert.equal(isRefusedByRule(policy), true);
  assert.equal(outcomeKeyOf(byRule), 'deniedByRule');
  assert.equal(outcomeTextOf(byRule, es), 'Negado por una regla');
  assert.equal(outcomeTextOf(wrongPassword, es), 'Negado');
  assert.equal(outcomeTextOf(entryOf(), es), 'Correcto');
  assert.equal(toneOf(byRule), ENTRY_TONES.bad);
  assert.equal(toneOf(entryOf({ outcome: { name: 'failure' } })), ENTRY_TONES.bad);
  assert.equal(toneOf(entryOf({ outcome: { name: 'challenged' } })), ENTRY_TONES.ask);
  assert.equal(toneOf(entryOf()), ENTRY_TONES.plain);
  assert.equal(signInTitleKeyOf(byRule), 'signInDeniedByRule');
  assert.equal(signInTitleKeyOf(entryOf()), '');
  assert.equal(entryTitleOf(byRule, es), 'Inicio de sesión negado por una regla');
  assert.equal(entryTitleOf(entryOf(), es), 'Inicio de sesión');
});

test('what happened: a change says its permission by its title, and an ended access is not a given one', () => {
  const change = entryOf({
    action: { name: 'change' },
    detail: { route: 'POST /security/api-key', permission: 'api_keys.manage', status: 200 },
  });

  assert.deepEqual(whatOf(change), { key: 'changeWith', permission: 'api_keys.manage' });
  assert.equal(
    whatTextOf(change, es, { titles: { 'api_keys.manage': 'Administrar llaves' } }),
    'Cambio con el permiso Administrar llaves',
  );
  assert.equal(whatTextOf(change, es), 'Cambio con el permiso api_keys.manage');
  assert.equal(whatOf(entryOf({ action: { name: 'change' } })).key, 'change');
  assert.equal(whatOf(entryOf({ action: { name: 'consent' }, detail: { given: false } })).key, 'consentEnded');
  assert.equal(whatOf(entryOf({ action: { name: 'consent' }, detail: { given: true } })).key, 'consent');
  assert.equal(whatTextOf(entryOf({ action: { name: 'made_up' } }), es), 'Otro evento');
  assert.equal(whatTextOf(entryOf({ action: { name: 'delegation' } }), es), 'Un agente actúa por una persona');
});

test('every action and every reason of a broken chain has its words in both languages', () => {
  const actions = ['signIn', 'secondStep', 'change', 'accessDenied', 'policyDecision', 'directoryChange', 'delegation'];
  const more = ['sessionsClosed', 'logRead', 'logSealed', 'consent', 'tokenGrant', 'tokenRevoked', 'applicationRegistered'];

  ['en', 'es'].forEach((language) => {
    const texts = ORGANIZATION_AUDIT_COPY[language];

    [...actions, ...more, 'biometric', 'verification', 'other'].forEach((key) =>
      assert.ok(texts.what[key], `${language} ${key}`),
    );
    ['entry_changed', 'previous_hash_mismatch', 'missing_entry', 'sealed_entries_missing', 'seal_changed'].forEach((reason) =>
      assert.ok(texts.broken[reason], `${language} ${reason}`),
    );
    assert.ok(texts.broken.previous_seal_mismatch && texts.broken.entries_do_not_match_seal && texts.broken.other);
  });
  assert.equal(brokenReasonOf('entry_changed'), 'entry_changed');
  assert.equal(brokenReasonOf('something_new'), 'other');
  assert.deepEqual(Object.keys(ORGANIZATION_AUDIT_COPY.en).sort(), Object.keys(ORGANIZATION_AUDIT_COPY.es).sort());
});

test('who did it is a name or general words, never an id', () => {
  const person = entryOf();
  const agent = entryOf({ actor: { kind: 'agent', client_id: 'cli-1' } });
  const service = entryOf({ actor: { kind: 'service', client_id: 'cli-2' } });
  const through = entryOf({ actor: { kind: 'person', user_id: 'usr-laura', client_id: 'cli-3' } });

  assert.equal(whoTextOf(person, es, { names: { 'usr-laura': 'Laura Gómez' } }), 'Laura Gómez');
  assert.equal(whoTextOf(person, es), 'Una persona de la organización');
  assert.equal(whoTextOf(agent, es, { clientNames: { 'cli-1': 'Asistente de compras' } }), 'Asistente de compras, un agente');
  assert.equal(whoTextOf(agent, es), 'Un agente');
  assert.equal(whoTextOf(service, es), 'Una aplicación');
  assert.equal(whoTextOf(entryOf({ actor: { kind: 'directory', key_id: 'k' } }), es), 'El directorio de la organización');
  assert.equal(whoTextOf(entryOf({ actor: { kind: 'system' } }), es), 'Veripass');
  assert.equal(whoTextOf(entryOf({ actor: {} }), es), 'Sin identificar');
  assert.equal(whoTextOf(entryOf({ actor: { kind: 'made_up' } }), es), 'Sin identificar');
  assert.deepEqual(whoOf(through), { kind: 'person', userId: 'usr-laura', clientId: '' });
});

test('from where: the country and the address, whichever are known, and the device apart', () => {
  assert.equal(whereTextOf(entryOf(), es, { locale: 'es' }), 'Colombia, 190.24.10.8');
  assert.equal(whereTextOf(entryOf({ origin: { ip_address: '10.0.0.1' } }), es, { locale: 'es' }), '10.0.0.1');
  assert.equal(whereTextOf(entryOf({ origin: {} }), es, { locale: 'es' }), 'No se sabe');
  assert.equal(deviceTextOf(entryOf(), es), 'Chrome en Windows');
  assert.equal(deviceTextOf(entryOf({ origin: {} }), es), '');
});

test('the facts of an opened entry are the ones it holds, each with its kind', () => {
  const change = entryOf({
    action: { name: 'change' },
    target: { id: 'key-9' },
    detail: { route: 'POST /security/api-key', permission: 'api_keys.manage', status: 200 },
  });
  const delegation = entryOf({
    action: { name: 'delegation' },
    actor: { kind: 'agent', client_id: 'cli-1' },
    target: { user_id: 'usr-laura' },
    detail: { resource: 'https://api.acme.test/orders', permissions: ['orders.read', 'orders.manage'], seconds: 300 },
  });
  const signIn = entryOf({
    outcome: { name: 'denied' },
    detail: { reason: 'access_rule_denied', rules: [{ id: 'r1', name: 'Solo desde Colombia' }], methods: ['password'] },
  });
  const words = { names: { 'usr-laura': 'Laura Gómez' }, titles: { 'orders.read': 'Ver pedidos' }, locale: 'es' };

  assert.deepEqual(
    factsOf(change).map((fact) => [fact.key, fact.kind, fact.value]),
    [
      ['route', 'code', 'POST /security/api-key'],
      ['record', 'code', 'key-9'],
      ['status', 'number', 200],
    ],
  );
  assert.deepEqual(
    factsOf(delegation).map((fact) => fact.key),
    ['forPerson', 'resource', 'permissions'],
  );
  assert.deepEqual(
    factsOf(delegation).map((fact) => factTextOf(fact, es, words)),
    ['Laura Gómez', 'https://api.acme.test/orders', 'Ver pedidos y orders.manage'],
  );
  assert.deepEqual(
    factsOf(signIn).map((fact) => [es.facts[fact.key], factTextOf(fact, es, words)]),
    [
      ['Regla', 'Solo desde Colombia'],
      ['Cómo intentó entrar', 'Contraseña'],
    ],
  );
  assert.deepEqual(factsOf(entryOf()), []);
  assert.deepEqual(factsOf(entryOf({ action: { name: 'made_up' } })), []);
  assert.equal(
    factTextOf(factsOf(entryOf({ action: { name: 'log_read' }, detail: { read: 'export', entries: 5000 } }))[1], es, words),
    '5.000',
  );
  assert.deepEqual(peopleIdsOf([entryOf(), delegation, entryOf()]), ['usr-laura']);
});

test('moments: a row says today, yesterday or the day; an opened entry says the second', () => {
  assert.deepEqual(rowMomentOf(at(18, 14, 10), { now: NOW, locale: 'es' }), { kind: 'today', hour: '14:10' });
  assert.equal(rowMomentOf(at(17, 16, 3), { now: NOW, locale: 'es' }).kind, 'yesterday');
  assert.deepEqual(rowMomentOf(at(16, 9, 12), { now: NOW, locale: 'es' }), { kind: 'day', day: '16 de diciembre' });
  assert.equal(rowMomentOf(new Date(2025, 2, 4).getTime(), { now: NOW, locale: 'es' }).day, '4 de marzo de 2025');
  assert.equal(rowMomentTextOf(entryOf(), es, { now: NOW, locale: 'es' }), 'Hoy, 14:10');
  assert.equal(rowMomentTextOf(entryOf({ occurred_at: at(17, 16, 3) }), es, { now: NOW, locale: 'es' }), 'Ayer, 16:03');
  assert.equal(entryMomentTextOf(entryOf(), es, { now: NOW, locale: 'es' }), 'Hoy, 18 de diciembre de 2026, a las 14:10:22');
  assert.equal(
    entryMomentTextOf(entryOf({ occurred_at: at(16, 9, 12, 5) }), es, { now: NOW, locale: 'es' }),
    '16 de diciembre de 2026, a las 09:12:05',
  );
  assert.equal(entryMomentTextOf(entryOf(), en, { now: NOW, locale: 'en' }), 'Today, December 18, 2026, at 14:10:22');
});

test('seals: the day of the universal clock, what one fixes and which one an entry is inside of', () => {
  const seals = readSeals(
    answer({
      items: [
        {
          id: 's3',
          day: '2026-12-17',
          first_sequence: 11601,
          last_sequence: 12342,
          entry_count: 742,
          signatures: [{ algorithm: 'ES256' }, { algorithm: 'ML-DSA-65' }],
        },
        {
          id: 's2',
          day: '2026-12-16',
          first_sequence: 10900,
          last_sequence: 11600,
          entry_count: 701,
          signatures: [{ algorithm: 'ES256' }],
        },
      ],
    }),
  ).seals;

  assert.equal(sealDayOf('2026-12-17', 'es'), '17 de diciembre de 2026');
  assert.equal(sealDayOf('', 'es'), '');
  assert.deepEqual(sealMomentOf(Date.UTC(2026, 11, 18, 0, 4), 'es'), { day: '18 de diciembre de 2026', hour: '0:04' });
  assert.equal(
    sealSummaryOf(seals[0], es, { locale: 'es' }),
    '742 entradas, de la 11.601 a la 12.342. Firmado con ES256 y ML-DSA-65',
  );
  assert.equal(listTextOf(['ES256', 'ML-DSA-65'], 'en'), 'ES256 and ML-DSA-65');
  assert.equal(sealOfEntry({ sequence: 11932 }, seals).id, 's3');
  assert.equal(sealOfEntry({ sequence: 12835 }, seals), null);
  assert.equal(isSealedBefore({ sequence: 12835 }, seals), false);
  assert.equal(isSealedBefore({ sequence: 8120 }, seals), true);
  assert.equal(isSealedBefore({ sequence: 5 }, []), false);
});

test('a verification made of parts adds up and stops being whole where it breaks', () => {
  const first = readVerification(
    answer({ valid: true, entries_checked: 20000, seals_checked: 12, unsealed_entries: 0, broken: null, next_from: 20001 }),
  );
  const last = readVerification(
    answer({ valid: true, entries_checked: 840, seals_checked: 5, unsealed_entries: 498, broken: null, next_from: null }),
  );
  const whole = addVerification(addVerification(null, first), last);

  assert.deepEqual([whole.valid, whole.entries, whole.seals, whole.unsealed, whole.nextFrom], [true, 20840, 17, 498, null]);

  const broken = readVerification(
    answer({
      valid: false,
      entries_checked: 8119,
      seals_checked: 9,
      unsealed_entries: 0,
      broken: { sequence: 8120, reason: 'entry_changed' },
      next_from: null,
    }),
  );

  assert.deepEqual(addVerification(first, broken).broken, { sequence: 8120, reason: 'entry_changed' });
  assert.equal(addVerification(first, broken).valid, false);
  assert.equal(readVerification({ success: false }).ok, false);
  assert.equal(readVerification(answer({})).ok, false);
});

test('an export is cut into files of the size the service gives, named so they sort by themselves', () => {
  assert.equal(EXPORT_FILE_ENTRIES, 5000);
  assert.equal(exportFilesOf(12840), 3);
  assert.equal(exportFilesOf(5000), 1);
  assert.equal(exportFilesOf(5001), 2);
  assert.equal(exportFilesOf(0), 1);
  assert.equal(exportFileNameOf({ first: 5001, last: 10000 }), 'veripass-security-log-00005001-00010000.json');

  const part = readExport(
    answer({ chain: 'org-acme', from: 1, entries: [{ sequence: 1 }, { sequence: 2 }], seals: [], keys: [], next_from: 3 }),
  );

  assert.deepEqual([part.ok, part.first, part.last, part.nextFrom], [true, 1, 2, 3]);
  assert.equal(part.file.chain, 'org-acme');
  assert.equal(readExport(answer({ entries: [], next_from: null })).last, 0);
  assert.equal(readExport({ success: false }).ok, false);
});

test('counts are written as the language writes them, and a host replaces any text', () => {
  assert.equal(countOf(12840, 'es'), '12.840');
  assert.equal(countOf(5204, 'es'), '5.204');
  assert.equal(countOf(12840, 'en'), '12,840');

  const own = organizationAuditCopyOf({ locale: 'es', copy: { audit: { panel: { title: 'Registro' } } } });

  assert.equal(own.audit.panel.title, 'Registro');
  assert.equal(own.audit.panel.retry, 'Reintentar');
  assert.equal(own.common.close, 'Cerrar');
});

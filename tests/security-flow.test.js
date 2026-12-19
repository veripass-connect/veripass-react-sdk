import { test } from 'node:test';
import assert from 'node:assert/strict';

import { fill } from '../src/components/auth/access/shared/access.copy.js';
import { SECURITY_COPY, securityCopyOf } from '../src/components/security/account/shared/security.copy.js';
import {
  ACTION_OUTCOMES,
  FACTOR_KINDS,
  PROOF_METHODS,
  countryOf,
  dayOf,
  deviceOf,
  groupedSeedOf,
  initialsOf,
  isPasswordOnly,
  isSentProof,
  isPasswordProof,
  keyLifetimesOf,
  needsProof,
  phraseOf,
  proofMethodsOf,
  readActionAnswer,
  readAuthenticatorSetup,
  readConnectedApplication,
  readDevice,
  readFactor,
  readKeyOptions,
  readList,
  readOverview,
  readPersonalKey,
  readSession,
  recoveryFileOf,
  sentencesOf,
  sortSessions,
  twoStepSummaryOf,
  whenOf,
} from '../src/components/security/account/shared/security-flow.js';

const NOW = new Date(2026, 11, 18, 15, 0, 0).getTime();
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const CHROME_MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const SAFARI_IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const EDGE_WINDOWS =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0';

const stepUpAnswer = { success: false, status: 401, transport: { stepUp: { maxAgeSeconds: 300 } } };

/* Reading answers */

test('a list that cannot be read is a failure, never an empty list', () => {
  assert.deepEqual(readList({ success: true, result: { items: [{ id: 'a' }], totalItems: 1, recovery_codes_remaining: 8 } }), {
    ok: true,
    items: [{ id: 'a' }],
    extra: { totalItems: 1, recovery_codes_remaining: 8 },
  });
  assert.equal(readList({ success: false, status: 500 }).ok, false);
  assert.equal(readList({ success: true, result: {} }).ok, false);
  assert.equal(readList(null).ok, false);
});

test('only a 401 that carries the challenge asks for a proof', () => {
  assert.equal(needsProof(stepUpAnswer), true);
  assert.equal(needsProof({ success: false, status: 401 }), false);
  assert.equal(needsProof({ success: false, status: 403, transport: { stepUp: {} } }), false);
  assert.equal(needsProof({ success: true }), false);
});

test('the answer of an action is told apart by what the person can do about it', () => {
  assert.deepEqual(readActionAnswer({ success: true, result: { id: 'a' } }), {
    outcome: ACTION_OUTCOMES.done,
    result: { id: 'a' },
  });
  assert.equal(readActionAnswer(stepUpAnswer).outcome, ACTION_OUTCOMES.proofNeeded);
  assert.equal(readActionAnswer({ success: false, status: 469 }).outcome, ACTION_OUTCOMES.wrong);
  assert.equal(readActionAnswer({ success: false, status: 400 }).outcome, ACTION_OUTCOMES.refused);
  assert.equal(readActionAnswer({ success: false, status: 500 }).outcome, ACTION_OUTCOMES.failed);
  assert.equal(readActionAnswer({ success: false, isNetworkError: true }).outcome, ACTION_OUTCOMES.failed);
  assert.deepEqual(readActionAnswer({ success: false, status: 429, transport: { retryAfterSeconds: 30 } }), {
    outcome: ACTION_OUTCOMES.limited,
    retryAfterSeconds: 30,
  });
});

test('the overview reads the password from password_state and tells a provider account', () => {
  const overview = readOverview({
    success: true,
    result: {
      email: 'laura.gomez@acme.co',
      password_state: { is_set: true, changed_at: 1796300000000 },
      sign_in: { method: 'password', provider: null },
      organization: { id: 'org1', name: 'Acme S.A.S.', second_factor_requirement: 'required' },
    },
  });

  assert.equal(overview.ok, true);
  assert.deepEqual(overview.password, { isSet: true, changedAt: 1796300000000 });
  assert.equal(overview.organization.isSecondStepRequired, true);
  assert.equal(overview.isManagedByProvider, false);

  const federated = readOverview({
    success: true,
    result: {
      email: 'a@b.co',
      password_state: { is_set: false, changed_at: null },
      sign_in: { method: { name: 'federated' }, provider: null },
    },
  });

  assert.equal(federated.isManagedByProvider, true);
  assert.equal(federated.organization, null);
  assert.deepEqual(federated.password, { isSet: false, changedAt: null });
  assert.equal(readOverview({ success: false, status: 401 }).ok, false);
});

test('an organization that only recommends the second step does not require it', () => {
  const overview = readOverview({
    success: true,
    result: { email: 'a@b.co', organization: { id: 'org1', name: 'Acme', second_factor_requirement: { name: 'optional' } } },
  });

  assert.equal(overview.organization.isSecondStepRequired, false);
});

/* Proving who you are */

test('a person with nothing of their own proves it with the password', () => {
  assert.deepEqual(proofMethodsOf({}), [{ method: PROOF_METHODS.password }]);
  assert.deepEqual(proofMethodsOf({ recoveryCodesRemaining: 5 }), [{ method: PROOF_METHODS.password }]);
});

test('a person who signs in with a directory proves it with the password of that directory', () => {
  const directory = { method: 'directory', directory_name: 'Office directory' };

  assert.deepEqual(proofMethodsOf({ passwordProof: directory }), [
    { method: PROOF_METHODS.directory, directoryName: 'Office directory' },
  ]);
  assert.deepEqual(proofMethodsOf({ passwordProof: { method: 'directory' } }), [
    { method: PROOF_METHODS.directory, directoryName: null },
  ]);
  assert.deepEqual(proofMethodsOf({ passwordProof: { method: 'password' } }), [{ method: PROOF_METHODS.password }]);
  // The directory the session was opened with is switched off: there is no password to ask for.
  assert.deepEqual(proofMethodsOf({ passwordProof: null }), []);
  assert.deepEqual(proofMethodsOf({ passwordProof: { method: 'email_code', hint: 'l***@acme.co' } }), [
    { method: PROOF_METHODS.emailCode, hint: 'l***@acme.co' },
  ]);
  assert.equal(isPasswordProof(PROOF_METHODS.directory), true);
  assert.equal(isPasswordProof(PROOF_METHODS.password), true);
  assert.equal(isPasswordProof(PROOF_METHODS.authenticator), false);
});

test('a factor of their own goes before the password of the directory', () => {
  const methods = proofMethodsOf({
    factors: [{ id: 'f1', kind: 'authenticator' }],
    passwordProof: { method: 'directory', directory_name: 'Office directory' },
  });

  assert.deepEqual(methods, [{ method: PROOF_METHODS.authenticator }]);
});

test('with a factor or a passkey the password is not offered, and the passkey goes first', () => {
  const methods = proofMethodsOf({
    factors: [
      { id: 'f1', kind: 'authenticator' },
      { id: 'f2', kind: { name: 'email' }, destination_hint: 'la***@acme.co' },
      { id: 'f3', kind: 'authenticator' },
    ],
    passkeyCount: 2,
    recoveryCodesRemaining: 8,
  });

  assert.deepEqual(methods, [
    { method: PROOF_METHODS.passkey },
    { method: PROOF_METHODS.authenticator },
    { method: PROOF_METHODS.emailCode, factorId: 'f2', hint: 'la***@acme.co' },
    { method: PROOF_METHODS.recoveryCode },
  ]);
});

test('a browser without passkeys does not offer them, and falls back to the password when they are all there is', () => {
  assert.deepEqual(proofMethodsOf({ passkeyCount: 1, canUsePasskey: false }), [{ method: PROOF_METHODS.password }]);
  assert.deepEqual(
    proofMethodsOf({ factors: [{ id: 'f1', kind: 'phone', destination_hint: '***42' }], passkeyCount: 1, canUsePasskey: false }),
    [{ method: PROOF_METHODS.phoneCode, factorId: 'f1', hint: '***42' }],
  );
});

test('a recovery code is offered only while some are left', () => {
  assert.deepEqual(proofMethodsOf({ factors: [{ id: 'f1', kind: 'authenticator' }], recoveryCodesRemaining: 0 }), [
    { method: PROOF_METHODS.authenticator },
  ]);
});

test('only codes that are sent need a challenge', () => {
  assert.equal(isSentProof(PROOF_METHODS.emailCode), true);
  assert.equal(isSentProof(PROOF_METHODS.phoneCode), true);
  assert.equal(isSentProof(PROOF_METHODS.authenticator), false);
  assert.equal(isSentProof(PROOF_METHODS.passkey), false);
});

/* Sessions, devices and dates */

test('a user agent is told as a browser and a system', () => {
  assert.deepEqual(deviceOf(CHROME_MAC), { browser: 'Chrome', system: 'macOS' });
  assert.deepEqual(deviceOf(SAFARI_IPHONE), { browser: 'Safari', system: 'iPhone' });
  assert.deepEqual(deviceOf(EDGE_WINDOWS), { browser: 'Edge', system: 'Windows' });
  assert.deepEqual(deviceOf('curl/8.4.0'), { browser: '', system: '' });
  assert.deepEqual(deviceOf(null), { browser: '', system: '' });
});

test('a country is named in the language of the screen', () => {
  assert.equal(countryOf('CO', 'es'), 'Colombia');
  assert.equal(countryOf('us', 'en'), 'United States');
  assert.equal(countryOf('', 'es'), '');
  assert.equal(countryOf('Colombia', 'es'), '');
});

test('a day is written in full', () => {
  assert.equal(dayOf(new Date(2026, 11, 3, 10).getTime(), 'es'), '3 de diciembre de 2026');
  assert.equal(dayOf(new Date(2026, 11, 3, 10).getTime(), 'en'), 'December 3, 2026');
  assert.equal(dayOf(null, 'es'), '');
});

test('the last week is told relative to now and before that by its day', () => {
  const when = (moment, locale = 'es') => whenOf(moment, { now: NOW, locale });

  assert.deepEqual(when(NOW - 2 * HOUR), { kind: 'relative', text: 'hace 2 horas' });
  assert.deepEqual(when(NOW - 10 * 60 * 1000), { kind: 'relative', text: 'hace 10 minutos' });
  assert.deepEqual(when(NOW - 9 * HOUR), { kind: 'relative', text: 'hoy' });
  assert.deepEqual(when(NOW - DAY), { kind: 'relative', text: 'ayer' });
  assert.deepEqual(when(NOW - 4 * DAY), { kind: 'relative', text: 'hace 4 días' });
  assert.deepEqual(when(new Date(2026, 11, 3, 10).getTime()), { kind: 'day', text: '3 de diciembre de 2026' });
  assert.deepEqual(when(NOW - DAY, 'en'), { kind: 'relative', text: 'yesterday' });
  assert.equal(when(null), null);
  assert.equal(when(0), null);
});

test('this session goes first and is active now; the rest by their last use', () => {
  const sessions = sortSessions(
    [
      { id: 'old', is_current: false, last_seen_at: NOW - 4 * DAY, client: { user_agent: EDGE_WINDOWS, country: 'CO' } },
      { id: 'phone', is_current: false, last_seen_at: NOW - 2 * HOUR, client: { user_agent: SAFARI_IPHONE, country: 'CO' } },
      { id: 'this', is_current: true, last_seen_at: NOW - 20 * 60 * 1000, client: { user_agent: CHROME_MAC, country: 'CO' } },
    ],
    { now: NOW },
  );

  assert.deepEqual(
    sessions.map((session) => session.id),
    ['this', 'phone', 'old'],
  );
  assert.equal(sessions[0].isActiveNow, true);
  assert.equal(sessions[1].isActiveNow, false);
  assert.equal(sessions[0].browser, 'Chrome');
  assert.equal(readSession({ id: 's', last_seen_at: NOW - 60 * 1000 }, { now: NOW }).isActiveNow, true);
});

test('a session, a device, a factor and a key are read whatever is missing', () => {
  assert.equal(readSession({}).id, '');
  assert.deepEqual(
    readDevice({ id: 'd1', label: 'Chrome on macOS', is_current: true, first_seen_at: 5, last_seen_at: 9, last_country: 'CO' }),
    {
      id: 'd1',
      isCurrent: true,
      label: 'Chrome on macOS',
      browser: '',
      system: '',
      country: 'CO',
      firstSeenAt: 5,
      lastSeenAt: 9,
    },
  );
  assert.deepEqual(
    readFactor({ id: 'f1', kind: { name: 'email' }, destination_hint: 'la***@acme.co', created: { timestamp: 7 } }),
    {
      id: 'f1',
      kind: 'email',
      label: '',
      hint: 'la***@acme.co',
      addedAt: 7,
    },
  );
  assert.equal(
    readPersonalKey({ id: 'k1', name: 'Scripts', key_hint: 'vpk_…7f2a', organization_name: 'Acme' }).hint,
    'vpk_…7f2a',
  );
  assert.equal(readPersonalKey({ id: 'k1', public_id: 'vpk_abc' }).hint, 'vpk_abc');
});

/* Applications and keys */

test('a connected application says what it may do by its titles, or by its scopes when there are none', () => {
  const application = readConnectedApplication({
    id: 'c1',
    client_name: 'Claude',
    organization_id: 'org1',
    organization_name: 'Acme S.A.S.',
    permissions: [{ name: 'profile', title: 'See your profile' }, { name: 'workflows.read' }],
    granted_at: 12,
  });

  assert.deepEqual(application.permissions, ['See your profile', 'workflows.read']);
  assert.equal(application.name, 'Claude');
  assert.deepEqual(readConnectedApplication({ id: 'c2', client_id: 'cli_1', scopes: ['openid', 'email'] }).permissions, [
    'openid',
    'email',
  ]);
  assert.equal(readConnectedApplication({ id: 'c2', client_id: 'cli_1' }).name, 'cli_1');
});

test('several things read as one phrase', () => {
  assert.equal(
    phraseOf(['Ver tu perfil', 'Leer flujos', 'Ejecutar flujos'], 'es'),
    'ver tu perfil, leer flujos y ejecutar flujos',
  );
  assert.equal(phraseOf(['See your profile', 'Read workflows'], 'en'), 'see your profile and read workflows');
  assert.equal(phraseOf([], 'es'), '');
});

test('short sentences join in one line, and a name that ends in a full stop does not double it', () => {
  assert.equal(
    sentencesOf(['vpk_…7f2a', 'Acme S.A.S.', 'Vence el 18 de marzo de 2027', 'Usada ayer']),
    'vpk_…7f2a. Acme S.A.S. Vence el 18 de marzo de 2027. Usada ayer',
  );
  assert.equal(sentencesOf(['', 'Colombia', null, 'Activa ahora']), 'Colombia. Activa ahora');
  assert.equal(sentencesOf(['Solo una.']), 'Solo una.');
  assert.equal(
    fill('Actúa como tú en {organization}. No la pegues.', { organization: 'Acme S.A.S.' }),
    'Actúa como tú en Acme S.A.S. No la pegues.',
  );
  assert.equal(fill('Pierde el acceso a {organization}.', { organization: 'Acme S.A.S.' }), 'Pierde el acceso a Acme S.A.S.');
  assert.equal(fill('Espera{dots}', { dots: '...' }), 'Espera...');
});

test('the options of a key are read, and an unreadable answer offers nothing', () => {
  const options = readKeyOptions({
    success: true,
    result: {
      organizations: [{ id: 'org1', name: 'Acme S.A.S.' }, { name: 'no id' }],
      scopes: [{ name: 'members.read', title: 'Read members' }, { name: 'teams.read' }],
      lifetime: { default_days: 90, max_days: 365 },
    },
  });

  assert.deepEqual(options.organizations, [{ value: 'org1', label: 'Acme S.A.S.' }]);
  assert.deepEqual(options.scopes, [
    { value: 'members.read', label: 'Read members' },
    { value: 'teams.read', label: 'teams.read' },
  ]);
  assert.deepEqual(options.lifetime, { defaultDays: 90, maxDays: 365 });
  assert.equal(readKeyOptions({ success: false }).ok, false);
  assert.deepEqual(readKeyOptions(null).scopes, []);
});

test('the lifetimes of a key never pass the maximum of the service', () => {
  assert.deepEqual(keyLifetimesOf({ maxDays: 365 }), [30, 60, 90, 180, 365]);
  assert.deepEqual(keyLifetimesOf({ maxDays: 90 }), [30, 60, 90]);
  assert.deepEqual(keyLifetimesOf({ maxDays: 120 }), [30, 60, 90, 120]);
});

/* Two steps */

test('the seed of an authenticator is grouped by four', () => {
  assert.equal(groupedSeedOf('JBSWY3DPEHPK3PXP'), 'JBSW Y3DP EHPK 3PXP');
  assert.equal(groupedSeedOf('JBSW Y3DPE'), 'JBSW Y3DP E');
  assert.equal(groupedSeedOf(''), '');
});

test('an authenticator enrolment needs its id, its seed and its address', () => {
  assert.deepEqual(readAuthenticatorSetup({ id: 'f1', secret: 'JBSW', otpauth_uri: 'otpauth://totp/x' }), {
    id: 'f1',
    address: 'otpauth://totp/x',
    seed: 'JBSW',
  });
  assert.equal(readAuthenticatorSetup({ id: 'f1', secret: 'JBSW' }), null);
  assert.equal(readAuthenticatorSetup(null), null);
});

test('the row of the two steps names the strongest method, and tells a requirement without a method of their own', () => {
  assert.deepEqual(twoStepSummaryOf({ factors: [{ kind: 'email' }, { kind: 'authenticator' }] }), {
    isActive: true,
    kind: FACTOR_KINDS.authenticator,
    isRequiredWithoutOwn: false,
  });
  assert.deepEqual(twoStepSummaryOf({ factors: [], isRequired: true }), {
    isActive: false,
    kind: null,
    isRequiredWithoutOwn: true,
  });
  assert.deepEqual(twoStepSummaryOf({ factors: [{ kind: 'phone' }], isRequired: true }), {
    isActive: true,
    kind: FACTOR_KINDS.phone,
    isRequiredWithoutOwn: false,
  });
});

test('an account is password-only when it has no factor, no passkey and no provider', () => {
  assert.equal(isPasswordOnly({}), true);
  assert.equal(isPasswordOnly({ factorCount: 1 }), false);
  assert.equal(isPasswordOnly({ passkeyCount: 1 }), false);
  assert.equal(isPasswordOnly({ isManagedByProvider: true }), false);
  assert.equal(isPasswordOnly({ hasPassword: false }), false);
});

test('the file of the recovery codes carries its title, its note and one code per line', () => {
  assert.equal(
    recoveryFileOf({ codes: ['AAAAA-BBBBB', 'CCCCC-DDDDD'], title: 'Codes', note: 'Keep them.' }),
    'Codes\nKeep them.\n\nAAAAA-BBBBB\nCCCCC-DDDDD\n',
  );
  assert.equal(recoveryFileOf({ codes: ['AAAAA-BBBBB'] }), 'AAAAA-BBBBB\n');
});

test('letters stand for an application without a logo', () => {
  assert.equal(initialsOf('Claude'), 'C');
  assert.equal(initialsOf('Veripass para navegador'), 'VP');
  assert.equal(initialsOf(''), '?');
});

/* Texts */

const keysOf = (value, prefix = '') =>
  Object.entries(value).flatMap(([key, entry]) =>
    typeof entry === 'object' ? keysOf(entry, `${prefix}${key}.`) : [`${prefix}${key}`],
  );
const marksOf = (text) => (String(text).match(/\{(\w+)\}/g) || []).sort();
const textAt = (copy, path) => path.split('.').reduce((value, key) => value[key], copy);

test('English and Spanish carry the same texts with the same marks', () => {
  const english = keysOf(SECURITY_COPY.en).sort();

  assert.deepEqual(keysOf(SECURITY_COPY.es).sort(), english);
  english.forEach((path) =>
    assert.deepEqual(marksOf(textAt(SECURITY_COPY.es, path)), marksOf(textAt(SECURITY_COPY.en, path)), path),
  );
});

test('no text uses a middle dot as a separator', () => {
  ['en', 'es'].forEach((locale) =>
    keysOf(SECURITY_COPY[locale]).forEach((path) => assert.equal(textAt(SECURITY_COPY[locale], path).includes('·'), false, path)),
  );
});

test('a host replaces a text and keeps the rest; an unknown locale falls back to English', () => {
  const copy = securityCopyOf({ locale: 'es', copy: { panel: { title: 'Tu seguridad' }, unknown: { key: 'ignored' } } });

  assert.equal(copy.panel.title, 'Tu seguridad');
  assert.equal(copy.panel.groupSignIn, 'Cómo entras');
  assert.equal(copy.unknown, undefined);
  assert.equal(securityCopyOf({ locale: 'fr' }).panel.title, SECURITY_COPY.en.panel.title);
  assert.equal(securityCopyOf({ locale: 'es-CO' }).panel.title, SECURITY_COPY.es.panel.title);
});

test('the Spanish texts say what the approved boards say', () => {
  const copy = SECURITY_COPY.es;

  assert.equal(fill(copy.recovery.left, { remaining: 8, total: 10 }), 'Te quedan 8 de 10');
  assert.equal(
    fill(copy.twoStep.activeWith, { method: copy.twoStep.methods.authenticator.inSentence }),
    'Activa con aplicación autenticadora',
  );
  assert.equal(
    fill(copy.twoStep.removeTitle, { method: copy.twoStep.methods.authenticator.withArticle }),
    'Quitar la aplicación autenticadora',
  );
  assert.equal(
    fill(copy.twoStep.removeLeadWith, { method: copy.twoStep.methods.email.withArticle }),
    'Te queda el código por correo como segundo paso. Los códigos de recuperación siguen sirviendo.',
  );
  assert.equal(fill(copy.sessions.summary, { count: 3, device: 'Chrome en macOS' }), '3 sesiones. Esta es Chrome en macOS');
  assert.equal(fill(copy.common.step, { current: 1, total: 3 }), 'Paso 1 de 3');
  assert.equal(fill(copy.keys.revokeTitle, { name: 'Scripts de conciliación' }), 'Revocar «Scripts de conciliación»');
});

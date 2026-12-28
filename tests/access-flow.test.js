import { test } from 'node:test';
import assert from 'node:assert/strict';

import { ACCESS_COPY, accessCopyOf, fill } from '../src/components/auth/access/shared/access.copy.js';
import {
  PASSWORD_SOURCES,
  SIGN_IN_OUTCOMES,
  domainOf,
  isDirectoryUnavailable,
  passwordSourceOf,
  formatCountdown,
  isEmail,
  isSentCode,
  readAuthOptions,
  readSignInAnswer,
  secondMethodsOf,
  NEW_PASSWORD_OUTCOMES,
  PROTECT_OUTCOMES,
  readProtectAnswer,
  RETURN_KINDS,
  SIGN_UP_OUTCOMES,
  initialsOf,
  passwordRulesOf,
  readFederatedReturn,
  readLegacyReturnSession,
  readNewPasswordAnswer,
  readSignUpAnswer,
  safeReturnPathOf,
} from '../src/components/auth/access/shared/access-flow.js';
import {
  markFederatedStart,
  takeFederatedStart,
  prepareFederatedBinding,
  takeFederatedBinding,
  keepFederatedSecondStep,
  takeFederatedSecondStep,
} from '../src/components/auth/access/shared/federated-start.js';
import { VERIPASS_BRAND, accessThemeOf } from '../src/components/auth/access/shared/access-theme.js';

const shapeOf = (value) =>
  Object.fromEntries(
    Object.entries(value).map(([key, entry]) => [key, entry && typeof entry === 'object' ? shapeOf(entry) : typeof entry]),
  );

test('every locale has the same texts, and none is empty', () => {
  assert.deepEqual(shapeOf(ACCESS_COPY.es), shapeOf(ACCESS_COPY.en));

  const texts = (value) => Object.values(value).flatMap((entry) => (typeof entry === 'object' ? texts(entry) : [entry]));

  assert.equal(
    [...texts(ACCESS_COPY.en), ...texts(ACCESS_COPY.es)].every((text) => typeof text === 'string' && text.trim()),
    true,
  );
});

test('a text never uses a middle dot as a separator', () => {
  const texts = (value) => Object.values(value).flatMap((entry) => (typeof entry === 'object' ? texts(entry) : [entry]));

  assert.equal(
    [...texts(ACCESS_COPY.en), ...texts(ACCESS_COPY.es)].some((text) => text.includes('·')),
    false,
  );
});

test('a locale falls back to its base and then to English; a host replaces single texts', () => {
  assert.equal(accessCopyOf({ locale: 'es-CO' }).signIn.title, 'Inicia sesión');
  assert.equal(accessCopyOf({ locale: 'fr' }).signIn.title, 'Sign in');

  const copy = accessCopyOf({ locale: 'es', copy: { signIn: { title: 'Entra a Nova', unknown: 'x' }, other: {} } });

  assert.equal(copy.signIn.title, 'Entra a Nova');
  assert.equal(copy.signIn.submit, 'Entrar');
  assert.equal('unknown' in copy.signIn, false);
  assert.equal('other' in copy, false);
});

test('marks of a text are filled, and one with no value is left out', () => {
  assert.equal(
    fill('Code sent to {destination} in {time}', { destination: 'a@b.co', time: '0:42' }),
    'Code sent to a@b.co in 0:42',
  );
  assert.equal(fill('To {destination}.', {}), 'To .');
});

test('an address and its domain', () => {
  assert.equal(isEmail(' laura@acme.co '), true);
  assert.equal(isEmail('laura@acme'), false);
  assert.equal(isEmail('laura'), false);
  assert.equal(domainOf('Laura@Acme.CO'), 'acme.co');
  assert.equal(domainOf('laura'), null);
});

test('a wait reads as minutes and seconds', () => {
  assert.equal(formatCountdown(42), '0:42');
  assert.equal(formatCountdown(125.2), '2:06');
  assert.equal(formatCountdown(-3), '0:00');
});

test('the methods of a second step come in the order the screen offers them, unknown ones left out', () => {
  const methods = secondMethodsOf([
    { method: 'recovery_code' },
    { method: 'email_code', factor_id: 'f1', hint: 'l***@acme.co' },
    { method: 'voice' },
    { method: 'passkey' },
    { method: 'authenticator' },
  ]);

  assert.deepEqual(
    methods.map((entry) => entry.method),
    ['authenticator', 'passkey', 'email_code', 'recovery_code'],
  );
  assert.equal(isSentCode('email_code'), true);
  assert.equal(isSentCode('authenticator'), false);
  assert.deepEqual(secondMethodsOf(null), []);
});

test('each answer of a sign-in means one thing to the screen', () => {
  const ticket = { ticket: 'vat_1', methods: [{ method: 'email_code', hint: 'l***@acme.co' }] };
  const read = (answer) => readSignInAnswer(answer).outcome;

  assert.equal(read({ success: true, status: 200, result: { token: 'access' } }), SIGN_IN_OUTCOMES.signedIn);
  assert.equal(read({ success: false, status: 468, result: null, second_factor: ticket }), SIGN_IN_OUTCOMES.secondStep);
  assert.equal(read({ success: false, status: 471, result: null, second_factor: ticket }), SIGN_IN_OUTCOMES.emailProof);
  assert.equal(read({ success: false, status: 468, result: { second_factor: ticket } }), SIGN_IN_OUTCOMES.failed);
  assert.equal(read({ success: false, status: 466, result: { identity: 'usr-1' } }), SIGN_IN_OUTCOMES.onboarding);
  assert.equal(read({ success: false, status: 467, result: { identity: 'usr-1' } }), SIGN_IN_OUTCOMES.onboarding);
  assert.equal(
    read({
      success: true,
      status: 200,
      result: { token: null, identity: 'usr-1', authorization: { decision: 'needs_app_registration' } },
    }),
    SIGN_IN_OUTCOMES.onboarding,
  );
  assert.equal(read({ success: false, status: 464 }), SIGN_IN_OUTCOMES.badCredential);
  assert.equal(read({ success: false, status: 461 }), SIGN_IN_OUTCOMES.badCredential);
  assert.equal(read({ success: false, status: 469 }), SIGN_IN_OUTCOMES.badCode);
  assert.equal(read({ success: false, status: 470 }), SIGN_IN_OUTCOMES.denied);
  assert.equal(read({ success: false, isNetworkError: true }), SIGN_IN_OUTCOMES.unreachable);
  assert.equal(read({ success: false, isTimeout: true }), SIGN_IN_OUTCOMES.unreachable);
  assert.equal(read(null), SIGN_IN_OUTCOMES.unreachable);
  assert.equal(read({ success: false, status: 500 }), SIGN_IN_OUTCOMES.failed);
  assert.equal(read({ success: true, status: 200, result: {} }), SIGN_IN_OUTCOMES.failed);
  assert.equal(read({ success: false, status: 468, result: {} }), SIGN_IN_OUTCOMES.failed);
});

test('too many attempts carries the wait when the service said it', () => {
  const limited = readSignInAnswer({ success: false, status: 429, transport: { status: 429, retryAfterSeconds: 30 } });
  const silent = readSignInAnswer({ success: false, transport: { status: 429, retryAfterSeconds: null } });

  assert.deepEqual([limited.outcome, limited.retryAfterSeconds], [SIGN_IN_OUTCOMES.tooManyAttempts, 30]);
  assert.deepEqual([silent.outcome, silent.retryAfterSeconds], [SIGN_IN_OUTCOMES.tooManyAttempts, null]);
});

test('with no answer about the organization every method is offered, passkeys only where the browser has them', () => {
  assert.deepEqual(readAuthOptions(null).methods, {
    password: true,
    emailCode: true,
    passkey: true,
    directoryPassword: false,
  });
  assert.deepEqual(readAuthOptions(null, { isPasskeySupported: false }).methods, {
    password: true,
    emailCode: true,
    passkey: false,
    directoryPassword: false,
  });
  assert.equal(readAuthOptions(null).directory, null);
  assert.equal(readAuthOptions(null).isExternalOnly, false);
});

test('an organization that signs in with its provider only draws no password', () => {
  const options = readAuthOptions({
    organization_name: 'Acme S.A.S.',
    is_external_only: true,
    methods: { password: false, email_code: false, passkey: false },
    providers: [
      { id: 'idp-1', name: null, provider_type: { name: 'entra_oidc', title: 'Microsoft Entra ID' } },
      { name: 'no id' },
    ],
  });

  assert.equal(options.isExternalOnly, true);
  assert.deepEqual(options.methods, { password: false, emailCode: false, passkey: false, directoryPassword: false });
  assert.deepEqual(options.providers, [{ id: 'idp-1', name: 'Microsoft Entra ID', type: 'entra_oidc' }]);
  assert.equal(readAuthOptions({ is_external_only: true, providers: [] }).isExternalOnly, false);
});

test('the brand of the host is used only when it is a colour', () => {
  assert.equal(accessThemeOf().accent, `var(--veripass-ui-accent, ${VERIPASS_BRAND})`);
  assert.equal(accessThemeOf({ brandPrimary: '#0f766e' }).accent, 'var(--veripass-ui-accent, #0f766e)');
  assert.equal(accessThemeOf({ brandPrimary: 'url(x)' }).accent, `var(--veripass-ui-accent, ${VERIPASS_BRAND})`);
  assert.equal(accessThemeOf({ brandPrimaryForeground: '#fafafa' }).accentForeground, 'var(--veripass-ui-accent-fg, #fafafa)');
  assert.equal(accessThemeOf({ linkColor: 'red; background: x' }).link, 'var(--veripass-ui-link, #193796)');
});

test('never asks a password shorter than 8, and says which rules a password meets', () => {
  assert.equal(passwordRulesOf({ password: '1234567', minLength: 4 }).isLongEnough, false);
  assert.equal(passwordRulesOf({ password: '12345678', minLength: 4 }).minLength, 8);
  assert.equal(passwordRulesOf({ password: 'a'.repeat(11), minLength: 12 }).isLongEnough, false);
  assert.equal(passwordRulesOf({ password: 'a long phrase', repeat: 'a long phrase' }).isMatch, true);
  assert.equal(passwordRulesOf({ password: 'a long phrase', repeat: 'another one' }).isMatch, false);
  assert.equal(passwordRulesOf({ password: '', repeat: '' }).isMatch, false);
});

test('takes the letters of a person from the name, or from the address when there is none', () => {
  assert.equal(initialsOf({ name: 'Laura Sofía Gómez', email: 'x@acme.co' }), 'LG');
  assert.equal(initialsOf({ name: 'laura' }), 'L');
  assert.equal(initialsOf({ email: 'ana@acme.co' }), 'A');
  assert.equal(initialsOf({}), '');
});

test('reads the two steps of a sign-up', () => {
  const sent = { success: true, result: { verification: { challenge_id: 'c1', expires_at: null, channel: 'email' } } };

  assert.deepEqual(readSignUpAnswer(sent), { outcome: SIGN_UP_OUTCOMES.codeSent, challengeId: 'c1' });
  assert.equal(readSignUpAnswer({ success: true, result: { id: 'usr-1' } }).outcome, SIGN_UP_OUTCOMES.opened);
  assert.equal(readSignUpAnswer({ success: false, status: 400 }).outcome, SIGN_UP_OUTCOMES.weakPassword);
  assert.equal(readSignUpAnswer({ success: false, status: 400 }, { kind: 'verify' }).outcome, SIGN_UP_OUTCOMES.badCode);
  assert.equal(readSignUpAnswer({ success: false, status: 400 }, { hasPassword: false }).outcome, SIGN_UP_OUTCOMES.failed);
  assert.equal(
    readSignUpAnswer({ success: false, status: 400 }, { kind: 'verify', hasPassword: false }).outcome,
    SIGN_UP_OUTCOMES.badCode,
  );
  assert.equal(readSignUpAnswer({ success: false, status: 551 }).outcome, SIGN_UP_OUTCOMES.failed);
  assert.equal(readSignUpAnswer({ isNetworkError: true }).outcome, SIGN_UP_OUTCOMES.unreachable);
  assert.deepEqual(readSignUpAnswer({ success: false, status: 429, transport: { retryAfterSeconds: 40 } }), {
    outcome: SIGN_UP_OUTCOMES.tooManyAttempts,
    retryAfterSeconds: 40,
  });
});

test('tells a link that no longer works from a password that is refused', () => {
  assert.equal(readNewPasswordAnswer({ success: true, result: { updated: true } }).outcome, NEW_PASSWORD_OUTCOMES.saved);
  assert.equal(readNewPasswordAnswer({ success: false, status: 401 }).outcome, NEW_PASSWORD_OUTCOMES.invalidLink);
  assert.equal(readNewPasswordAnswer({ success: false, status: 400 }).outcome, NEW_PASSWORD_OUTCOMES.weakPassword);
  assert.equal(readNewPasswordAnswer({ success: false, status: 500 }).outcome, NEW_PASSWORD_OUTCOMES.failed);
  assert.equal(readNewPasswordAnswer({ isTimeout: true }).outcome, NEW_PASSWORD_OUTCOMES.unreachable);
});

test('reads the return from a provider without ever keeping the words of the address', () => {
  const denied = readFederatedReturn('?decision=deny&reason=x&error=%3Cb%3EYour+account+is+locked%3C%2Fb%3E');

  assert.deepEqual(denied, { kind: RETURN_KINDS.denied, decision: 'deny', reason: 'x' });
  assert.equal(JSON.stringify(denied).includes('locked'), false);
  assert.deepEqual(readFederatedReturn('?decision=allow&code=abc'), {
    kind: RETURN_KINDS.code,
    code: 'abc',
    decision: 'allow',
    redirect: '',
  });
  assert.equal(readFederatedReturn('?token=a.b.c&decision=allow').kind, RETURN_KINDS.legacy);
  assert.equal(readFederatedReturn('').kind, RETURN_KINDS.empty);
  assert.equal(readFederatedReturn('?error=x&code=abc').kind, RETURN_KINDS.denied);
});

test('only follows a return path of this same site', () => {
  assert.equal(safeReturnPathOf('/admin/home?tab=1'), '/admin/home?tab=1');
  assert.equal(safeReturnPathOf('https://evil.example/admin'), '');
  assert.equal(safeReturnPathOf('//evil.example'), '');
  assert.equal(safeReturnPathOf('/\\evil.example'), '');
  assert.equal(safeReturnPathOf('javascript:alert(1)'), '');
  assert.equal(readFederatedReturn('?code=abc&redirect=https%3A%2F%2Fevil.example').redirect, '');
  assert.equal(readFederatedReturn('?code=abc&redirect=%2Fadmin').redirect, '/admin');
});

test('reads the session a service from before left in the address, or nothing', () => {
  const decode = (text) => Buffer.from(text, 'base64').toString('utf8');
  const payload = Buffer.from(JSON.stringify({ identity: 'usr-1', payload: { app_id: 'app-1' } })).toString('base64url');
  const session = encodeURIComponent(JSON.stringify({ token: 't', identity: 'usr-2' }));

  assert.deepEqual(readLegacyReturnSession({ session, decode }), { token: 't', identity: 'usr-2' });
  assert.deepEqual(readLegacyReturnSession({ token: `h.${payload}.s`, decode }), {
    token: `h.${payload}.s`,
    identity: 'usr-1',
    app_id: 'app-1',
  });
  assert.equal(readLegacyReturnSession({ token: 'not-a-token', decode }), null);
  assert.equal(readLegacyReturnSession({ session: '%7Bbroken', decode }), null);
  assert.equal(readLegacyReturnSession({ decode }), null);
});

test('accepts a return from a provider only when this browser started it, once and within ten minutes', () => {
  const values = new Map();
  const store = {
    getItem: (key) => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };

  assert.equal(takeFederatedStart({ store, now: 1000 }), false);

  markFederatedStart({ store, now: 1000 });
  assert.equal(takeFederatedStart({ store, now: 1000 + 60000 }), true);
  assert.equal(takeFederatedStart({ store, now: 1000 + 61000 }), false);

  markFederatedStart({ store, now: 1000 });
  assert.equal(takeFederatedStart({ store, now: 1000 + 11 * 60000 }), false);
  assert.equal(takeFederatedStart({ store: null }), false);
});

test('keeps a secret for the browser that starts a sign-in with a provider, and sends only its SHA-256 (login CSRF)', async () => {
  const values = new Map();
  const store = {
    getItem: (key) => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
  const { createHash } = await import('node:crypto');

  const challenge = await prepareFederatedBinding({ store, now: 1000 });
  const verifier = takeFederatedBinding({ store, now: 1000 + 60000 });

  assert.match(challenge, /^[A-Za-z0-9_-]{43}$/);
  assert.match(verifier, /^[A-Za-z0-9_-]{43}$/);
  assert.equal(createHash('sha256').update(verifier).digest('base64url'), challenge);
  assert.equal(takeFederatedBinding({ store, now: 1000 + 61000 }), null);

  await prepareFederatedBinding({ store, now: 1000 });
  assert.equal(takeFederatedBinding({ store, now: 1000 + 11 * 60000 }), null);
  assert.equal(await prepareFederatedBinding({ store: null }), null);
  assert.notEqual(await prepareFederatedBinding({ store }), challenge);
});

test('a second step owed after a provider reaches the sign-in screen once, and only while its ticket lives (KI-66)', () => {
  const values = new Map();
  const store = {
    getItem: (key) => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
  const owed = { ticket: 'ticket-1', methods: [{ method: 'totp' }] };

  assert.equal(takeFederatedSecondStep({ store, now: 1000 }), null);

  keepFederatedSecondStep(owed, { store, now: 1000 });
  assert.deepEqual(takeFederatedSecondStep({ store, now: 1000 + 60000 }), owed);
  assert.equal(takeFederatedSecondStep({ store, now: 1000 + 61000 }), null);

  keepFederatedSecondStep(owed, { store, now: 1000 });
  assert.equal(takeFederatedSecondStep({ store, now: 1000 + 11 * 60000 }), null);
  assert.equal(takeFederatedSecondStep({ store: null }), null);
});

test('The link "it was not me" ends in a token for the new password, or in a link that no longer works', () => {
  assert.deepEqual(readProtectAnswer({ success: true, result: { protected: true, token: 'reset-token' } }), {
    outcome: PROTECT_OUTCOMES.protected,
    token: 'reset-token',
  });
  assert.equal(readProtectAnswer({ success: false, status: 401 }).outcome, PROTECT_OUTCOMES.invalidLink);
  assert.equal(readProtectAnswer({ success: false, status: 429 }).outcome, PROTECT_OUTCOMES.failed);
  assert.equal(readProtectAnswer({ success: true, result: { protected: true } }).outcome, PROTECT_OUTCOMES.failed);
  assert.equal(readProtectAnswer({ success: true, result: { token: { $ne: 1 } } }).outcome, PROTECT_OUTCOMES.failed);
  assert.equal(readProtectAnswer(null).outcome, PROTECT_OUTCOMES.failed);
  assert.equal(readProtectAnswer({ success: false, isNetworkError: true }).outcome, PROTECT_OUTCOMES.unreachable);
});

/* The password of a directory */

test('a directory of the organization is read with what it asks its people for', () => {
  const byEmail = readAuthOptions({ directories: [{ id: 'idp-ldap', name: 'Office directory', identifier: 'email' }] });
  const byUser = readAuthOptions({ directories: [{ name: 'no id' }, { id: 'idp-uid', identifier: 'username' }] });

  assert.deepEqual(byEmail.directory, { id: 'idp-ldap', name: 'Office directory', asksUsername: false });
  assert.deepEqual(byUser.directory, { id: 'idp-uid', name: null, asksUsername: true });
  assert.equal(byEmail.methods.directoryPassword, true);
  assert.equal(readAuthOptions({ directories: [{ name: 'no id' }] }).methods.directoryPassword, false);
  assert.equal(readAuthOptions({ directories: 'idp-ldap' }).directory, null);
});

test('the form asks for the password of Veripass unless the directory is chosen or is the only one', () => {
  const both = { password: true, directoryPassword: true };

  assert.equal(passwordSourceOf({ methods: { password: true } }), PASSWORD_SOURCES.veripass);
  assert.equal(passwordSourceOf({ methods: { password: true }, chosen: PASSWORD_SOURCES.directory }), PASSWORD_SOURCES.veripass);
  assert.equal(passwordSourceOf({ methods: both }), PASSWORD_SOURCES.veripass);
  assert.equal(passwordSourceOf({ methods: both, chosen: PASSWORD_SOURCES.directory }), PASSWORD_SOURCES.directory);
  assert.equal(passwordSourceOf({ methods: both, chosen: 'anything' }), PASSWORD_SOURCES.veripass);
  assert.equal(passwordSourceOf({ methods: { password: false, directoryPassword: true } }), PASSWORD_SOURCES.directory);
  assert.equal(
    passwordSourceOf({ methods: { password: false, directoryPassword: true }, chosen: PASSWORD_SOURCES.veripass }),
    PASSWORD_SOURCES.directory,
  );
  assert.equal(passwordSourceOf(), PASSWORD_SOURCES.veripass);
});

test('a directory that does not answer is not a wrong password', () => {
  const down = readSignInAnswer({ success: false, status: 502, result: null });
  const wrong = readSignInAnswer({ success: false, status: 464, result: null });

  assert.equal(isDirectoryUnavailable(down), true);
  assert.equal(isDirectoryUnavailable(wrong), false);
  assert.equal(wrong.outcome, SIGN_IN_OUTCOMES.badCredential);
  assert.equal(isDirectoryUnavailable(readSignInAnswer({ success: false, status: 500 })), false);
  assert.equal(isDirectoryUnavailable(readSignInAnswer({ isNetworkError: true })), false);
  assert.equal(isDirectoryUnavailable(null), false);
});

test('the texts of the directory name the organization and end in one full stop', () => {
  const copy = accessCopyOf({ locale: 'es' });

  assert.equal(
    fill(copy.signIn.directoryForgot, { organization: 'Acme S.A.S.' }),
    'Si la olvidaste, la cambia quien administra el directorio de Acme S.A.S.',
  );
  assert.equal(
    fill(copy.errors.directoryUnreachable, { organization: 'Acme S.A.S.' }),
    'No pudimos consultar el directorio de Acme S.A.S. Tu contraseña no se comprobó. Intenta de nuevo en un momento o entra con otro método.',
  );
  assert.equal(
    fill(copy.signIn.directoryOnly, { organization: 'Acme' }),
    'Acme inicia sesión con la contraseña de su directorio.',
  );
});

test('a person the product does not know: register, let the host route, or say so (KI-89)', async () => {
  const { APP_REGISTRATION_STEPS, appRegistrationStepOf } = await import('../src/components/auth/access/shared/access-flow.js');
  const unknown = readSignInAnswer({
    success: true,
    status: 200,
    result: { token: null, identity: 'user-1', authorization: { decision: 'needs_app_registration' } },
  });
  const joining = readSignInAnswer({
    success: true,
    status: 200,
    result: { token: null, identity: 'user-1', authorization: { decision: 'needs_organization_join' } },
  });
  const refused = readSignInAnswer({ success: false, status: 403 });

  assert.equal(appRegistrationStepOf({ read: unknown, registersInApp: true }), APP_REGISTRATION_STEPS.register);
  assert.equal(appRegistrationStepOf({ read: unknown, hostRoutesOnboarding: true }), APP_REGISTRATION_STEPS.host);
  assert.equal(appRegistrationStepOf({ read: unknown }), APP_REGISTRATION_STEPS.notRegistered);
  assert.equal(
    appRegistrationStepOf({ read: unknown, registersInApp: true, isRegistered: true, hostRoutesOnboarding: true }),
    APP_REGISTRATION_STEPS.notRegistered,
  );
  assert.equal(
    appRegistrationStepOf({ read: refused, registersInApp: true, isRegistered: true }),
    APP_REGISTRATION_STEPS.notRegistered,
  );
  assert.equal(appRegistrationStepOf({ read: refused }), null);
  assert.equal(appRegistrationStepOf({ read: joining }), null);
  assert.equal(appRegistrationStepOf({ read: readSignInAnswer(null), registersInApp: true, isRegistered: true }), null);
});

test('the screen of a person the product does not know has its texts in both languages (KI-89)', () => {
  for (const locale of ['en', 'es']) {
    const copy = accessCopyOf({ locale });

    assert.ok(copy.notRegistered.title.includes('{application}'));
    assert.ok(copy.notRegistered.hint.includes('{organization}'));
    assert.ok(copy.notRegistered.lead && copy.notRegistered.thisApplication);
  }
  assert.equal(
    fill(accessCopyOf({ locale: 'es' }).notRegistered.title, { application: 'Acme Nómina' }),
    'Tu cuenta todavía no tiene acceso a Acme Nómina',
  );
});

/**
 * What an answer of the service means for the sign-in screens. Pure functions: the screens and the
 * hook read these instead of status codes.
 */
export const ACCESS_VIEWS = Object.freeze({
  identify: 'identify',
  methods: 'methods',
  code: 'code',
  second: 'second',
  proveEmail: 'prove-email',
  providerOnly: 'provider-only',
  denied: 'denied',
  notRegistered: 'not-registered',
});

export const SIGN_IN_OUTCOMES = Object.freeze({
  signedIn: 'signed-in',
  onboarding: 'onboarding',
  secondStep: 'second-step',
  emailProof: 'email-proof',
  badCredential: 'bad-credential',
  badCode: 'bad-code',
  tooManyAttempts: 'too-many-attempts',
  denied: 'denied',
  unreachable: 'unreachable',
  failed: 'failed',
});

export const SECOND_METHODS = Object.freeze({
  approval: 'approval',
  authenticator: 'authenticator',
  passkey: 'passkey',
  emailCode: 'email_code',
  phoneCode: 'phone_code',
  recoveryCode: 'recovery_code',
  password: 'password',
});

/** Which password the person types on the sign-in screen: the one of Veripass or the one of a directory of their organization. */
export const PASSWORD_SOURCES = Object.freeze({ veripass: 'veripass', directory: 'directory' });
const DIRECTORY_IDENTIFIERS = Object.freeze({ email: 'email', username: 'username' });
const DIRECTORY_UNAVAILABLE = 502;

const SECOND_METHOD_ORDER = [
  SECOND_METHODS.approval,
  SECOND_METHODS.authenticator,
  SECOND_METHODS.passkey,
  SECOND_METHODS.emailCode,
  SECOND_METHODS.phoneCode,
  SECOND_METHODS.password,
  SECOND_METHODS.recoveryCode,
];
const SENT_CODE_METHODS = [SECOND_METHODS.emailCode, SECOND_METHODS.phoneCode];
const BAD_CREDENTIAL = [461, 462, 464];
const ONBOARDING = [463, 466, 467];
// The same decisions when the service answers them inside a 200, as the sign-in by code does.
const ONBOARDING_DECISIONS = ['needs_organization_join', 'needs_app_registration'];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const DEFAULT_METHODS = Object.freeze({ password: true, email_code: true, passkey: true });

export const isEmail = (value) => EMAIL_PATTERN.test(String(value || '').trim());
export const domainOf = (email) =>
  String(email || '')
    .trim()
    .split('@')[1]
    ?.toLowerCase() || null;
export const isSentCode = (method) => SENT_CODE_METHODS.includes(method);

/** `m:ss` for a wait in seconds. */
export function formatCountdown(seconds) {
  const whole = Math.max(0, Math.ceil(Number(seconds) || 0));

  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

/** The methods of a second step this screen knows, in the order it offers them. */
export function secondMethodsOf(methods) {
  const offered = Array.isArray(methods) ? methods.filter((entry) => SECOND_METHOD_ORDER.includes(entry?.method)) : [];

  return [...offered].sort((left, right) => SECOND_METHOD_ORDER.indexOf(left.method) - SECOND_METHOD_ORDER.indexOf(right.method));
}

/**
 * Reads the answer of any sign-in request.
 *
 * @returns {{ outcome: string, status: number|null, session?: Object, secondFactor?: { ticket: string, methods: Array }, retryAfterSeconds?: number|null }}
 */
export function readSignInAnswer(answer) {
  if (!answer || answer.isNetworkError || answer.isTimeout) {
    return { outcome: SIGN_IN_OUTCOMES.unreachable, status: null };
  }

  const status = Number(answer.status || answer.transport?.status) || null;
  const result = answer.result && typeof answer.result === 'object' ? answer.result : null;
  // The service says it beside `result`, as it does with `authorization`: a refusal has no result.
  const owed = answer.second_factor;
  const secondFactor = owed?.ticket ? { ticket: owed.ticket, methods: secondMethodsOf(owed.methods) } : null;

  if (answer.success && result?.token) {
    return { outcome: SIGN_IN_OUTCOMES.signedIn, status: status || 200, session: result };
  }

  if (status === 471 && secondFactor) {
    return { outcome: SIGN_IN_OUTCOMES.emailProof, status, secondFactor };
  }

  if (status === 468 && secondFactor) {
    return { outcome: SIGN_IN_OUTCOMES.secondStep, status, secondFactor };
  }

  if (result && (ONBOARDING.includes(status) || ONBOARDING_DECISIONS.includes(result.authorization?.decision))) {
    return { outcome: SIGN_IN_OUTCOMES.onboarding, status, session: result };
  }

  if (BAD_CREDENTIAL.includes(status)) {
    return { outcome: SIGN_IN_OUTCOMES.badCredential, status };
  }

  if (status === 469) {
    return { outcome: SIGN_IN_OUTCOMES.badCode, status };
  }

  if (status === 470) {
    return { outcome: SIGN_IN_OUTCOMES.denied, status };
  }

  if (status === 429) {
    return { outcome: SIGN_IN_OUTCOMES.tooManyAttempts, status, retryAfterSeconds: answer.transport?.retryAfterSeconds ?? null };
  }

  return { outcome: SIGN_IN_OUTCOMES.failed, status };
}

export const APP_REGISTRATION_STEPS = Object.freeze({ register: 'register', notRegistered: 'not-registered', host: 'host' });

const isAppRegistrationRead = (read) =>
  read?.outcome === SIGN_IN_OUTCOMES.onboarding &&
  read.session?.authorization?.decision === 'needs_app_registration' &&
  Boolean(read.session.identity);

/**
 * What follows an answer that says the person is not registered in the product (KI-89), or `null`
 * when the answer is about something else.
 *
 * - `register`: the screen registers the person (`registersInApp`) and reads the new answer.
 * - `host`: the host routes it (`onSignedIn` given, and the screen does not register).
 * - `notRegistered`: the screen says the application does not know the account. Also after a
 *   registration the service refused (403: the organization admits people by invitation) or that
 *   left the person still unregistered.
 */
export function appRegistrationStepOf({ read, registersInApp = false, isRegistered = false, hostRoutesOnboarding = false }) {
  if (isRegistered && read?.outcome === SIGN_IN_OUTCOMES.failed && read.status === 403) {
    return APP_REGISTRATION_STEPS.notRegistered;
  }

  if (!isAppRegistrationRead(read)) {
    return null;
  }

  if (registersInApp && !isRegistered) {
    return APP_REGISTRATION_STEPS.register;
  }

  if (hostRoutesOnboarding && !registersInApp) {
    return APP_REGISTRATION_STEPS.host;
  }

  return APP_REGISTRATION_STEPS.notRegistered;
}

/**
 * What the sign-in screen may draw for an organization, from `getAuthOptions`. With no answer
 * (an address of no known organization) every method of the service is offered.
 */
export function readAuthOptions(options, { isPasskeySupported = true } = {}) {
  const methods = { ...DEFAULT_METHODS, ...(options?.methods || {}) };
  const providers = Array.isArray(options?.providers) ? options.providers.filter((provider) => provider?.id) : [];
  // One directory per organization is drawn: the first that is switched on.
  const listed = Array.isArray(options?.directories) ? options.directories.find((entry) => entry?.id) : null;
  const directory = listed
    ? { id: listed.id, name: listed.name || null, asksUsername: listed.identifier === DIRECTORY_IDENTIFIERS.username }
    : null;

  return {
    organizationId: options?.organization_id || null,
    organizationSlug: options?.organization_slug || null,
    organizationName: options?.organization_name || null,
    isExternalOnly: Boolean(options?.is_external_only) && providers.length > 0,
    methods: {
      password: Boolean(methods.password),
      emailCode: Boolean(methods.email_code),
      passkey: Boolean(methods.passkey) && isPasskeySupported,
      directoryPassword: Boolean(directory),
    },
    directory,
    providers: providers.map((provider) => ({
      id: provider.id,
      name: provider.name || provider.provider_type?.title || null,
      type: provider.provider_type?.name || null,
    })),
  };
}

/**
 * The password the form asks for: the one of the directory when it is the only one the organization
 * allows, the one the person chose when there are two, and the one of Veripass otherwise.
 */
export function passwordSourceOf({ methods = {}, chosen = null } = {}) {
  if (!methods.directoryPassword) {
    return PASSWORD_SOURCES.veripass;
  }

  if (!methods.password) {
    return PASSWORD_SOURCES.directory;
  }

  return chosen === PASSWORD_SOURCES.directory ? PASSWORD_SOURCES.directory : PASSWORD_SOURCES.veripass;
}

/** Whether a sign-in with the password of a directory failed because the directory could not be asked. */
export const isDirectoryUnavailable = (read) =>
  read?.outcome === SIGN_IN_OUTCOMES.failed && read.status === DIRECTORY_UNAVAILABLE;

export const PASSWORD_MIN_LENGTH = 8;
/** How a person signs up: with nothing but their address and the code sent to it, or with a password too. */
export const SIGN_UP_MODES = Object.freeze({ quick: 'quick', password: 'password' });

/**
 * What the sign-up screen does once the account is opened: hands it to the host, as before; draws
 * the organization step (join, create, go on alone); or enters the product without an organization.
 */
export const SIGN_UP_NEXT = Object.freeze({ host: 'host', organization: 'organization', enter: 'enter' });

export const SIGN_UP_OUTCOMES = Object.freeze({
  codeSent: 'code-sent',
  opened: 'opened',
  weakPassword: 'weak-password',
  badCode: 'bad-code',
  tooManyAttempts: 'too-many-attempts',
  unreachable: 'unreachable',
  failed: 'failed',
});
export const NEW_PASSWORD_OUTCOMES = Object.freeze({
  saved: 'saved',
  invalidLink: 'invalid-link',
  weakPassword: 'weak-password',
  tooManyAttempts: 'too-many-attempts',
  unreachable: 'unreachable',
  failed: 'failed',
});
export const RETURN_KINDS = Object.freeze({ code: 'code', legacy: 'legacy', denied: 'denied', empty: 'empty' });

const isUnreachable = (answer) => Boolean(answer?.isNetworkError || answer?.isTimeout);
const waitOf = (answer) => Number(answer?.transport?.retryAfterSeconds) || 0;

/** Which rules a new password meets. The length is never asked below 8, whatever the host says. */
export function passwordRulesOf({ password = '', repeat = null, minLength = PASSWORD_MIN_LENGTH } = {}) {
  const length = Math.max(PASSWORD_MIN_LENGTH, Number(minLength) || 0);

  return {
    minLength: length,
    isLongEnough: String(password).length >= length,
    isMatch: repeat === null ? true : Boolean(password) && password === repeat,
  };
}

/** Letters shown in the place of a picture: of the name, or of the address when there is none. */
export function initialsOf({ name = '', email = '' } = {}) {
  const words = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const letters =
    words.length > 1 ? `${words[0][0]}${words[words.length - 1][0]}` : (words[0] || String(email || '')).slice(0, 1);

  return letters.toUpperCase();
}

/** What the first step of a sign-up answered. `kind` says which of the two steps asked. */
export function readSignUpAnswer(answer, { kind = 'start', hasPassword = true } = {}) {
  if (isUnreachable(answer)) {
    return { outcome: SIGN_UP_OUTCOMES.unreachable };
  }

  if (answer?.success && answer.result?.verification?.challenge_id) {
    return { outcome: SIGN_UP_OUTCOMES.codeSent, challengeId: answer.result.verification.challenge_id };
  }

  if (answer?.success && answer.result) {
    return { outcome: SIGN_UP_OUTCOMES.opened, account: answer.result };
  }

  const status = Number(answer?.status) || 0;

  if (status === 429) {
    return { outcome: SIGN_UP_OUTCOMES.tooManyAttempts, retryAfterSeconds: waitOf(answer) };
  }

  if (status === 400) {
    if (kind === 'verify') {
      return { outcome: SIGN_UP_OUTCOMES.badCode };
    }

    // A sign-up that sends no password cannot be refused for it.
    return { outcome: hasPassword ? SIGN_UP_OUTCOMES.weakPassword : SIGN_UP_OUTCOMES.failed };
  }

  return { outcome: SIGN_UP_OUTCOMES.failed };
}

/** What saving a new password with the link of the email answered. */
export function readNewPasswordAnswer(answer) {
  if (isUnreachable(answer)) {
    return { outcome: NEW_PASSWORD_OUTCOMES.unreachable };
  }

  if (answer?.success) {
    return { outcome: NEW_PASSWORD_OUTCOMES.saved };
  }

  const status = Number(answer?.status) || 0;
  const outcomes = {
    400: NEW_PASSWORD_OUTCOMES.weakPassword,
    401: NEW_PASSWORD_OUTCOMES.invalidLink,
    429: NEW_PASSWORD_OUTCOMES.tooManyAttempts,
  };

  return { outcome: outcomes[status] || NEW_PASSWORD_OUTCOMES.failed, retryAfterSeconds: waitOf(answer) };
}

export const PROTECT_OUTCOMES = Object.freeze({
  protected: 'protected',
  invalidLink: 'invalid-link',
  unreachable: 'unreachable',
  failed: 'failed',
});

/**
 * What the link "it was not me" of a notice ended in. When it worked every session is closed and
 * the answer carries the one-use token that sets the new password.
 */
export function readProtectAnswer(answer) {
  if (isUnreachable(answer)) {
    return { outcome: PROTECT_OUTCOMES.unreachable };
  }

  const token = answer?.success && typeof answer.result?.token === 'string' ? answer.result.token : '';

  if (token) {
    return { outcome: PROTECT_OUTCOMES.protected, token };
  }

  return { outcome: Number(answer?.status) === 401 ? PROTECT_OUTCOMES.invalidLink : PROTECT_OUTCOMES.failed };
}

/**
 * Where to go inside the product after a sign-in, taken from the address. Only a path of this same
 * site is accepted: an address that names another site is somebody else's link, not ours.
 */
export function safeReturnPathOf(value) {
  const path = String(value || '');

  return /^\/(?![\/\\])/.test(path) ? path : '';
}

/**
 * What the address says when the browser returns from an identity provider. The words a provider
 * or anybody else put in the address are never shown: only which case it is.
 */
export function readFederatedReturn(search = '') {
  const params = new URLSearchParams(search || '');
  const decision = params.get('decision') || '';
  const redirect = safeReturnPathOf(params.get('redirect'));

  if (params.get('error') || decision === 'deny') {
    return { kind: RETURN_KINDS.denied, decision: 'deny', reason: params.get('reason') || '' };
  }

  if (params.get('code')) {
    return { kind: RETURN_KINDS.code, code: params.get('code'), decision, redirect };
  }

  if (params.get('token') || params.get('session')) {
    return { kind: RETURN_KINDS.legacy, token: params.get('token'), session: params.get('session'), decision, redirect };
  }

  return { kind: RETURN_KINDS.empty };
}

/** The session a service from before left in the address, or null when it cannot be read. */
export function readLegacyReturnSession({ token = null, session = null, decode = (text) => atob(text) } = {}) {
  if (session) {
    try {
      return JSON.parse(decodeURIComponent(session));
    } catch (failure) {
      // Falls through to the token.
    }
  }

  if (!token) {
    return null;
  }

  try {
    const payload = JSON.parse(decode(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));

    return { token, identity: payload.identity, ...payload.payload };
  } catch (failure) {
    return null;
  }
}

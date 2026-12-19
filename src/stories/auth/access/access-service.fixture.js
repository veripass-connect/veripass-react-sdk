import axios from 'axios';

/**
 * Stands in for the service in the stories of the access screens: every request of the SDK is
 * answered from a script, so a story reaches any state without a backend. Stories only.
 */
const ok = (result) => ({ status: 200, data: { success: true, status: 200, result } });
const refused = (status, result = null, headers = {}) => ({ status: 401, data: { success: false, status, result }, headers });
/* A sign-in that owes a second proof: the ticket comes beside `result`, which is empty. */
const owes = (status, secondFactor) => ({
  status: 401,
  data: { success: false, status, result: null, second_factor: secondFactor },
  headers: {},
});

export const SECOND_FACTOR = {
  ticket: 'vat_story_ticket',
  methods: [
    { method: 'recovery_code' },
    { method: 'email_code', factor_id: 'factor-email', hint: 'l***@acme.co' },
    { method: 'passkey' },
    { method: 'authenticator' },
  ],
};

export const ACCESS_ANSWERS = {
  options: {
    open: ok({
      organization_name: 'Acme S.A.S.',
      providers: [],
      methods: { password: true, email_code: true, passkey: true },
      is_external_only: false,
    }),
    withProviders: ok({
      organization_name: 'Acme S.A.S.',
      providers: [
        { id: 'idp-entra', name: null, provider_type: { name: 'entra_oidc', title: 'Microsoft Entra ID' } },
        { id: 'idp-okta', name: 'Acme SSO', provider_type: { name: 'oidc', title: 'OpenID Connect' } },
      ],
      methods: { password: true, email_code: true, passkey: true },
      is_external_only: false,
    }),
    passwordOnly: ok({
      organization_name: 'Acme S.A.S.',
      providers: [],
      methods: { password: true, email_code: true, passkey: false },
      is_external_only: false,
    }),
    providerOnly: ok({
      organization_name: 'Acme S.A.S.',
      providers: [{ id: 'idp-entra', name: null, provider_type: { name: 'entra_oidc', title: 'Microsoft Entra ID' } }],
      methods: { password: false, email_code: false, passkey: false },
      is_external_only: true,
    }),
    /* Two passwords: the one of Veripass and the one of the directory of the office. */
    withDirectory: ok({
      organization_name: 'Acme S.A.S.',
      providers: [],
      directories: [{ id: 'idp-ldap', name: 'Directorio de la oficina', identifier: 'email' }],
      methods: { password: true, email_code: true, passkey: true, directory_password: true },
      is_external_only: false,
    }),
    /* The directory names its people by a user of its own. */
    withDirectoryUser: ok({
      organization_name: 'Acme S.A.S.',
      providers: [],
      directories: [{ id: 'idp-ldap', name: 'Directorio de la oficina', identifier: 'username' }],
      methods: { password: true, email_code: true, passkey: true, directory_password: true },
      is_external_only: false,
    }),
    directoryOnly: ok({
      organization_name: 'Acme S.A.S.',
      providers: [],
      directories: [{ id: 'idp-ldap', name: 'Directorio de la oficina', identifier: 'email' }],
      methods: { password: false, email_code: false, passkey: false, directory_password: true },
      is_external_only: true,
    }),
  },
  directoryUnavailable: refused(502),
  signedIn: ok({ token: 'story-access-token', identity: 'usr-story', profile: { display_name: 'Laura Gómez' } }),
  wrongPassword: refused(464),
  tooManyAttempts: { status: 429, data: { success: false, status: 429, result: null }, headers: { 'retry-after': '30' } },
  secondStep: owes(468, SECOND_FACTOR),
  emailProof: owes(471, { ticket: 'vat_story_proof', methods: [{ method: 'email_code', hint: 'l***@acme.co' }] }),
  denied: refused(470),
  wrongCode: refused(469),
  codeSent: ok({ challenge_id: 'challenge-story', expires_at: null, channel: 'email' }),
  signUpCodeSent: ok({ verification: { challenge_id: 'challenge-sign-up', expires_at: null, channel: 'email' } }),
  accountOpened: ok({ id: 'usr-story', profile: { display_name: 'Laura Gómez', primary_email_address: 'laura.gomez@acme.co' } }),
  refusedPassword: refused(400),
  resetAccepted: ok({ accepted: true }),
  passwordSaved: ok({ updated: true }),
  invalidLink: refused(401),
  accountProtected: ok({ protected: true, token: 'story-reset-token' }),
  unreachable: { status: 0 },
};

const ROUTES = [
  ['/security/signup/code/verify', 'signUpCodeVerify'],
  ['/security/signup/code', 'signUpCode'],
  ['/security/auth/register-app', 'registerApp'],
  ['/security/signup/standard/verify', 'signUpVerify'],
  ['/security/signup/standard', 'signUp'],
  ['/security/password/reset/standard', 'reset'],
  ['/security/password/new/standard', 'newPassword'],
  ['/security/password/protect', 'protect'],
  ['/security/auth/federated/exchange', 'exchange'],
  ['/security/session', 'session'],
  ['/security/auth/options', 'options'],
  ['/security/signin/second-factor/code', 'secondCode'],
  ['/security/signin/second-factor', 'second'],
  ['/security/signin/code/verify', 'codeVerify'],
  ['/security/signin/code', 'code'],
  ['/security/signin/standard', 'password'],
];
const DEFAULT_SCRIPT = {
  options: ACCESS_ANSWERS.options.withProviders,
  password: ACCESS_ANSWERS.signedIn,
  code: ACCESS_ANSWERS.codeSent,
  codeVerify: ACCESS_ANSWERS.signedIn,
  secondCode: ACCESS_ANSWERS.codeSent,
  second: ACCESS_ANSWERS.signedIn,
  signUp: ACCESS_ANSWERS.signUpCodeSent,
  signUpVerify: ACCESS_ANSWERS.accountOpened,
  signUpCode: ACCESS_ANSWERS.signUpCodeSent,
  signUpCodeVerify: ACCESS_ANSWERS.accountOpened,
  registerApp: ACCESS_ANSWERS.signedIn,
  reset: ACCESS_ANSWERS.resetAccepted,
  newPassword: ACCESS_ANSWERS.passwordSaved,
  protect: ACCESS_ANSWERS.accountProtected,
  exchange: ACCESS_ANSWERS.signedIn,
  session: ACCESS_ANSWERS.resetAccepted,
};

/** What the screens sent, by route, for a story that checks it. Emptied by every story. */
export const ACCESS_REQUESTS = [];

const bodyOf = (config) => {
  try {
    return typeof config.data === 'string' ? JSON.parse(config.data) : config.data || null;
  } catch (error) {
    return null;
  }
};

export function installAccessService(script = {}) {
  const answers = { ...DEFAULT_SCRIPT, ...script };

  ACCESS_REQUESTS.length = 0;

  axios.defaults.adapter = async (config) => {
    const address = `${config.baseURL || ''}${config.url || ''}`;
    const route = ROUTES.find(([path]) => address.includes(path));
    const answer = (route && answers[route[1]]) || { status: 404, data: { success: false, status: 404, result: null } };

    ACCESS_REQUESTS.push({ route: route?.[1] || null, body: bodyOf(config) });

    const response = { status: answer.status, statusText: '', data: answer.data, headers: answer.headers || {}, config };

    await new Promise((resolve) => setTimeout(resolve, answers.delay || 150));

    if (answer.status === 0) {
      throw Object.assign(new Error('Network Error'), { config, isAxiosError: true, code: 'ERR_NETWORK' });
    }

    if (answer.status >= 400) {
      throw Object.assign(new Error(`Request failed with status code ${answer.status}`), {
        response,
        config,
        isAxiosError: true,
      });
    }

    return response;
  };
}

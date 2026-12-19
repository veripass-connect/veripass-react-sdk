import BaseApi from '../../base/api.service';
import { saveVeripassConnection } from '../../../config/veripass-connection';

export default class AuthStandardService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      signUpStandard: '/security/signup/standard',
      signUpVerify: '/security/signup/standard/verify',
      signUpCode: '/security/signup/code',
      signUpCodeVerify: '/security/signup/code/verify',
      signInStandard: '/security/signin/standard',
      switchContext: '/security/auth/switch-context',
      registerApp: '/security/auth/register-app',
      joinOrganization: '/security/auth/join-organization',
      emailRecoverPassword: '/security/password/reset/standard',
      update: '/security/password/new/standard',
      protect: '/security/password/protect',
      logout: '/security/session',
      signInCode: '/security/signin/code',
      signInCodeVerify: '/security/signin/code/verify',
      signInPasskey: '/security/signin/passkey',
      passkeyAuthenticationOptions: '/security/passkey/authentication/options',
      secondFactor: '/security/signin/second-factor',
      secondFactorCode: '/security/signin/second-factor/code',
    };
    this.settings = args?.settings || {};
  }

  // Self-service: grant the minimum-privilege member role for the api-key's app to an already
  // established identity (the needs_app_registration path). Body: { identity: <user_id> }.
  async registerApp(payload) {
    return super.post(payload, {
      endpoint: this.serviceEndpoints.registerApp,
      ...this.settings,
      session: true,
    });
  }

  // Self-service: grant baseline membership in the api-key's organization for an established identity
  // (the needs_organization_join path). Body: { identity: <user_id>, organization_id? }.
  async joinOrganization(payload) {
    return super.post(payload, {
      endpoint: this.serviceEndpoints.joinOrganization,
      ...this.settings,
      session: true,
    });
  }

  /**
   * `{ email, password }`. Under the auth contract v2 it answers `verification: { challenge_id, expires_at, channel }`
   * and opens nothing yet: the account is opened by `verifySignUp`. The answer is the same for an address that
   * already has an account. Without the contract, a service that only reports answers the account at once.
   */
  async signUpStandard(payload) {
    return super.post(payload, {
      endpoint: this.serviceEndpoints.signUpStandard,
      ...this.settings,
    });
  }

  /**
   * `{ email, challenge_id, code, password }`: opens the account with the code sent to the address. The password
   * that counts is this one, so the screen keeps it in memory between the two steps and never stores it.
   * Answers the account and leaves its access ticket ready for the onboarding; 400 for a wrong or expired code.
   */
  async verifySignUp(payload) {
    return super.post(payload, {
      endpoint: this.serviceEndpoints.signUpVerify,
      ...this.settings,
    });
  }

  /**
   * `{ email }`: the quick sign-up. Answers `verification: { challenge_id, expires_at, channel }` and opens nothing
   * yet. The answer is the same for an address that already has an account, and no code is sent to it.
   */
  async signUpWithCode(payload) {
    return super.post(payload, {
      endpoint: this.serviceEndpoints.signUpCode,
      ...this.settings,
    });
  }

  /**
   * `{ email, challenge_id, code }`: opens the account, without a password, with the code sent to the address.
   * Answers the account and leaves its access ticket ready for the next step; 400 for a wrong or expired code.
   */
  async verifySignUpCode(payload) {
    return super.post(payload, {
      endpoint: this.serviceEndpoints.signUpCodeVerify,
      ...this.settings,
    });
  }

  async signInStandard(payload) {
    const response = await super.post(payload, {
      endpoint: this.serviceEndpoints.signInStandard,
      ...this.settings,
    });

    return this.rememberConnection(response);
  }

  /** Remembers where and with which key the person signed in, so later calls on their behalf reach the same service. */
  rememberConnection(response) {
    if (response?.result?.token) {
      saveVeripassConnection({
        baseUrl: this.resolveBaseUrl(),
        apiKey: this.api_key,
        environment: this.settings?.environment,
      });
    }

    return response;
  }

  /** Sends a sign-in code to `{ email }`. Answers a `challenge_id` whether or not the account exists. */
  async sendSignInCode(payload) {
    return super.post(payload, {
      endpoint: this.serviceEndpoints.signInCode,
      ...this.settings,
    });
  }

  /** Signs in with `{ email, challenge_id, code }`. A wrong code answers like a wrong password. */
  async signInWithCode(payload) {
    const response = await super.post(payload, {
      endpoint: this.serviceEndpoints.signInCodeVerify,
      ...this.settings,
    });

    return this.rememberConnection(response);
  }

  /** Answers `ceremony_id` and `options` for `navigator.credentials.get`. */
  async startPasskeyAuthentication(payload = {}) {
    return super.post(payload, {
      endpoint: this.serviceEndpoints.passkeyAuthenticationOptions,
      ...this.settings,
    });
  }

  /** Signs in with `{ ceremony_id, response }`: what the browser answered, as JSON. */
  async signInWithPasskey(payload) {
    const response = await super.post(payload, {
      endpoint: this.serviceEndpoints.signInPasskey,
      ...this.settings,
    });

    return this.rememberConnection(response);
  }

  /** Sends the code of a second step: `{ ticket, method: 'email_code' | 'phone_code', factor_id }`. Answers a `challenge_id`. */
  async sendSecondFactorCode(payload) {
    return super.post(payload, {
      endpoint: this.serviceEndpoints.secondFactorCode,
      ...this.settings,
    });
  }

  /**
   * Finishes a sign-in that answered 468: `{ ticket, method }` with its proof (`code`, `challenge_id` and
   * `code`, `ceremony_id` and `response`, or `password`).
   */
  async signInSecondFactor(payload) {
    const response = await super.post(payload, {
      endpoint: this.serviceEndpoints.secondFactor,
      ...this.settings,
    });

    return this.rememberConnection(response);
  }

  // Acts on behalf of the signed-in person (Bearer token + the host api-key remembered at sign-in).
  async switchContext(payload) {
    return super.post(payload, {
      endpoint: this.serviceEndpoints.switchContext,
      ...this.settings,
      session: true,
    });
  }

  /** Closes the session on the service. `{}` closes the current one; the browser's copy is cleared by `useAuth().logout`. */
  async logout(payload = {}) {
    return super.delete(payload || {}, {
      endpoint: this.serviceEndpoints.logout,
      ...this.settings,
      session: true,
    });
  }

  async emailRecoverPassword(payload) {
    return super.post(payload, {
      endpoint: this.serviceEndpoints.emailRecoverPassword,
      ...this.settings,
    });
  }

  async newPassword(payload) {
    return super.update(payload, {
      endpoint: this.serviceEndpoints.update,
      ...this.settings,
    });
  }

  /**
   * The link "it was not me" of a notice: closes every session of the account and answers the
   * one-use token that sets a new password.
   * @param {{ token: string }} payload
   */
  async protectAccount(payload) {
    return super.post(payload, {
      endpoint: this.serviceEndpoints.protect,
      ...this.settings,
    });
  }
}

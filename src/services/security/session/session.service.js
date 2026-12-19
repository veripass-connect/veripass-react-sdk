import BaseApi from '../../base/api.service';

/**
 * The sessions of the signed-in person: list them, close one or all, and prove who they are again
 * before a sensitive action (step-up).
 */
export default class SessionService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      get: '/security/session/',
      close: '/security/session',
      stepUp: '/security/session/step-up',
      stepUpCode: '/security/session/step-up/code',
    };
    this.settings = args?.settings || {};
  }

  /** Selectors: `mine` (every open session) and `current`. */
  async get({ queryselector = 'mine', ...query } = {}) {
    return super.getByParameters(
      { queryselector, ...query },
      {
        endpoint: this.serviceEndpoints.get,
        ...this.settings,
        session: true,
      },
    );
  }

  /** Closes the current session with `{}`, one of the person's sessions with `{ id }`, or all of them with `{ all: true }`. */
  async close(payload = {}) {
    return super.delete(payload, {
      endpoint: this.serviceEndpoints.close,
      ...this.settings,
      session: true,
    });
  }

  /** Sends a code for `{ method: 'email_code' | 'phone_code', factor_id }` and answers a `challenge_id`. */
  async sendStepUpCode(payload = {}) {
    return super.post(payload, {
      endpoint: this.serviceEndpoints.stepUpCode,
      ...this.settings,
      session: true,
    });
  }

  /** Proves it again: `{ method }` with `code`, `challenge_id` and `code`, `ceremony_id` and `response`, or `password`. */
  async stepUp(payload = {}) {
    return super.post(payload, {
      endpoint: this.serviceEndpoints.stepUp,
      ...this.settings,
      session: true,
    });
  }
}

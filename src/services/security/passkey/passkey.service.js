import BaseApi from '../../base/api.service';

/**
 * The passkeys of the signed-in person. The ceremony itself runs in the browser: see `utils/webauthn`.
 */
export default class PasskeyService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      get: '/security/passkey/',
      registrationOptions: '/security/passkey/registration/options',
      registrationVerify: '/security/passkey/registration/verify',
      delete: '/security/passkey',
    };
    this.settings = args?.settings || {};
  }

  /** Selector `mine`: the passkeys, without their public keys. */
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

  /** Answers `ceremony_id` and `options` for `navigator.credentials.create`. */
  async startRegistration(payload = {}) {
    return super.post(payload, {
      endpoint: this.serviceEndpoints.registrationOptions,
      ...this.settings,
      session: true,
    });
  }

  /** `{ ceremony_id, response, label }`: what the browser answered, as JSON. */
  async finishRegistration(payload = {}) {
    return super.post(payload, {
      endpoint: this.serviceEndpoints.registrationVerify,
      ...this.settings,
      session: true,
    });
  }

  /** Removes a passkey: `{ id }`. */
  async remove(payload = {}) {
    return super.delete(payload, {
      endpoint: this.serviceEndpoints.delete,
      ...this.settings,
      session: true,
    });
  }
}

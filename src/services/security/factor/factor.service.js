import BaseApi from '../../base/api.service';

/**
 * The second-step factors of the signed-in person: authenticator app, code by e-mail, code by phone.
 */
export default class FactorService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      get: '/security/factor/',
      create: '/security/factor',
      confirm: '/security/factor/confirm',
      delete: '/security/factor',
    };
    this.settings = args?.settings || {};
  }

  /** Selectors: `mine` and `catalogs`. */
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

  /** Starts a factor: `{ kind, label?, phone_number? }`. An authenticator answers what its app needs once. */
  async create(payload = {}) {
    return super.post(payload, {
      endpoint: this.serviceEndpoints.create,
      ...this.settings,
      session: true,
    });
  }

  /** Confirms it with its first code: `{ id, code }`, plus `challenge_id` when the code was sent. */
  async confirm(payload = {}) {
    return super.post(payload, {
      endpoint: this.serviceEndpoints.confirm,
      ...this.settings,
      session: true,
    });
  }

  /** Removes a factor: `{ id }`. */
  async remove(payload = {}) {
    return super.delete(payload, {
      endpoint: this.serviceEndpoints.delete,
      ...this.settings,
      session: true,
    });
  }
}

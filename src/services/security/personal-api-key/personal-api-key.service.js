import BaseApi from '../../base/api.service';

/**
 * The personal API keys of the signed-in person. The key is readable once, when it is created.
 */
export default class PersonalApiKeyService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      get: '/security/personal-api-key/',
      create: '/security/personal-api-key',
      delete: '/security/personal-api-key',
    };
    this.settings = args?.settings || {};
  }

  /** Selectors: `mine` and `id` (`search`). */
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

  /** `{ name, scopes, organization_id?, expires_at? | expires_in_days? }`. The answer is the only time the key is readable. */
  async create(payload = {}) {
    return super.post(payload, {
      endpoint: this.serviceEndpoints.create,
      ...this.settings,
      session: true,
    });
  }

  /** Revokes a key at once: `{ id }`. */
  async remove(payload = {}) {
    return super.delete(payload, {
      endpoint: this.serviceEndpoints.delete,
      ...this.settings,
      session: true,
    });
  }
}

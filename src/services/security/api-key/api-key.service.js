import BaseApi from '../../base/api.service';

export default class ApiKeyService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      get: '/security/api-key/',
      create: '/security/api-key',
      update: '/security/api-key',
      delete: '/security/api-key',
    };
    this.settings = args?.settings || {};
  }

  async getByParameters(payload) {
    return super.getByParameters(payload, {
      endpoint: this.serviceEndpoints.get,
      ...this.settings,
    });
  }

  async update(payload) {
    return super.update(payload, {
      endpoint: this.serviceEndpoints.update,
      ...this.settings,
    });
  }

  async create(payload) {
    return super.create(payload, {
      endpoint: this.serviceEndpoints.create,
      ...this.settings,
    });
  }

  async delete(payload) {
    return super.delete(payload, {
      endpoint: this.serviceEndpoints.delete,
      ...this.settings,
    });
  }

  /** The keys of an organization, for the person in front of the screen: `organization-id` (`search`). */
  async list({ queryselector = 'organization-id', ...query } = {}) {
    return super.getByParameters({ queryselector, ...query }, { endpoint: this.serviceEndpoints.get, ...this.settings, session: true });
  }

  /** `{ organization_id, project_id, name, kind?, app_id?, expires_at? }`. The answer is the only time `key` is readable. */
  async issue(payload = {}) {
    return super.post(payload, { endpoint: this.serviceEndpoints.create, ...this.settings, session: true });
  }

  /** Revokes a key at once: `{ id }`. */
  async revoke(payload = {}) {
    return super.delete(payload, { endpoint: this.serviceEndpoints.delete, ...this.settings, session: true });
  }
}

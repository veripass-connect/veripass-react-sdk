import BaseApi from '../../../base/api.service';

export default class OrganizationApplicationService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      get: '/organization/application/',
      create: '/organization/application',
      update: '/organization/application',
      delete: '/organization/application',
    };
    this.settings = args?.settings || {};
  }

  // With `session` and the `app-id` selector, a host administrator lists every organization linked to the host app.
  async getByParameters(payload, { session } = {}) {
    return super.getByParameters(payload, {
      endpoint: this.serviceEndpoints.get,
      ...this.settings,
      // Not said by the caller: the auth contract of the host decides (v2 carries the person on every call).
      ...(session === undefined ? {} : { session }),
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
}

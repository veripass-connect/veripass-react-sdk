import BaseApi from '../../base/api.service';

/**
 * The security rules of an organization, starting with who must use a second step.
 */
export default class OrganizationPolicyService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      get: '/security/organization-policy/',
      update: '/security/organization-policy',
    };
    this.settings = args?.settings || {};
  }

  /** Selectors: `organization-id` (`search`) and `catalogs`. */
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

  /** `{ organization_id, second_factor, ... }`. Asks for a recent proof (step-up). */
  async update(payload = {}) {
    return super.patch(payload, {
      endpoint: this.serviceEndpoints.update,
      ...this.settings,
      session: true,
    });
  }
}

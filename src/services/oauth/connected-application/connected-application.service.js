import BaseApi from '../../base/api.service';

/**
 * The applications the signed-in person allowed to act with their account (OAuth consents).
 */
export default class ConnectedApplicationService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      get: '/oauth-registry/connected-application/',
      delete: '/oauth-registry/connected-application',
    };
    this.settings = args?.settings || {};
  }

  /** Selector `mine`: application, organization, what it may do and since when. */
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

  /** Disconnects one: `{ id }`. Its tokens stop working at once. */
  async remove(payload = {}) {
    return super.delete(payload, {
      endpoint: this.serviceEndpoints.delete,
      ...this.settings,
      session: true,
    });
  }
}

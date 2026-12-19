import BaseApi from '../../base/api.service';

/**
 * The browsers and devices the service remembers for the signed-in person.
 */
export default class KnownDeviceService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      get: '/security/known-device/',
      delete: '/security/known-device/',
    };
    this.settings = args?.settings || {};
  }

  /** Selector `mine`. */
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

  /** Forgets a device: `{ id }`. */
  async remove(payload = {}) {
    return super.delete(payload, {
      endpoint: this.serviceEndpoints.delete,
      ...this.settings,
      session: true,
    });
  }
}

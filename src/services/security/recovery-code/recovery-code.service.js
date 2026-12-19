import BaseApi from '../../base/api.service';

/**
 * The recovery codes of the signed-in person. They are shown once, when they are created.
 */
export default class RecoveryCodeService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      get: '/security/recovery-code/',
      create: '/security/recovery-code',
    };
    this.settings = args?.settings || {};
  }

  /** Selector `mine`: how many are left and when they were made, never the codes. */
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

  /** Makes a new set and retires the previous one. The answer is the only time the codes are readable. */
  async create(payload = {}) {
    return super.post(payload, {
      endpoint: this.serviceEndpoints.create,
      ...this.settings,
      session: true,
    });
  }
}

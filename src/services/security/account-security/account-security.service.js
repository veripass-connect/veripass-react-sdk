import BaseApi from '../../base/api.service';

/**
 * What the security panel of the signed-in person cannot learn from the other lists: their
 * password, how this session was opened and what their organization asks. And the change of the
 * password itself.
 */
export default class AccountSecurityService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      get: '/security/account-security/',
      password: '/security/password',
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

  /** `{ password }`: the person changes their own password. Asks for a recent proof (401 with `transport.stepUp`). */
  async changePassword(payload = {}) {
    return super.patch(payload, {
      endpoint: this.serviceEndpoints.password,
      ...this.settings,
      session: true,
    });
  }
}

import BaseApi from '../../base/api.service';

/**
 * Renewal of short tokens (token contract 2). The refresh token is the credential: no session header.
 */
export default class TokenService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      refresh: '/security/token/refresh',
    };
    this.settings = args?.settings || {};
  }

  /**
   * `{ refresh_token }` for a new pair. 409: another tab just renewed, use its pair. 401: sign in again.
   * Under a protected session the request carries a proof of this browser's key made for that very token.
   */
  async refresh(payload = {}) {
    return super.post(payload, {
      endpoint: this.serviceEndpoints.refresh,
      proofFor: payload.refresh_token,
      ...this.settings,
    });
  }
}

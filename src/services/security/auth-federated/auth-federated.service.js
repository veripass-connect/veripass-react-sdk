import BaseApi from '../../base/api.service';

/**
 * Sign-in through a connector of an organization (OIDC, OAuth 2.0, Entra): what to offer, where to send
 * the browser, and the exchange of the one-use code it comes back with.
 */
export default class AuthFederatedService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      getAuthOptions: '/security/auth/options/',
      authorize: '/security/auth/federated/authorize',
      exchange: '/security/auth/federated/exchange',
    };
    this.settings = args?.settings || {};
  }

  /** Selectors: `organization`, `slug` and `email-domain` (`search`). Answers `providers` and `methods`. */
  async getAuthOptions({ queryselector = 'mine', ...query } = {}) {
    return super.getByParameters(
      { queryselector, ...query },
      {
        endpoint: this.serviceEndpoints.getAuthOptions,
        // An organization or a domain without providers of its own answers 404: the default methods apply.
        expectedStatuses: [404],
        ...this.settings,
      },
    );
  }

  /** `{ provider_id, redirect_after_login, login_hint?, binding_challenge }`, or `organization_id` / `organization_slug` with `provider_type`. Answers `redirect_url`. */
  async authorize(payload = {}) {
    return super.post(payload, {
      endpoint: this.serviceEndpoints.authorize,
      ...this.settings,
    });
  }

  /** `{ code, binding_verifier }`: the code of the return address and the secret this browser kept at the start. Answers a session, a ticket or a second step. */
  async exchange(payload = {}) {
    return super.post(payload, {
      endpoint: this.serviceEndpoints.exchange,
      ...this.settings,
    });
  }
}

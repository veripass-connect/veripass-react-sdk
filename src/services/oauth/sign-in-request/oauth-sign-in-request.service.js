import BaseApi from '../../base/api.service';

/**
 * The sign-in of an OAuth flow done on the access page of a product (KI-59): the provider sends the
 * browser there with a ticket of one use, the person signs in with any method, and the page hands
 * the session it opened back to the flow.
 */
export default class OauthSignInRequestService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      describe: '/oauth-registry/sign-in-request/describe',
      complete: '/oauth-registry/sign-in-request/complete',
    };
    this.settings = args?.settings || {};
    this.bearer = '';
  }

  /** The session just opened travels in this call only: it is not the session of the product. */
  request(settings = null) {
    const client = super.request(settings);

    if (this.bearer) {
      client.defaults.headers.Authorization = `Bearer ${this.bearer}`;
    }

    return client;
  }

  /** `{ ticket }` answers `{ application }`; the message of a failure is the name of the problem. */
  async describe({ ticket }) {
    return super.post({ ticket }, { endpoint: this.serviceEndpoints.describe, ...this.settings, session: false });
  }

  /** `{ ticket, token }`, the token of the session just opened, answers `{ return_to }`. */
  async complete({ ticket, token }) {
    this.bearer = token || '';

    try {
      return await super.post({ ticket }, { endpoint: this.serviceEndpoints.complete, ...this.settings, session: false });
    } finally {
      this.bearer = '';
    }
  }
}

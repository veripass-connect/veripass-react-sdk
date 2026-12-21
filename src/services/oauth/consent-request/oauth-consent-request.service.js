import BaseApi from '../../base/api.service';

/**
 * The consent of an OAuth flow asked on the page of a product: veripass.me for what a person gives
 * of themselves, the portal for what they give in an organization. The page holds the api-key of
 * its product and the ticket of one use the provider sent the browser with; nobody is signed in.
 */
export default class OauthConsentRequestService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      describe: '/oauth-registry/consent-request/describe',
      decide: '/oauth-registry/consent-request/decide',
    };
    this.settings = args?.settings || {};
  }

  /** `{ ticket }` answers `{ consent, page }`; the message of a failure is the name of the problem. */
  async describe({ ticket }) {
    return super.post({ ticket }, { endpoint: this.serviceEndpoints.describe, ...this.settings });
  }

  /**
   * `{ ticket, decision, organizationId }` answers `{ return_to }`, or `{ problem, ticket }` to choose again.
   * Without `organizationId` (a personal consent) no organization is sent.
   */
  async decide({ ticket, decision, organizationId }) {
    return super.post(
      { ticket, decision, ...(organizationId ? { organization_id: organizationId } : {}) },
      { endpoint: this.serviceEndpoints.decide, ...this.settings },
    );
  }
}

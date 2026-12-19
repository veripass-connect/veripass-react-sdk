import BaseApi from '../../base/api.service';

/** Every call acts for the person in front of the screen. */
const sessionOptions = (service, endpoint) => ({ endpoint, ...service.settings, session: true });

/**
 * What the people of an organization allowed applications to do with their account, for whoever
 * administers its applications. A person's own are in `ConnectedApplicationService`.
 */
export default class OauthConsentService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      get: '/oauth-registry/consent/',
      write: '/oauth-registry/consent',
    };
    this.settings = args?.settings || {};
  }

  /** Selectors: `organization-id` and `id` (`search`), `catalogs` (`statuses`, `end_reasons`). */
  async get({ queryselector, ...query } = {}) {
    return super.getByParameters({ queryselector, ...query }, sessionOptions(this, this.serviceEndpoints.get));
  }

  /** Takes an access away: `{ id }`. The application gets no new token for that person. */
  async remove(payload = {}) {
    return super.delete(payload, sessionOptions(this, this.serviceEndpoints.write));
  }
}

import BaseApi from '../../base/api.service';

/** Every call acts for the person in front of the screen. */
const sessionOptions = (service, endpoint) => ({ endpoint, ...service.settings, session: true });

/**
 * The email domains an organization proved it owns. A provider and the directory only bring in
 * people of a proved domain.
 */
export default class OrganizationDomainService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      get: '/security/organization-domain/',
      write: '/security/organization-domain',
    };
    this.settings = args?.settings || {};
  }

  /** Selectors: `organization-id` and `id` (`search`), `catalogs`. */
  async get({ queryselector, ...query } = {}) {
    return super.getByParameters({ queryselector, ...query }, sessionOptions(this, this.serviceEndpoints.get));
  }

  /** Claims a domain: `{ organization_id, domain }`. The answer carries the DNS record to publish. */
  async create(payload = {}) {
    return super.post(payload, sessionOptions(this, this.serviceEndpoints.write));
  }

  /** Looks for the DNS record of a claim: `{ id }`. */
  async verify(payload = {}) {
    return super.post(payload, sessionOptions(this, `${this.serviceEndpoints.write}/verify`));
  }

  /** `{ id }`. The domain is free again. */
  async remove(payload = {}) {
    return super.delete(payload, sessionOptions(this, this.serviceEndpoints.write));
  }
}

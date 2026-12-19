import BaseApi from '../../base/api.service';

/** Every call acts for the person in front of the screen. */
const sessionOptions = (service, endpoint) => ({ endpoint, ...service.settings, session: true });

/**
 * The keys a directory (Entra ID, Okta, Google Workspace) uses to add and remove the people and
 * teams of an organization by SCIM 2.0. A key is readable once, when it is created.
 */
export default class ScimTokenService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      get: '/security/scim-token/',
      write: '/security/scim-token',
    };
    this.settings = args?.settings || {};
  }

  /** Selectors: `organization-id` (`search`) and `catalogs` (`is_enabled`, `address`, `max_tokens`). */
  async get({ queryselector, ...query } = {}) {
    return super.getByParameters({ queryselector, ...query }, sessionOptions(this, this.serviceEndpoints.get));
  }

  /** `{ organization_id, name, expires_at? }`. The answer is the only time `key` is readable. */
  async create(payload = {}) {
    return super.post(payload, sessionOptions(this, this.serviceEndpoints.write));
  }

  /** Revokes a key at once: `{ id }`. */
  async remove(payload = {}) {
    return super.delete(payload, sessionOptions(this, this.serviceEndpoints.write));
  }
}

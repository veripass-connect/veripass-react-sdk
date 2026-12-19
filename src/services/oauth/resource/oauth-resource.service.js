import BaseApi from '../../base/api.service';

/** Every call acts for the person in front of the screen. */
const sessionOptions = (service, endpoint) => ({ endpoint, ...service.settings, session: true });

/**
 * The APIs an organization protects with tokens of this service: what each one is called, the
 * permissions it offers and how long its tokens live.
 */
export default class OauthResourceService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      get: '/oauth-registry/resource/',
      write: '/oauth-registry/resource',
    };
    this.settings = args?.settings || {};
  }

  /** Selectors: `organization-id`, `id` and `identifier` (`search`), `platform`, `catalogs` (`signing_algorithms`). */
  async get({ queryselector, ...query } = {}) {
    return super.getByParameters({ queryselector, ...query }, sessionOptions(this, this.serviceEndpoints.get));
  }

  /** `{ organization_id, identifier, name, description?, permissions?, access_token_seconds?, signing_algorithm? }`. */
  async create(payload = {}) {
    return super.post(payload, sessionOptions(this, this.serviceEndpoints.write));
  }

  /** `{ id, ... }`. The identifier of a resource never changes. */
  async update(payload = {}) {
    return super.patch(payload, sessionOptions(this, this.serviceEndpoints.write));
  }

  /** `{ id }`. */
  async remove(payload = {}) {
    return super.delete(payload, sessionOptions(this, this.serviceEndpoints.write));
  }
}

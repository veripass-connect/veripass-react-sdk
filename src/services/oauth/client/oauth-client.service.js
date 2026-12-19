import BaseApi from '../../base/api.service';

/** Every call acts for the person in front of the screen. */
const sessionOptions = (service, endpoint) => ({ endpoint, ...service.settings, session: true });

/**
 * The OAuth clients of an organization: the applications its people sign in to and the services,
 * workflows and agents that sign in by themselves. A secret is readable once, when the client is
 * registered and each time it is rotated. Writes ask for a recent proof (step-up).
 */
export default class OauthClientService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      get: '/oauth-registry/client/',
      write: '/oauth-registry/client',
      secret: '/oauth-registry/client/secret',
    };
    this.settings = args?.settings || {};
  }

  /** Selectors: `organization-id` and `id` (`search`), `catalogs` (`kinds`, `owners`, `origins`, `statuses`). */
  async get({ queryselector, ...query } = {}) {
    return super.getByParameters({ queryselector, ...query }, sessionOptions(this, this.serviceEndpoints.get));
  }

  /** `{ organization_id, name, kind, description?, redirect_uris?, post_logout_redirect_uris?, permissions?, resources? }`. */
  async create(payload = {}) {
    return super.post(payload, sessionOptions(this, this.serviceEndpoints.write));
  }

  /** `{ id, ... }`. The kind and the organization of a client never change. */
  async update(payload = {}) {
    return super.patch(payload, sessionOptions(this, this.serviceEndpoints.write));
  }

  /** `{ id, keep_previous_seconds? }`. The answer is the only time the new `secret` is readable. */
  async rotateSecret(payload = {}) {
    return super.patch(payload, sessionOptions(this, this.serviceEndpoints.secret));
  }

  /** `{ id }`. Nobody signs in with it again and what people allowed it ends. */
  async remove(payload = {}) {
    return super.delete(payload, sessionOptions(this, this.serviceEndpoints.write));
  }
}

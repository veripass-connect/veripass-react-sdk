import BaseApi from '../../base/api.service';

/** Every call acts for the person in front of the screen. */
const sessionOptions = (service, endpoint) => ({ endpoint, ...service.settings, session: true });

/**
 * The access rules of an organization: under which conditions a sign-in or an action is refused,
 * or asks the person to verify first. A rule only restricts.
 */
export default class AccessRuleService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      get: '/security/access-rule/',
      write: '/security/access-rule',
    };
    this.settings = args?.settings || {};
  }

  /** Selectors: `organization-id` and `id` (`search`), `catalogs` (`organization_id`). */
  async get({ queryselector, ...query } = {}) {
    return super.getByParameters({ queryselector, ...query }, sessionOptions(this, this.serviceEndpoints.get));
  }

  /** `{ organization_id, name, effect, applies_to, conditions, is_enabled }`. */
  async create(payload = {}) {
    return super.post(payload, sessionOptions(this, this.serviceEndpoints.write));
  }

  /** `{ id, ... }`. `applies_to` and `conditions` are replaced whole when sent. */
  async update(payload = {}) {
    return super.patch(payload, sessionOptions(this, this.serviceEndpoints.write));
  }

  /** `{ id }`. */
  async remove(payload = {}) {
    return super.delete(payload, sessionOptions(this, this.serviceEndpoints.write));
  }

  /** Whether the person may do something here and now: `{ organization_id, permission }` answers `{ decision }`. */
  async evaluate(payload = {}) {
    return super.post(payload, sessionOptions(this, `${this.serviceEndpoints.write}/evaluate`));
  }
}

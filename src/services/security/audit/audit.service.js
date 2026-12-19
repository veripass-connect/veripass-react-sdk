import BaseApi from '../../base/api.service';

/** Every call acts for the person in front of the screen. */
const sessionOptions = (service, endpoint) => ({ endpoint, ...service.settings, session: true });

/**
 * The security log of an organization: what happened, who did it and from where. It is read,
 * verified and exported; no call writes, changes or deletes an entry.
 */
export default class SecurityAuditService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      get: '/security/audit/',
    };
    this.settings = args?.settings || {};
  }

  /**
   * Selectors:
   * - `organization-id` (`search`): the entries, newest first. Filters `action`, `outcome`,
   *   `actor` (a user id), `sequence`, `from`, `to` (milliseconds), `page`, `pageSize`.
   * - `id` (`search`): one entry.
   * - `seals`, `verify`, `export` (`from`), `keys` and `catalogs`, all with `organization_id`.
   *   Verifying and exporting are written in the log themselves.
   */
  async get({ queryselector, ...query } = {}) {
    return super.getByParameters({ queryselector, ...query }, sessionOptions(this, this.serviceEndpoints.get));
  }
}

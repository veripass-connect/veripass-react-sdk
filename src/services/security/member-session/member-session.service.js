import BaseApi from '../../base/api.service';

/**
 * The sessions the members of an organization have open in it, for who administers it: who is
 * inside, from which device, and closing those sessions.
 */
export default class MemberSessionService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      get: '/security/member-session/',
      close: '/security/member-session',
    };
    this.settings = args?.settings || {};
  }

  /**
   * Selectors: `organization-id` (`search` is the organization; `text`, `page`, `pageSize`) answers
   * the people who have it open, and `user-id` (`search` is the person, with `organization_id`)
   * answers the sessions of one of them.
   */
  async get({ queryselector = 'organization-id', ...query } = {}) {
    return super.getByParameters(
      { queryselector, ...query },
      {
        endpoint: this.serviceEndpoints.get,
        ...this.settings,
        session: true,
      },
    );
  }

  /** `{ organization_id, user_id }` closes every session of the person there; with `id`, that one. Asks for a recent proof. */
  async close(payload = {}) {
    return super.delete(payload, {
      endpoint: this.serviceEndpoints.close,
      ...this.settings,
      session: true,
    });
  }
}

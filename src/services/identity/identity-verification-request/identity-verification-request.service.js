import BaseApi from '../../base/api.service';

/**
 * The verification level of the people of an organization and the requests an administrator makes
 * for a person to verify their identity. A person is verified only from their own account: this
 * reads the level and asks, it never verifies.
 */
export default class IdentityVerificationRequestService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      people: '/identity/verification/people/',
      get: '/identity/verification/request/',
      create: '/identity/verification/request/',
      update: '/identity/verification/request/',
    };
    this.settings = args?.settings || {};
  }

  /**
   * The people of an organization with their level. `level` is `verified`, `basic` or `unverified`;
   * `text` looks in the name and the email. It takes the permissions to see the verification and to see the people.
   */
  async getPeople({ organizationId, level = '', text = '', page = 1, pageSize = 25 } = {}) {
    if (!organizationId) {
      return { success: false, message: 'Missing organization id', result: null };
    }

    return super.getByParameters(
      {
        queryselector: 'organization-id',
        search: organizationId,
        ...(level ? { level } : {}),
        ...(text ? { text } : {}),
        page,
        pageSize,
      },
      { endpoint: this.serviceEndpoints.people, ...this.settings, session: true, expectedStatuses: [403] },
    );
  }

  /** Selectors: `mine` (what organizations asked of the signed-in person) and `catalogs`. */
  async get({ queryselector = 'mine', ...query } = {}) {
    return super.getByParameters(
      { queryselector, ...query },
      { endpoint: this.serviceEndpoints.get, ...this.settings, session: true },
    );
  }

  /** Asks a person (`{ organization_id, user_id }`) or everyone who is missing (`{ organization_id, audience: 'missing' }`). */
  async create(payload = {}) {
    return super.post(payload, { endpoint: this.serviceEndpoints.create, ...this.settings, session: true });
  }

  /** The person puts away a request made to them: `{ id, request_status: 'dismissed' }`. */
  async update(payload = {}) {
    return super.patch(payload, { endpoint: this.serviceEndpoints.update, ...this.settings, session: true });
  }
}

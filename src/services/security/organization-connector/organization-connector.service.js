import BaseApi from '../../base/api.service';

/** Every call acts for the person in front of the screen. */
const sessionOptions = (service, endpoint) => ({ endpoint, ...service.settings, session: true });

/**
 * The identity providers an organization connected (OpenID Connect, OAuth 2.0, SAML, LDAP), for the
 * person in front of the screen. Reads never answer a secret: `has_client_secret` and
 * `has_bind_password` say whether one is stored. Writes ask for a recent proof (step-up).
 */
export default class OrganizationConnectorService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      get: '/security/organization-identity-provider/',
      write: '/security/organization-identity-provider',
    };
    this.settings = args?.settings || {};
  }

  /** Selectors: `organization-id` and `id` (`search`), `catalogs` and `service-provider` (`search`: a SAML connector). */
  async get({ queryselector, ...query } = {}) {
    return super.getByParameters({ queryselector, ...query }, sessionOptions(this, this.serviceEndpoints.get));
  }

  /** `{ organization_id, provider_type: { name }, auth_mode, display_name, oidc_config, claim_mapping }`. */
  async create(payload = {}) {
    return super.post(payload, sessionOptions(this, this.serviceEndpoints.write));
  }

  /** `{ id, ... }`. A secret left out keeps the stored one. */
  async update(payload = {}) {
    return super.patch(payload, sessionOptions(this, this.serviceEndpoints.write));
  }

  /** `{ id }`. The people who signed in through it keep their account. */
  async remove(payload = {}) {
    return super.delete(payload, sessionOptions(this, this.serviceEndpoints.write));
  }
}

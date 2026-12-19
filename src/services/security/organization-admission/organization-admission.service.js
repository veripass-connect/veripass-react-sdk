import BaseApi from '../../base/api.service';

/**
 * How the signed-in person gets into an organization: the ones they may join, the invitation they
 * answer, and the invitation a member writes.
 */
export default class OrganizationAdmissionService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      get: '/security/admission/',
      accept: '/security/admission/invitation/accept',
      decline: '/security/admission/invitation/decline',
      invitation: '/security/admission/invitation',
    };
    this.settings = args?.settings || {};
  }

  /** The organizations that invited the person or admit the domain of the email they proved. */
  async getJoinable() {
    return super.getByParameters({ queryselector: 'joinable' }, this.withSession(this.serviceEndpoints.get));
  }

  /** One invitation, by the `token` of its email or by its `id` when it comes from `getJoinable`. */
  async getInvitation({ token, id } = {}) {
    return super.getByParameters(
      { queryselector: 'invitation', ...(token ? { token } : { id }) },
      this.withSession(this.serviceEndpoints.get),
    );
  }

  /** `{ token }` or `{ id }`. Answers like a sign-in into the organization. */
  async acceptInvitation(payload) {
    return super.post(payload, this.withSession(this.serviceEndpoints.accept));
  }

  /** `{ token }` or `{ id }`. */
  async declineInvitation(payload) {
    return super.post(payload, this.withSession(this.serviceEndpoints.decline));
  }

  /** A member invites an address: `{ organization_id, email, position_title?, valid_days? }`. */
  async invite(payload) {
    return super.post(payload, this.withSession(this.serviceEndpoints.invitation));
  }

  /** A member takes back an invitation nobody answered: `{ id }`. */
  async revokeInvitation(payload) {
    return super.delete(payload, this.withSession(this.serviceEndpoints.invitation));
  }

  withSession(endpoint) {
    return { endpoint, ...this.settings, session: true };
  }
}

import BaseApi from '../../base/api.service';
import { describeFailure } from '../../base/transport-headers';

/**
 * The verification case of the signed-in person: level, country pack, document, and submission.
 */
export default class IdentityPersonVerificationService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      get: '/identity/verification/person/',
      update: '/identity/verification/person/',
      document: '/identity/verification/person/document',
      submit: '/identity/verification/person/submit',
      handoff: '/identity/verification/person/handoff',
      handoffOpen: '/identity/verification/person/handoff/open',
      handoffEnrolment: '/identity/verification/person/handoff/enrolment',
      handoffFace: '/identity/verification/person/handoff/face',
    };
    this.settings = args?.settings || {};
  }

  /** Selectors: `mine`, `country-packs`, `catalogs` and `handoff` (`search`: the id of a link). */
  async get({ queryselector = 'mine', ...query } = {}) {
    return super.getByParameters(
      { queryselector, ...query },
      {
        endpoint: this.serviceEndpoints.get,
        ...this.settings,
        session: true,
      },
    );
  }

  /** Opens or updates the case: `{ country_code, ... }`. */
  async update(payload = {}) {
    return super.patch(payload, {
      endpoint: this.serviceEndpoints.update,
      ...this.settings,
      session: true,
    });
  }

  /** `{ consent: true, images }`: a document capture to be read. A failure is not written to the console: it carries the images. */
  async readDocument(payload = {}) {
    return this.#postQuietly(payload, { ...this.settings, session: true }, this.serviceEndpoints.document);
  }

  /** `{ consent: true }`: sends the case to be decided. */
  async submit(payload = {}) {
    return super.post(payload, {
      endpoint: this.serviceEndpoints.submit,
      ...this.settings,
      session: true,
    });
  }

  /** `{ step: 'face' }`: a one-use link to continue that step on another device. Asks for a recent proof. */
  async createHandoff(payload = {}) {
    return super.post(payload, {
      endpoint: this.serviceEndpoints.handoff,
      ...this.settings,
      session: true,
    });
  }

  /** The state of a link of the signed-in person: `{ id }`. */
  async getHandoff({ id } = {}) {
    return this.get({ queryselector: 'handoff', search: id });
  }

  /** `{ id }`: takes a link back. From then on neither the link nor its pass work. */
  async cancelHandoff(payload = {}) {
    return super.delete(payload, {
      endpoint: this.serviceEndpoints.handoff,
      ...this.settings,
      session: true,
    });
  }

  /**
   * The second device trades the secret of the link for a pass: `{ token }`. It carries no session:
   * whoever holds the link is not signed in. 410 when the link was used or ran out of time.
   */
  async openHandoff(payload = {}) {
    return this.#postSecret(payload, this.serviceEndpoints.handoffOpen);
  }

  /** `{ pass, consent: true, locale? }`: starts the face enrolment of the person who made the link. */
  async startHandoffEnrolment(payload = {}) {
    return this.#postSecret(payload, this.serviceEndpoints.handoffEnrolment);
  }

  /** `{ pass, challenge_id, frames }`: the frames of each pose the challenge asked for. */
  async completeHandoffFace(payload = {}) {
    return this.#postSecret(payload, this.serviceEndpoints.handoffFace);
  }

  /**
   * A call whose body carries the secret of a link or its pass. It goes without the session, and a
   * failure is answered as an envelope without being written to the console: the failed request
   * carries the secret.
   */
  async #postSecret(payload, endpoint) {
    return this.#postQuietly(payload, { ...this.settings, session: false }, endpoint);
  }

  /** A post whose failure is answered as an envelope without being written to the console. */
  async #postQuietly(payload, settings, endpoint) {
    try {
      const result = await this.request(settings).post(this.urlBuilder({ endpoint }), payload);

      return result.data;
    } catch (error) {
      return describeFailure(error);
    }
  }
}

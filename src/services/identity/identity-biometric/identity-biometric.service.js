import BaseApi from '../../base/api.service';
import { describeFailure } from '../../base/transport-headers';

/**
 * Face and voice of the signed-in person: enrolment with consent, checks by challenge, deletion on request.
 */
export default class IdentityBiometricService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      get: '/identity/biometric/',
      enrolment: '/identity/biometric/enrolment',
      challenge: '/identity/biometric/challenge',
      face: '/identity/biometric/face',
      voice: '/identity/biometric/voice',
      delete: '/identity/biometric/',
    };
    this.settings = args?.settings || {};
  }

  /** Selectors: `mine`, `challenge` (`search`) and `catalogs`. */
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

  /** `{ modality, consent: true, locale? }`: answers a challenge to complete with samples. */
  async startEnrolment(payload = {}) {
    return super.post(payload, {
      endpoint: this.serviceEndpoints.enrolment,
      ...this.settings,
      session: true,
    });
  }

  /** `{ modality, locale? }`: a one-use challenge with its order and its deadline. */
  async startChallenge(payload = {}) {
    return super.post(payload, {
      endpoint: this.serviceEndpoints.challenge,
      ...this.settings,
      session: true,
    });
  }

  /** `{ challenge_id, frames }`: the frames of each pose the challenge asked for. */
  async completeFace(payload = {}) {
    return this.#postSamples(payload, this.serviceEndpoints.face);
  }

  /** `{ challenge_id, recordings }`: the phrases the challenge asked for. */
  async completeVoice(payload = {}) {
    return this.#postSamples(payload, this.serviceEndpoints.voice);
  }

  /** Erases what the person enrolled: `{ modality }`, or `{}` for all of it. */
  async remove(payload = {}) {
    return super.delete(payload, {
      endpoint: this.serviceEndpoints.delete,
      ...this.settings,
      session: true,
    });
  }

  /**
   * A call whose body carries face frames or voice recordings. A failure is answered as an envelope
   * without being written to the console: the failed request carries the samples and the session.
   */
  async #postSamples(payload, endpoint) {
    try {
      const settings = { ...this.settings, session: true };
      const result = await this.request(settings).post(this.urlBuilder({ endpoint }), payload);

      return result.data;
    } catch (error) {
      return describeFailure(error);
    }
  }
}

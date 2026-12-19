import BaseApi from '../../base/api.service';
import { describeFailure } from '../../base/transport-headers';

/**
 * Business verification (KYB) on behalf of the signed-in administrator of an organization.
 * Every call carries the session (Bearer) and the host api-key; Veripass decides the level automatically.
 * Each method resolves to the Link Loom envelope `{ success, result, message }`.
 */
export default class IdentityVerificationService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      countryPacks: '/identity/verification/country-packs',
      current: '/identity/verification/organization/current',
      submit: '/identity/verification/organization/submit',
      upload: '/storage/file/upload/single',
    };
    this.settings = { session: true, ...(args?.settings || {}) };
  }

  async getCountryPacks() {
    return this.#send({ method: 'get', endpoint: this.serviceEndpoints.countryPacks });
  }

  async getCurrent({ organizationId }) {
    if (!organizationId) {
      return { success: false, message: 'Missing organization id', result: null };
    }

    const query = `?organization_id=${encodeURIComponent(organizationId)}`;
    return this.#send({ method: 'get', endpoint: `${this.serviceEndpoints.current}${query}` });
  }

  async saveStep({ organizationId, step, data = {}, skipped = false }) {
    if (!organizationId || !step) {
      return { success: false, message: 'Missing organization id or step', result: null };
    }

    return this.#send({
      method: 'patch',
      endpoint: this.serviceEndpoints.current,
      body: { organization_id: organizationId, step, data, skipped },
    });
  }

  async submit({ organizationId }) {
    if (!organizationId) {
      return { success: false, message: 'Missing organization id', result: null };
    }

    return this.#send({
      method: 'post',
      endpoint: this.serviceEndpoints.submit,
      body: { organization_id: organizationId },
    });
  }

  /** Uploads one document file to storage; the envelope's `result.id` is the `file_id` to attach to the case. */
  async uploadDocument({ organizationId, file, kind }) {
    if (!organizationId || !file) {
      return { success: false, message: 'Missing organization id or file', result: null };
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', `organizations/${organizationId}/verification`);
    formData.append('organization_id', organizationId);
    formData.append('tags', `verification,${kind || 'document'}`);

    return this.#send({ method: 'post', endpoint: this.serviceEndpoints.upload, body: formData, timeout: 120000 });
  }

  async #send({ method, endpoint, body, timeout }) {
    try {
      const url = this.urlBuilder({ endpoint });
      const client = this.request({ ...this.settings, ...(timeout ? { timeout } : {}) });
      const response = method === 'get' ? await client.get(url) : await client[method](url, body);

      return response.data;
    } catch (error) {
      // A person who may not see the verification is answered 403: an answer, not a fault.
      if (error?.response?.status !== 403) {
        console.error(error);
      }

      return { result: null, ...describeFailure(error) };
    }
  }
}

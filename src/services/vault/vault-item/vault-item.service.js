import BaseApi from '../../base/api.service';

/**
 * The items of a vault (`/vault/items`): a wrapped key and a ciphertext each. Their kind, name and
 * content travel inside the ciphertext. A change names the `revision` it starts from; an older one
 * answers 409.
 */
export default class VaultItemService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      get: '/vault/items/',
      items: '/vault/items',
    };
    this.settings = args?.settings || {};
  }

  #session(endpoint) {
    return { endpoint, ...this.settings, session: true };
  }

  /** Selectors: `vault-id` with `search` (and `page`), `id` with `search`. */
  async get({ queryselector = 'vault-id', ...query } = {}) {
    return super.getByParameters({ queryselector, ...query }, this.#session(this.serviceEndpoints.get));
  }

  /** `{ vault_id, item_key_wrapped, ciphertext, key_version }`. */
  async create(payload = {}) {
    return super.create(payload, this.#session(this.serviceEndpoints.items));
  }

  /** `{ id, revision, item_key_wrapped, ciphertext, key_version }`. */
  async update(payload = {}) {
    return super.update(payload, this.#session(this.serviceEndpoints.items));
  }

  /** `{ id, revision }`: the ciphertext and the wrapped key are erased. */
  async delete(payload = {}) {
    return super.delete(payload, this.#session(this.serviceEndpoints.items));
  }
}

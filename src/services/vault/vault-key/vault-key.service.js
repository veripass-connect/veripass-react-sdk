import BaseApi from '../../base/api.service';

/**
 * The keys of the vault of the signed-in person (`/vault/user-key`): her public key in clear and her
 * private key only wrapped, made on her device. The server never sees the phrase or the private key.
 */
export default class VaultKeyService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      get: '/vault/user-key/',
      keys: '/vault/user-key',
      passkeyUnlocks: '/vault/passkey-unlocks',
    };
    this.settings = args?.settings || {};
  }

  #session(endpoint, extra = {}) {
    return { endpoint, ...this.settings, session: true, ...extra };
  }

  /** Selector `mine`: the keys of the person; 404 while she has none. */
  async get({ queryselector = 'mine', ...query } = {}) {
    return super.getByParameters(
      { queryselector, ...query },
      this.#session(this.serviceEndpoints.get, { expectedStatuses: [404] }),
    );
  }

  /** The public key of a person the caller shares `organization_id` with, to seal the key of a vault for her. */
  async getPublic({ user_id, organization_id }) {
    return this.get({ queryselector: 'public', user_id, organization_id });
  }

  /** `{ public_key, private_key_wrapped, private_key_recovery_wrapped, kdf, format_version }`, once per person. */
  async create(payload = {}) {
    return super.create(payload, this.#session(this.serviceEndpoints.keys));
  }

  /**
   * A copy of the private key wrapped with the PRF output of a passkey of the person:
   * `{ credential_id, label?, prf_salt, private_key_wrapped, format_version }`. One per passkey, at
   * most 10. Asks for a recent proof. The server never sees the PRF output.
   */
  async addPasskeyUnlock(payload = {}) {
    return super.post(payload, this.#session(this.serviceEndpoints.passkeyUnlocks));
  }

  /** `{ id }` or `{ credential_id }`. Asks for a recent proof. */
  async removePasskeyUnlock(payload = {}) {
    return super.delete(payload, this.#session(this.serviceEndpoints.passkeyUnlocks));
  }

  /** `{ id }`: the device opened the vault with this copy. */
  async markPasskeyUnlockUsed({ id }) {
    return super.post({ id }, this.#session(`${this.serviceEndpoints.passkeyUnlocks}/used`));
  }

  /** A new phrase or a new kit: `{ private_key_wrapped, kdf, private_key_recovery_wrapped? }`. Asks for a recent proof. */
  async update(payload = {}) {
    return super.update(payload, this.#session(this.serviceEndpoints.keys));
  }
}

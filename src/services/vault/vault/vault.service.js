import BaseApi from '../../base/api.service';

/**
 * The vaults (`/vault/vaults`): the personal one and those of an organization or a team. The server
 * knows who holds an envelope of the key in force, never what the vault holds.
 */
export default class VaultService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      get: '/vault/vaults/',
      vaults: '/vault/vaults',
      members: '/vault/vaults/members',
    };
    this.settings = args?.settings || {};
  }

  #session(endpoint) {
    return { endpoint, ...this.settings, session: true };
  }

  /**
   * Selectors: `mine` (the vaults of the person, each with her envelope of the key in force);
   * `organization-id` with `search`; `id` with `search`; `members`, `envelope` and `activity` with
   * `vault_id` (`activity` also with `page`); `catalogs`.
   */
  async get({ queryselector = 'mine', ...query } = {}) {
    return super.getByParameters({ queryselector, ...query }, this.#session(this.serviceEndpoints.get));
  }

  /** `{ kind, envelope, organization_id?, team_id?, name? }`: a vault with the envelope of its creator at version 1. */
  async create(payload = {}) {
    return super.create(payload, this.#session(this.serviceEndpoints.vaults));
  }

  /** `{ id, name }`: the name of a vault of an organization or a team. */
  async update(payload = {}) {
    return super.update(payload, this.#session(this.serviceEndpoints.vaults));
  }

  /** `{ id, user_id, key_version, envelope }`: a member added with an envelope of the key in force. */
  async addMember(payload = {}) {
    return super.post(payload, this.#session(this.serviceEndpoints.members));
  }

  /**
   * A change of key made on the device, all or nothing: `{ from_key_version, to_key_version, envelopes,
   * removed_user_ids, items }`.
   */
  async rotate({ vault_id, ...payload }) {
    return super.post(payload, this.#session(`${this.serviceEndpoints.vaults}/${encodeURIComponent(vault_id)}/rotation`));
  }
}

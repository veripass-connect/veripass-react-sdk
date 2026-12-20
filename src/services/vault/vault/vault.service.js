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
      pendingMembers: '/vault/vaults/pending-members',
      grants: '/vault/vaults/grants',
      deviceEvents: '/vault/device-events',
    };
    this.settings = args?.settings || {};
  }

  #session(endpoint) {
    return { endpoint, ...this.settings, session: true };
  }

  /**
   * Selectors: `mine` (the vaults of the person, each with her envelope of the key in force);
   * `organization-id` with `search`; `id` with `search`; `members`, `envelope` and `activity` with
   * `vault_id` (`activity` also with `days` and `page`); `used-by` with `vault_id`, `user_id` and
   * `days`; `catalogs`.
   */
  async get({ queryselector = 'mine', ...query } = {}) {
    return super.getByParameters({ queryselector, ...query }, this.#session(this.serviceEndpoints.get));
  }

  /**
   * `{ kind, envelope, organization_id?, team_id?, name?, description?, grants?, access_level? }`: a
   * vault with the envelope of its creator at version 1. `grants` are `[{ kind: 'team' | 'organization',
   * id, access_level }]`; a team vault takes the `access_level` of its team.
   */
  async create(payload = {}) {
    return super.create(payload, this.#session(this.serviceEndpoints.vaults));
  }

  /** `{ id, name?, description? }`. */
  async update(payload = {}) {
    return super.update(payload, this.#session(this.serviceEndpoints.vaults));
  }

  /** `{ id }`. Asks for a recent proof; the typed confirmation is of the screen. */
  async delete(payload = {}) {
    return super.delete(payload, this.#session(this.serviceEndpoints.vaults));
  }

  /**
   * `{ id, user_id, key_version, envelope, access_level? }`: a member added with an envelope of the key
   * in force. For a pending person the level already decided stays.
   */
  async addMember(payload = {}) {
    return super.post(payload, this.#session(this.serviceEndpoints.members));
  }

  /** `{ id, user_id, access_level }` of a member or a pending person added by name. */
  async updateMember(payload = {}) {
    return super.update(payload, this.#session(this.serviceEndpoints.members));
  }

  /** `{ id, user_id, access_level? }`: a person who receives the key when a member with it opens the vault. */
  async addPendingMember(payload = {}) {
    return super.post(payload, this.#session(this.serviceEndpoints.pendingMembers));
  }

  /** `{ id, user_id }`. */
  async removePendingMember(payload = {}) {
    return super.delete(payload, this.#session(this.serviceEndpoints.pendingMembers));
  }

  /** `{ id, kind: 'team' | 'organization', subject_id?, access_level? }`. */
  async addGrant(payload = {}) {
    return super.post(payload, this.#session(this.serviceEndpoints.grants));
  }

  /** `{ id, kind, subject_id, access_level }`. */
  async updateGrant(payload = {}) {
    return super.update(payload, this.#session(this.serviceEndpoints.grants));
  }

  /** `{ id, kind, subject_id }`. */
  async removeGrant(payload = {}) {
    return super.delete(payload, this.#session(this.serviceEndpoints.grants));
  }

  /**
   * What only the device knows: `{ vault_id, item_id, action: 'shown' | 'copied' | 'filled', field:
   * 'password' | 'code' | 'username' | 'note', surface? }`. Never a value or a name.
   */
  async reportDeviceEvent(payload = {}) {
    return super.post(payload, this.#session(this.serviceEndpoints.deviceEvents));
  }

  /**
   * A change of key made on the device, all or nothing: `{ from_key_version, to_key_version, envelopes,
   * removed_user_ids, items }`.
   */
  async rotate({ vault_id, ...payload }) {
    return super.post(payload, this.#session(`${this.serviceEndpoints.vaults}/${encodeURIComponent(vault_id)}/rotation`));
  }
}

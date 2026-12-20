import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { readPeople } from '@components/team/shared/team-flow';
import { itemsOf } from '@components/user/user-management/shared/people-flow';
import { newSymmetricKey, openItem, resealItem, rotateVaultKey, sealItem, sealVaultKey, wipe } from '@/utils/vault-crypto';

import {
  ACCESS_LEVELS,
  GRANT_KINDS,
  VAULT_KINDS,
  VAULT_STAGES,
  VAULT_SURFACES,
  answerOf,
  canEditAt,
  kindOf,
  listOf,
} from '../shared/vault-flow';
import { allPagesOf } from '../personal/useVault.hook';

export const ORG_LIST_STATES = Object.freeze({
  loading: 'loading',
  ready: 'ready',
  failed: 'failed',
  refused: 'refused',
  missing: 'missing',
});

/** How far the content of an open vault got: it needs the personal vault open and an envelope. */
export const RECORD_CONTENT = Object.freeze({
  loading: 'loading',
  ready: 'ready',
  locked: 'locked',
  notMember: 'notMember',
  waitingKey: 'waitingKey',
  noKeys: 'noKeys',
  failed: 'failed',
});

/** What a choice of the access autocomplete is: a team, the whole organization or one person. */
export const ACCESS_OPTION_KINDS = Object.freeze({ team: 'team', organization: 'organization', person: 'person' });

export const ROTATION_STEPS = Object.freeze({ key: 1, items: 2, delivered: 3 });
export const ROTATION_STAGES = Object.freeze({ rotating: 'rotating', rotated: 'rotated' });
export const USED_BY_DAYS = 90;
export const ACTIVITY_DAYS = 30;

const isLive = (record) => (record?.status?.name || record?.status) !== 'deleted';

const settle = (answer) => {
  const read = answerOf(answer);

  return { ok: read.ok, isCancelled: read.isCancelled, isStale: read.isStale, isRefused: read.isRefused, result: read.result };
};

/** The members answer: the people with an envelope, the grants, who waits for the key and who left. */
const accessOf = (answer) => {
  const read = answerOf(answer);
  const result = read.ok ? read.result : {};

  return {
    ok: read.ok,
    members: result.items || [],
    grants: result.access_grants || [],
    pending: result.pending || [],
    departed: result.departed || [],
    keyVersion: result.key_version,
  };
};

/**
 * The vaults of an organization and of its teams, for the portal. The list, the access and the
 * activity come from the server; the items are decrypted on this browser with the personal vault of
 * the person (`personal`, what `useVault` answers), and only when she holds an envelope.
 *
 * When a member who holds the key opens a vault, this device seals it for the people still waiting
 * for it. When someone left (removed from the team, a grant withdrawn) and the person manages the
 * vault, it changes the key at once.
 *
 * @param {Object} args.services What `useVaultServices` answers.
 * @param {Function} args.guard Asks for a recent proof when a change needs it.
 * @param {Object} args.personal What `useVault` answers: it keeps the identity of the person open.
 * @param {string} args.organizationId The organization whose vaults are shown.
 * @param {string} args.userId The person signed in.
 * @param {Function} [args.onEvent] `(action, payload)`, never with a secret.
 */
export function useOrganizationVaults({ services, guard, personal, organizationId, userId, onEvent = null }) {
  // -----------------------------------------------------
  // 1. State
  // -----------------------------------------------------
  const [state, setState] = useState(ORG_LIST_STATES.loading);
  const [vaults, setVaults] = useState([]);
  const [isAdministrator, setIsAdministrator] = useState(false);
  const [teams, setTeams] = useState([]);
  const [memberships, setMemberships] = useState([]);
  const [people, setPeople] = useState([]);
  const [record, setRecord] = useState(null);
  const [rotation, setRotation] = useState(null);
  const isAlive = useRef(true);
  const recordKey = useRef(null);
  const vaultsRef = useRef([]);
  const announce = useCallback((action, payload) => onEvent?.(action, payload), [onEvent]);

  // -----------------------------------------------------
  // 2. Reads
  // -----------------------------------------------------
  const load = useCallback(async () => {
    if (!organizationId) {
      setState(ORG_LIST_STATES.missing);
      return;
    }

    const byOrganization = { queryselector: 'organization-id', search: organizationId };
    const [list, teamList, membershipList, directory] = await Promise.all([
      services.vaultService.get(byOrganization),
      services.teamManagementService.getByParameters({ ...byOrganization, exclude_status: 'deleted' }),
      services.teamUserMembershipService.getByParameters({ ...byOrganization, exclude_status: 'deleted' }),
      services.userManagementService.getByParameters({ queryselector: 'directory', search: organizationId }),
    ]);

    if (!isAlive.current) {
      return;
    }

    const read = answerOf(list);

    if (!read.ok) {
      setState(read.isRefused ? ORG_LIST_STATES.refused : ORG_LIST_STATES.failed);
      return;
    }

    vaultsRef.current = read.result.items || [];
    setVaults(vaultsRef.current);
    setIsAdministrator(Boolean(read.result.is_administrator));
    setTeams((itemsOf(teamList) || []).filter(isLive));
    setMemberships((itemsOf(membershipList) || []).filter(isLive));
    setPeople(readPeople(itemsOf(directory) || []));
    setState(ORG_LIST_STATES.ready);
  }, [services, organizationId]);

  useEffect(() => {
    isAlive.current = true;
    setState(ORG_LIST_STATES.loading);
    load();

    return () => {
      isAlive.current = false;
    };
  }, [load]);

  const reload = useCallback(() => {
    setState(ORG_LIST_STATES.loading);
    return load();
  }, [load]);

  const teamOf = useCallback((teamId) => teams.find((team) => team.id === teamId) || null, [teams]);
  const teamMembersOf = useCallback(
    (teamId) => [...new Set(memberships.filter((entry) => entry.team_id === teamId).map((entry) => entry.user_id))],
    [memberships],
  );
  const personOf = useCallback(
    (id) => people.find((person) => person.id === id) || { id, name: '', email: '', avatarUrl: '' },
    [people],
  );

  /** How many people a grant covers: the members of the team, or everyone in the organization. */
  const grantSizeOf = useCallback(
    (grant) => (grant.kind === GRANT_KINDS.organization ? people.length : teamMembersOf(grant.id).length),
    [people, teamMembersOf],
  );

  const decryptItems = useCallback(
    async (vault, key) => {
      const items = await allPagesOf((page) =>
        services.vaultItemService.get({ queryselector: 'vault-id', search: vault.id, page }),
      );

      if (!items) {
        return null;
      }

      const opened = [];

      for (const item of items.filter((entry) => !entry.deleted)) {
        try {
          opened.push({ id: item.id, item, content: await openItem({ vaultKey: key, vaultId: vault.id, item }) });
        } catch (error) {
          opened.push({ id: item.id, item, content: null });
        }
      }

      return opened;
    },
    [services],
  );

  const contentOf = useCallback(
    async (vault, access) => {
      const isMember = vault.is_member || access.members.some((member) => member.user_id === userId);

      if (!isMember) {
        const isWaiting = access.pending.some((entry) => entry.user_id === userId);

        return { state: isWaiting ? RECORD_CONTENT.waitingKey : RECORD_CONTENT.notMember, items: [], key: null };
      }

      if (personal.stage === VAULT_STAGES.checking) {
        return { state: RECORD_CONTENT.loading, items: [], key: null };
      }

      if (!personal.keys) {
        return { state: RECORD_CONTENT.noKeys, items: [], key: null };
      }

      if (personal.stage !== VAULT_STAGES.ready) {
        return { state: RECORD_CONTENT.locked, items: [], key: null };
      }

      const envelope = await services.vaultService.get({ queryselector: 'envelope', vault_id: vault.id });
      const key = envelope?.success ? await personal.openEnvelope(envelope.result.envelope) : null;

      if (!key) {
        return { state: RECORD_CONTENT.failed, items: [], key: null };
      }

      const items = await decryptItems(vault, key);

      if (!items) {
        wipe(key);
        return { state: RECORD_CONTENT.failed, items: [], key: null };
      }

      return { state: RECORD_CONTENT.ready, items, key, keyVersion: envelope.result.key_version };
    },
    [services, personal, userId, decryptItems],
  );

  /** Seals the key for one person, if she has keys in veripass.me. */
  const sealFor = useCallback(
    async ({ key, keyVersion, memberId }) => {
      const found = await services.vaultKeyService.getPublic({ user_id: memberId, organization_id: organizationId });

      if (!found?.success || !found.result?.public_key) {
        return null;
      }

      return sealVaultKey({ vaultKey: key, publicKey: found.result.public_key, keyVersion });
    },
    [services, organizationId],
  );

  /**
   * The people who wait for the key and already have keys get their envelope from this device. The
   * level and the group were decided before; any member who holds the key can do it.
   */
  const fulfillPending = useCallback(
    async ({ vaultId, key, keyVersion, pending }) => {
      let delivered = 0;

      for (const entry of pending.filter((waiting) => waiting.has_keys)) {
        const envelope = await sealFor({ key, keyVersion, memberId: entry.user_id });

        if (!envelope) {
          continue;
        }

        const answer = settle(
          await services.vaultService.addMember({ id: vaultId, user_id: entry.user_id, key_version: keyVersion, envelope }),
        );

        delivered += answer.ok ? 1 : 0;
      }

      return delivered;
    },
    [services, sealFor],
  );

  const readRecord = useCallback(
    async (vault) => {
      const [membersAnswer, activity] = await Promise.all([
        services.vaultService.get({ queryselector: 'members', vault_id: vault.id }),
        services.vaultService.get({ queryselector: 'activity', vault_id: vault.id, days: ACTIVITY_DAYS }),
      ]);

      return { access: accessOf(membersAnswer), activity: listOf(activity) || [] };
    },
    [services],
  );

  /**
   * Changes the key on this device: a new key, every item key wrapped again and an envelope for each
   * person who stays, sent in one change. Everyone who left is named, so none keeps the new key.
   */
  const rotate = useCallback(
    async ({ vault, access, items, key, removedUserIds, name, usedById = '' }) => {
      const removed = [...new Set([...removedUserIds, ...access.departed.map((entry) => entry.user_id)])];
      const stay = access.members.filter((member) => !removed.includes(member.user_id));
      const keyed = [];

      setRotation({
        stage: ROTATION_STAGES.rotating,
        vaultId: vault.id,
        name,
        step: ROTATION_STEPS.key,
        done: 0,
        total: items.length,
        people: stay.length,
      });

      for (const member of stay) {
        const found = await services.vaultKeyService.getPublic({ user_id: member.user_id, organization_id: organizationId });

        if (!found?.success || !found.result?.public_key) {
          setRotation(null);
          return { ok: false, error: 'without_key' };
        }

        keyed.push({ user_id: member.user_id, public_key: found.result.public_key });
      }

      const { payload } = await rotateVaultKey({
        vaultId: vault.id,
        fromKey: key,
        fromVersion: access.keyVersion ?? vault.key_version,
        items: items.map(({ item }) => ({ id: item.id, revision: item.revision, item_key_wrapped: item.item_key_wrapped })),
        members: keyed,
        removedUserIds: removed,
        onProgress: (done, total) => setRotation((current) => current && { ...current, step: ROTATION_STEPS.items, done, total }),
      });
      const answer = settle(await guard(() => services.vaultService.rotate({ vault_id: vault.id, ...payload })));

      if (!answer.ok) {
        setRotation(null);
        return answer;
      }

      const usedBy = usedById
        ? listOf(
            await services.vaultService.get({
              queryselector: 'used-by',
              vault_id: vault.id,
              user_id: usedById,
              days: USED_BY_DAYS,
            }),
          )
        : null;

      setRotation({
        stage: ROTATION_STAGES.rotated,
        vaultId: vault.id,
        name,
        step: ROTATION_STEPS.delivered,
        done: items.length,
        total: items.length,
        people: keyed.length,
        usedBy,
      });
      announce('rotated', { vault_id: vault.id, key_version: payload.to_key_version });

      return { ...answer, people: keyed.length };
    },
    [services, guard, organizationId, announce],
  );

  /** The access, the activity and, for a member with the personal vault open, the decrypted items. */
  const openRecord = useCallback(
    async (vaultId, { keepRotation = false } = {}) => {
      wipe(recordKey.current);
      recordKey.current = null;

      if (!keepRotation) {
        setRotation(null);
      }

      const vault = vaultsRef.current.find((entry) => entry.id === vaultId);

      if (!vault) {
        setRecord(null);
        return;
      }

      setRecord((current) =>
        current?.vault.id === vaultId
          ? { ...current, isLoading: true }
          : {
              vault,
              members: [],
              grants: [],
              pending: [],
              departed: [],
              activity: [],
              items: [],
              content: RECORD_CONTENT.loading,
              isLoading: true,
            },
      );

      let { access, activity } = await readRecord(vault);
      const content = await contentOf(vault, access);

      if (!isAlive.current) {
        wipe(content.key);
        return;
      }

      const canManage = Boolean(vault.can_manage);
      const keyVersion = content.keyVersion ?? access.keyVersion ?? vault.key_version;
      const delivered =
        content.key && access.pending.some((entry) => entry.has_keys)
          ? await fulfillPending({ vaultId, key: content.key, keyVersion, pending: access.pending })
          : 0;

      if (delivered) {
        ({ access, activity } = await readRecord(vault));
      }

      recordKey.current = content.key;

      const next = {
        vault: { ...vault, key_version: keyVersion },
        members: access.members,
        grants: access.grants,
        pending: access.pending,
        departed: access.departed,
        activity,
        items: content.items,
        content: content.state,
        isLoading: false,
        hasFailed: !access.ok,
        accessLevel: vault.access_level || null,
        canManage,
        canEdit: content.state === RECORD_CONTENT.ready && canEditAt(vault.access_level),
        delivered,
      };

      setRecord(next);

      if (content.key && canManage && access.departed.length) {
        const first = access.departed[0];
        const name = personOf(first.user_id).name || personOf(first.user_id).email;
        const answer = await rotate({
          vault: next.vault,
          access,
          items: content.items,
          key: content.key,
          removedUserIds: [],
          name,
          usedById: access.departed.length === 1 ? first.user_id : '',
        });

        if (answer.ok) {
          await load();
          await openRecord(vaultId, { keepRotation: true });
        }
      }
    },
    [readRecord, contentOf, fulfillPending, rotate, personOf, load],
  );

  const refreshRecord = useCallback(async () => {
    if (!record) {
      return;
    }

    await load();
    await openRecord(record.vault.id, { keepRotation: true });
  }, [record, load, openRecord]);

  const closeRecord = useCallback(() => {
    wipe(recordKey.current);
    recordKey.current = null;
    setRecord(null);
    setRotation(null);
  }, []);

  useEffect(() => () => wipe(recordKey.current), []);

  // Opening the personal vault opens the content of the record shown; locking it forgets that content.
  useEffect(() => {
    if (!record) {
      return;
    }

    const isWaitingForPersonal = record.content === RECORD_CONTENT.loading && !record.isLoading;

    if (personal.stage !== VAULT_STAGES.checking && isWaitingForPersonal) {
      openRecord(record.vault.id, { keepRotation: true });
      return;
    }

    if (personal.stage === VAULT_STAGES.ready && record.content === RECORD_CONTENT.locked && !record.isLoading) {
      openRecord(record.vault.id);
      return;
    }

    if (personal.stage !== VAULT_STAGES.ready && record.content === RECORD_CONTENT.ready) {
      wipe(recordKey.current);
      recordKey.current = null;
      setRecord((current) => current && { ...current, items: [], content: RECORD_CONTENT.locked, canEdit: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [personal.stage, record?.content, record?.isLoading]);

  // -----------------------------------------------------
  // 3. Access
  // -----------------------------------------------------
  /**
   * Gives access to people one by one: with the key on this device and keys of their own, they get
   * their envelope now; otherwise they wait for it and get it when a member with the key opens the vault.
   */
  const addPeople = useCallback(
    async ({ vaultId, key, keyVersion, userIds, level }) => {
      const delivered = [];
      const waiting = [];
      const failed = [];

      for (const memberId of userIds) {
        const envelope = key ? await sealFor({ key, keyVersion, memberId }) : null;
        const answer = settle(
          envelope
            ? await services.vaultService.addMember({
                id: vaultId,
                user_id: memberId,
                key_version: keyVersion,
                envelope,
                access_level: level,
              })
            : await services.vaultService.addPendingMember({ id: vaultId, user_id: memberId, access_level: level }),
        );

        (answer.ok ? (envelope ? delivered : waiting) : failed).push(memberId);
      }

      return { delivered, waiting, failed };
    },
    [services, sealFor],
  );

  const addGrants = useCallback(
    async ({ vaultId, options, level }) => {
      const failed = [];

      for (const option of options) {
        const answer = settle(
          await services.vaultService.addGrant({
            id: vaultId,
            kind: option.kind === ACCESS_OPTION_KINDS.organization ? GRANT_KINDS.organization : GRANT_KINDS.team,
            ...(option.kind === ACCESS_OPTION_KINDS.team ? { subject_id: option.id } : {}),
            access_level: level,
          }),
        );

        if (!answer.ok) {
          failed.push(option.id);
        }
      }

      return failed;
    },
    [services],
  );

  /** A new vault: the key is made here, sealed for the creator, then for every person who already has keys. */
  const createVault = useCallback(
    async ({ name, description = '', options = [], level = ACCESS_LEVELS.edit }) => {
      const key = newSymmetricKey();
      const envelope = await sealVaultKey({ vaultKey: key, publicKey: personal.keys.public_key, keyVersion: 1 });
      const groups = options.filter((option) => option.kind !== ACCESS_OPTION_KINDS.person);
      const isTeamVault = options.length === 1 && options[0].kind === ACCESS_OPTION_KINDS.team;
      const grants = groups.map((option) =>
        option.kind === ACCESS_OPTION_KINDS.organization
          ? { kind: GRANT_KINDS.organization, id: organizationId, access_level: level }
          : { kind: GRANT_KINDS.team, id: option.id, access_level: level },
      );
      const answer = settle(
        await guard(() =>
          services.vaultService.create({
            kind: isTeamVault ? VAULT_KINDS.team : VAULT_KINDS.organization,
            name,
            description,
            envelope,
            organization_id: organizationId,
            ...(isTeamVault ? { team_id: options[0].id, access_level: level } : { grants }),
          }),
        ),
      );

      if (!answer.ok) {
        wipe(key);
        return answer;
      }

      const vaultId = answer.result.id;
      const people = options.filter((option) => option.kind === ACCESS_OPTION_KINDS.person && option.id !== userId);
      const added = await addPeople({ vaultId, key, keyVersion: 1, userIds: people.map((option) => option.id), level });
      const access = accessOf(await services.vaultService.get({ queryselector: 'members', vault_id: vaultId }));
      const delivered = await fulfillPending({ vaultId, key, keyVersion: 1, pending: access.pending });

      wipe(key);
      announce('orgCreated', { vault_id: vaultId });
      await load();

      return { ...answer, delivered: added.delivered.length + delivered, failed: added.failed };
    },
    [services, guard, personal.keys, organizationId, userId, addPeople, fulfillPending, announce, load],
  );

  const updateVault = useCallback(
    async ({ vaultId, name, description }) => {
      const answer = settle(await guard(() => services.vaultService.update({ id: vaultId, name, description })));

      if (answer.ok) {
        const change = (vault) => (vault.id === vaultId ? { ...vault, name, description } : vault);

        vaultsRef.current = vaultsRef.current.map(change);
        setVaults(vaultsRef.current);
        setRecord((current) => (current?.vault.id === vaultId ? { ...current, vault: change(current.vault) } : current));
        announce('orgChanged', { vault_id: vaultId });
      }

      return answer;
    },
    [services, guard, announce],
  );

  /** Deletes a shared vault for every member. Only `vaults.manage`; asks for a recent proof. */
  const deleteVault = useCallback(
    async (vaultId) => {
      const answer = settle(await guard(() => services.vaultService.delete({ id: vaultId })));

      if (!answer.ok) {
        return answer;
      }

      closeRecord();
      announce('orgDeleted', { vault_id: vaultId });
      await load();

      return answer;
    },
    [services, guard, closeRecord, announce, load],
  );

  /** Teams, the whole organization or people for the open vault, all at one level. */
  const addAccess = useCallback(
    async ({ options, level = ACCESS_LEVELS.edit }) => {
      if (!record) {
        return { ok: false, delivered: [], waiting: [], failed: [] };
      }

      const vaultId = record.vault.id;
      const failedGroups = await addGrants({
        vaultId,
        options: options.filter((option) => option.kind !== ACCESS_OPTION_KINDS.person),
        level,
      });
      const added = await addPeople({
        vaultId,
        key: recordKey.current,
        keyVersion: record.vault.key_version,
        userIds: options.filter((option) => option.kind === ACCESS_OPTION_KINDS.person).map((option) => option.id),
        level,
      });

      announce('accessChanged', { vault_id: vaultId });
      await refreshRecord();

      return { ok: !added.failed.length && !failedGroups.length, ...added, failed: [...added.failed, ...failedGroups] };
    },
    [record, addGrants, addPeople, announce, refreshRecord],
  );

  /** A new level for a group, a person added by name or a person waiting for the key. */
  const changeLevel = useCallback(
    async ({ row, level }) => {
      if (!record) {
        return { ok: false };
      }

      const vaultId = record.vault.id;
      const answer = settle(
        row.grant
          ? await services.vaultService.updateGrant({
              id: vaultId,
              kind: row.grant.kind,
              subject_id: row.grant.id,
              access_level: level,
            })
          : await services.vaultService.updateMember({ id: vaultId, user_id: row.userId, access_level: level }),
      );

      if (answer.ok) {
        announce('accessChanged', { vault_id: vaultId });
        await refreshRecord();
      }

      return answer;
    },
    [services, record, announce, refreshRecord],
  );

  /** Stops waiting for a person added by name who never got the key: nothing to change in the key. */
  const removePending = useCallback(
    async (memberId) => {
      const answer = settle(await services.vaultService.removePendingMember({ id: record.vault.id, user_id: memberId }));

      if (answer.ok) {
        announce('accessChanged', { vault_id: record.vault.id });
        await refreshRecord();
      }

      return answer;
    },
    [services, record, announce, refreshRecord],
  );

  /**
   * Removes a person who holds the key, or a group, and changes the key on this device so that none of
   * them keeps it. `name` is what the screens say of who leaves.
   */
  const removeAccess = useCallback(
    async ({ row, name }) => {
      if (!record || (!recordKey.current && !row.grant)) {
        return { ok: false };
      }

      const vault = record.vault;
      let access = { members: record.members, departed: record.departed, keyVersion: vault.key_version };

      if (row.grant) {
        const answer = settle(
          await services.vaultService.removeGrant({ id: vault.id, kind: row.grant.kind, subject_id: row.grant.id }),
        );

        if (!answer.ok) {
          return answer;
        }

        access = { ...access, departed: answer.result?.departed || [] };

        if (!recordKey.current) {
          announce('accessChanged', { vault_id: vault.id });
          await refreshRecord();
          return answer;
        }
      }

      const outcome = await rotate({
        vault,
        access,
        items: record.items,
        key: recordKey.current,
        removedUserIds: row.grant ? [] : [row.userId],
        name,
        usedById: row.grant ? '' : row.userId,
      });

      if (outcome.ok || row.grant) {
        await refreshRecord();
      }

      return outcome;
    },
    [services, record, rotate, announce, refreshRecord],
  );

  const dismissRotation = useCallback(() => setRotation(null), []);

  // -----------------------------------------------------
  // 4. Items of the open vault
  // -----------------------------------------------------
  const saveItem = useCallback(
    async ({ id = null, content }) => {
      if (!record?.canEdit || !recordKey.current) {
        return { ok: false };
      }

      const vault = record.vault;
      const stamped = { ...content, changed_at: new Date().toISOString() };
      const current = record.items.find((entry) => entry.id === id);
      const answer = current
        ? settle(
            await services.vaultItemService.update({
              id,
              revision: current.item.revision,
              item_key_wrapped: current.item.item_key_wrapped,
              key_version: current.item.key_version,
              ...(await resealItem({ vaultKey: recordKey.current, vaultId: vault.id, item: current.item, content: stamped })),
            }),
          )
        : settle(
            await services.vaultItemService.create({
              vault_id: vault.id,
              ...(await sealItem({
                vaultKey: recordKey.current,
                keyVersion: vault.key_version,
                vaultId: vault.id,
                content: stamped,
              })),
            }),
          );

      if (answer.ok || answer.isStale) {
        await openRecord(vault.id);
      }

      if (answer.ok) {
        announce(current ? 'itemChanged' : 'itemCreated', { vault_id: vault.id, item_id: answer.result?.id || id });
      }

      return { ...answer, id: answer.result?.id || id };
    },
    [services, record, openRecord, announce],
  );

  const deleteItem = useCallback(
    async (itemId) => {
      if (!record?.canEdit) {
        return { ok: false };
      }

      const current = record.items.find((entry) => entry.id === itemId);
      const answer = settle(await services.vaultItemService.delete({ id: itemId, revision: current?.item.revision }));

      if (answer.ok || answer.isStale) {
        await openRecord(record.vault.id);
      }

      if (answer.ok) {
        announce('itemDeleted', { vault_id: record.vault.id, item_id: itemId });
      }

      return answer;
    },
    [services, record, openRecord, announce],
  );

  /** What only this device knows: a value of the open vault shown, copied or filled. Never the value. */
  const reportAction = useCallback(
    ({ itemId, action, field }) => {
      if (!record || !itemId || !action || !field) {
        return;
      }

      Promise.resolve(
        services.vaultService.reportDeviceEvent({
          vault_id: record.vault.id,
          item_id: itemId,
          action,
          field,
          surface: VAULT_SURFACES.portal,
        }),
      ).catch(() => null);
    },
    [services, record],
  );

  /** Copies an item of the personal vault into a shared one, sealed with the key of that vault. */
  const shareItem = useCallback(
    async ({ entry, vaultId, removeAfter = false }) => {
      const target = vaults.find((vault) => vault.id === vaultId);
      const envelope = await services.vaultService.get({ queryselector: 'envelope', vault_id: vaultId });
      const key = envelope?.success ? await personal.openEnvelope(envelope.result.envelope) : null;

      if (!target || !key) {
        return { ok: false };
      }

      const keyVersion = envelope.result.key_version;
      const sealed = await sealItem({
        vaultKey: key,
        keyVersion,
        vaultId,
        content: { ...entry.content, changed_at: new Date().toISOString() },
      });

      wipe(key);

      const answer = settle(await services.vaultItemService.create({ vault_id: vaultId, ...sealed }));

      if (!answer.ok) {
        return answer;
      }

      if (removeAfter) {
        await personal.deleteItem(entry.id);
      }

      announce('shared', { vault_id: vaultId, item_id: answer.result?.id });

      if (record?.vault.id === vaultId) {
        await openRecord(vaultId);
      }

      return answer;
    },
    [services, vaults, personal, record, announce, openRecord],
  );

  // -----------------------------------------------------
  // 5. Answer
  // -----------------------------------------------------
  const sharedVaults = useMemo(() => vaults.filter((vault) => kindOf(vault) !== VAULT_KINDS.personal), [vaults]);
  const editableVaults = useMemo(
    () => sharedVaults.filter((vault) => vault.is_member && canEditAt(vault.access_level)),
    [sharedVaults],
  );

  return {
    state,
    vaults: sharedVaults,
    editableVaults,
    isAdministrator,
    teams,
    people,
    record,
    rotation,
    teamOf,
    teamMembersOf,
    personOf,
    grantSizeOf,
    reload,
    openRecord,
    closeRecord,
    createVault,
    updateVault,
    deleteVault,
    addAccess,
    changeLevel,
    removePending,
    removeAccess,
    dismissRotation,
    saveItem,
    deleteItem,
    reportAction,
    shareItem,
  };
}

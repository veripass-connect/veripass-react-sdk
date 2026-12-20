import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { readPeople } from '@components/team/shared/team-flow';
import { itemsOf } from '@components/user/user-management/shared/people-flow';
import { newSymmetricKey, openItem, rotateVaultKey, sealItem, sealVaultKey, wipe } from '@/utils/vault-crypto';

import { VAULT_KINDS, VAULT_STAGES, answerOf, kindOf, listOf, remainingMembersOf } from '../shared/vault-flow';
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
  noKeys: 'noKeys',
  failed: 'failed',
});

const ROTATION_STEPS = Object.freeze({ key: 1, items: 2, delivered: 3 });
const isLive = (record) => (record?.status?.name || record?.status) !== 'deleted';

const settle = (answer) => {
  const read = answerOf(answer);

  return { ok: read.ok, isCancelled: read.isCancelled, isStale: read.isStale, isRefused: read.isRefused, result: read.result };
};

/**
 * The vaults of an organization and of its teams, for the portal. The list, the members and the
 * activity come from the server; the items are decrypted on this browser with the personal vault of
 * the person (`personal`, what `useVault` answers), and only when she holds an envelope.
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
  const isAlive = useRef(true);
  const recordKey = useRef(null);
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

    setVaults(read.result.items || []);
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

  const contentOf = useCallback(
    async (vault, members) => {
      if (!vault.is_member && !members.some((member) => member.user_id === userId)) {
        return { state: RECORD_CONTENT.notMember, items: [] };
      }

      if (!personal.keys) {
        return { state: RECORD_CONTENT.noKeys, items: [] };
      }

      if (personal.stage !== VAULT_STAGES.ready) {
        return { state: RECORD_CONTENT.locked, items: [] };
      }

      const envelope = await services.vaultService.get({ queryselector: 'envelope', vault_id: vault.id });
      const key = envelope?.success ? await personal.openEnvelope(envelope.result.envelope) : null;

      if (!key) {
        return { state: RECORD_CONTENT.failed, items: [] };
      }

      const items = await allPagesOf((page) =>
        services.vaultItemService.get({ queryselector: 'vault-id', search: vault.id, page }),
      );

      if (!items) {
        wipe(key);
        return { state: RECORD_CONTENT.failed, items: [] };
      }

      const opened = [];

      for (const item of items) {
        try {
          opened.push({ id: item.id, item, content: await openItem({ vaultKey: key, vaultId: vault.id, item }) });
        } catch (error) {
          opened.push({ id: item.id, item, content: null });
        }
      }

      recordKey.current = key;

      return { state: RECORD_CONTENT.ready, items: opened };
    },
    [services, personal, userId],
  );

  /** The members, the activity and, for a member with the personal vault open, the decrypted items. */
  const openRecord = useCallback(
    async (vaultId) => {
      wipe(recordKey.current);
      recordKey.current = null;

      const vault = vaults.find((entry) => entry.id === vaultId);

      if (!vault) {
        setRecord(null);
        return;
      }

      setRecord({ vault, members: [], activity: [], items: [], content: RECORD_CONTENT.loading, isLoading: true });

      const [members, activity] = await Promise.all([
        services.vaultService.get({ queryselector: 'members', vault_id: vaultId }),
        services.vaultService.get({ queryselector: 'activity', vault_id: vaultId }),
      ]);
      const memberList = listOf(members) || [];
      const content = await contentOf(vault, memberList);

      if (!isAlive.current) {
        return;
      }

      setRecord({
        vault: { ...vault, key_version: members?.result?.key_version ?? vault.key_version },
        members: memberList,
        activity: listOf(activity) || [],
        items: content.items,
        content: content.state,
        isLoading: false,
        hasFailed: !listOf(members),
      });
    },
    [services, vaults, contentOf],
  );

  const closeRecord = useCallback(() => {
    wipe(recordKey.current);
    recordKey.current = null;
    setRecord(null);
  }, []);

  useEffect(() => () => wipe(recordKey.current), []);

  // Opening the personal vault opens the content of the record shown; locking it forgets that content.
  useEffect(() => {
    if (!record) {
      return;
    }

    if (personal.stage === VAULT_STAGES.ready && record.content === RECORD_CONTENT.locked) {
      openRecord(record.vault.id);
      return;
    }

    if (personal.stage !== VAULT_STAGES.ready && record.content === RECORD_CONTENT.ready) {
      wipe(recordKey.current);
      recordKey.current = null;
      setRecord((current) => current && { ...current, items: [], content: RECORD_CONTENT.locked });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [personal.stage]);

  // -----------------------------------------------------
  // 3. Changes
  // -----------------------------------------------------
  /**
   * Seals the key of a vault for each person and adds them. A person without keys in veripass.me
   * cannot receive it: they are answered in `withoutKeys`.
   */
  const deliverTo = useCallback(
    async ({ vaultId, key, keyVersion, userIds }) => {
      const added = [];
      const withoutKeys = [];
      const failed = [];

      for (const memberId of userIds) {
        const found = await services.vaultKeyService.getPublic({ user_id: memberId, organization_id: organizationId });

        if (!found?.success || !found.result?.public_key) {
          withoutKeys.push(memberId);
          continue;
        }

        const envelope = await sealVaultKey({ vaultKey: key, publicKey: found.result.public_key, keyVersion });
        const answer = settle(
          await services.vaultService.addMember({ id: vaultId, user_id: memberId, key_version: keyVersion, envelope }),
        );

        (answer.ok ? added : failed).push(memberId);
      }

      return { added, withoutKeys, failed };
    },
    [services, organizationId],
  );

  /** A new vault: the key is made here, sealed for the creator and then for every other member. */
  const createVault = useCallback(
    async ({ name, teamId = '', userIds = [] }) => {
      const key = newSymmetricKey();
      const envelope = await sealVaultKey({ vaultKey: key, publicKey: personal.keys.public_key, keyVersion: 1 });
      const kind = teamId ? VAULT_KINDS.team : VAULT_KINDS.organization;
      const answer = settle(
        await guard(() =>
          services.vaultService.create({
            kind,
            name,
            envelope,
            organization_id: organizationId,
            ...(teamId ? { team_id: teamId } : {}),
          }),
        ),
      );

      if (!answer.ok) {
        wipe(key);
        return answer;
      }

      const others = [...new Set([...(teamId ? teamMembersOf(teamId) : []), ...userIds])].filter((id) => id !== userId);
      const delivery = await deliverTo({ vaultId: answer.result.id, key, keyVersion: 1, userIds: others });

      wipe(key);
      announce('orgCreated', { vault_id: answer.result.id });
      await load();

      return { ...answer, ...delivery };
    },
    [services, guard, personal.keys, organizationId, userId, teamMembersOf, deliverTo, announce, load],
  );

  const renameVault = useCallback(
    async ({ vaultId, name }) => {
      const answer = settle(await guard(() => services.vaultService.update({ id: vaultId, name })));

      if (answer.ok) {
        setVaults((list) => list.map((vault) => (vault.id === vaultId ? { ...vault, name } : vault)));
        setRecord((current) => (current?.vault.id === vaultId ? { ...current, vault: { ...current.vault, name } } : current));
        announce('orgChanged', { vault_id: vaultId });
      }

      return answer;
    },
    [services, guard, announce],
  );

  /** Adds people to the open vault. Only a member with the vault open holds the key to seal for them. */
  const addMembers = useCallback(
    async (userIds) => {
      if (!record || !recordKey.current) {
        return { ok: false, added: [], withoutKeys: [], failed: userIds };
      }

      const delivery = await deliverTo({
        vaultId: record.vault.id,
        key: recordKey.current,
        keyVersion: record.vault.key_version,
        userIds,
      });

      if (delivery.added.length) {
        announce('accessChanged', { vault_id: record.vault.id });
        await load();
      }

      await openRecord(record.vault.id);

      return { ok: !delivery.failed.length, ...delivery };
    },
    [record, deliverTo, announce, load, openRecord],
  );

  /**
   * Removes a member by changing the key on this device: a new key, every item key wrapped again and
   * an envelope for each person who stays, sent in one change. `onStep(step, done, total)`.
   */
  const removeMember = useCallback(
    async ({ removedUserId, onStep = null }) => {
      if (!record || !recordKey.current) {
        return { ok: false };
      }

      const vault = record.vault;
      const stay = remainingMembersOf({ members: record.members, removedUserId });
      const keyed = [];

      for (const member of stay) {
        const found = await services.vaultKeyService.getPublic({ user_id: member.user_id, organization_id: organizationId });

        if (!found?.success || !found.result?.public_key) {
          return { ok: false, error: 'without_key' };
        }

        keyed.push({ user_id: member.user_id, public_key: found.result.public_key });
      }

      onStep?.(ROTATION_STEPS.key, 0, record.items.length);

      const payload = await rotateVaultKey({
        vaultId: vault.id,
        fromKey: recordKey.current,
        fromVersion: vault.key_version,
        items: record.items.map(({ item }) => ({
          id: item.id,
          revision: item.revision,
          item_key_wrapped: item.item_key_wrapped,
        })),
        members: keyed,
        removedUserIds: [removedUserId],
        onProgress: (done, total) => onStep?.(ROTATION_STEPS.items, done, total),
      });
      const answer = settle(await guard(() => services.vaultService.rotate({ vault_id: vault.id, ...payload })));

      if (!answer.ok) {
        return answer;
      }

      onStep?.(ROTATION_STEPS.delivered, record.items.length, record.items.length);
      announce('rotated', { vault_id: vault.id, key_version: payload.to_key_version });
      await load();
      await openRecord(vault.id);

      return { ...answer, people: keyed.length };
    },
    [services, guard, record, organizationId, announce, load, openRecord],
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
  // 4. Answer
  // -----------------------------------------------------
  const sharedVaults = useMemo(() => vaults.filter((vault) => kindOf(vault) !== VAULT_KINDS.personal), [vaults]);

  return {
    state,
    vaults: sharedVaults,
    isAdministrator,
    teams,
    people,
    record,
    teamOf,
    teamMembersOf,
    personOf,
    reload,
    openRecord,
    closeRecord,
    createVault,
    renameVault,
    addMembers,
    removeMember,
    shareItem,
  };
}

export { ROTATION_STEPS };

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  closeVaultIdentity,
  createVaultIdentity,
  encryptExport,
  isVaultCryptoError,
  newSymmetricKey,
  openItem,
  openVaultIdentity,
  openVaultIdentityWithPasskey,
  openVaultIdentityWithRecovery,
  openVaultKey,
  passwordReportOf,
  resealItem,
  rewrapVaultIdentity,
  sealItem,
  sealVaultKey,
  VAULT_CRYPTO_ERRORS,
  VAULT_FORMAT_VERSION,
  wipe,
  wrapIdentityForPasskey,
  writeCsv,
} from '@/utils/vault-crypto';

import {
  LOCK_REASONS,
  LOCK_WARNING_SECONDS,
  UNLOCK_ATTEMPTS,
  UNLOCK_WAIT_SECONDS,
  VAULT_KINDS,
  VAULT_STAGES,
  VAULT_SURFACES,
  answerOf,
  isCoarsePointer,
  kindOf,
  listOf,
  sortedEntries,
  storeLockMinutes,
  storedLockMinutes,
} from '../shared/vault-flow';

const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
const SECOND = 1000;
const MINUTE = 60 * SECOND;

/** What a write answered, as the screens read it: `{ ok, isCancelled, isStale, error }`. */
const outcomeOf = (answer) => {
  const read = answerOf(answer);

  return { ok: read.ok, isCancelled: read.isCancelled, isStale: read.isStale, result: read.result };
};

const personalVaultOf = (answer) => (listOf(answer) || []).find((vault) => kindOf(vault) === VAULT_KINDS.personal) || null;

/** An open identity with the public key as the server keeps it, to seal envelopes for oneself. */
const withPublicText = (identity, keys) => ({ ...identity, publicKeyText: keys.public_key });

/** Every page of a list the services answer in pages, up to `ceiling` pages. */
export async function allPagesOf(read, ceiling = 50) {
  const items = [];

  for (let page = 1; page <= ceiling; page += 1) {
    const answer = await read(page);
    const found = listOf(answer);

    if (!found) {
      return page === 1 ? null : items;
    }

    items.push(...found);

    const total = Number(answer.result.totalItems) || 0;

    if (!found.length || items.length >= total) {
      return items;
    }
  }

  return items;
}

/**
 * The personal vault of the signed-in person, opened on this device.
 *
 * Keys live in memory only while the vault is open: locking (by hand, after the minutes without use,
 * or when a phone hides the page) overwrites them and forgets every opened item.
 *
 * @param {Object} args
 * @param {Object} args.services What `useVaultBase` answers.
 * @param {Function} args.guard Runs a sensitive write and asks for a recent proof when the service wants one.
 * @param {string} [args.surface] Where actions are reported from (`VAULT_SURFACES`).
 * @param {Function} [args.onEvent] Receives `(action, payload)` of `VAULT_EVENTS`; never a secret.
 */
export function useVault({ services, guard, surface = VAULT_SURFACES.veripassMe, onEvent = null }) {
  // -----------------------------------------------------
  // 1. Models / State
  // -----------------------------------------------------
  const [stage, setStage] = useState(VAULT_STAGES.checking);
  const [keys, setKeys] = useState(null);
  const [vault, setVault] = useState(null);
  const [entries, setEntries] = useState([]);
  const [lockReason, setLockReason] = useState(null);
  const [lockMinutes, setLockMinutesState] = useState(storedLockMinutes);
  const [secondsToLock, setSecondsToLock] = useState(null);
  const [attempts, setAttempts] = useState(0);
  const [waitUntil, setWaitUntil] = useState(0);
  const [canUsePasskey, setCanUsePasskey] = useState(false);

  const identity = useRef(null);
  const vaultKey = useRef(null);
  const lastActivity = useRef(Date.now());
  const isAlive = useRef(true);

  const announce = useCallback((action, payload = {}) => onEvent?.(action, payload), [onEvent]);

  // -----------------------------------------------------
  // 2. Keys in memory
  // -----------------------------------------------------
  const forget = useCallback(() => {
    closeVaultIdentity(identity.current);
    wipe(vaultKey.current);
    identity.current = null;
    vaultKey.current = null;
    setEntries([]);
    setSecondsToLock(null);
  }, []);

  const lock = useCallback(
    (reason = LOCK_REASONS.manual) => {
      if (!identity.current) {
        return;
      }

      forget();
      setLockReason(reason);
      setStage(VAULT_STAGES.locked);
      announce('locked', { reason });
    },
    [forget, announce],
  );

  // -----------------------------------------------------
  // 3. Loading
  // -----------------------------------------------------
  const check = useCallback(async () => {
    setStage(VAULT_STAGES.checking);

    const support = await services.vaultPlatform.detectVaultSupport();

    if (!support.isSupported) {
      setStage(VAULT_STAGES.unsupported);
      return;
    }

    const [keysAnswer, vaultsAnswer, passkeyReady] = await Promise.all([
      services.vaultKeyService.get({ queryselector: 'mine' }),
      services.vaultService.get({ queryselector: 'mine' }),
      services.vaultPlatform.isPasskeyUnlockSupported(),
    ]);
    const read = answerOf(keysAnswer);

    if (!isAlive.current) {
      return;
    }

    setCanUsePasskey(Boolean(passkeyReady));

    if (read.isMissing) {
      setKeys(null);
      setStage(VAULT_STAGES.none);
      return;
    }

    if (!read.ok) {
      setStage(VAULT_STAGES.failed);
      return;
    }

    const personal = personalVaultOf(vaultsAnswer);
    const firstPage = personal ? await services.vaultItemService.get({ queryselector: 'vault-id', search: personal.id }) : null;

    if (!isAlive.current) {
      return;
    }

    setKeys(read.result);
    setVault(personal ? { ...personal, item_count: Number(firstPage?.result?.totalItems) || 0 } : null);
    setStage(VAULT_STAGES.locked);
  }, [services]);

  const decryptAll = useCallback(
    async ({ personal, key }) => {
      const items = await allPagesOf((page) =>
        services.vaultItemService.get({ queryselector: 'vault-id', search: personal.id, page }),
      );

      if (!items) {
        return null;
      }

      const opened = await Promise.all(
        items
          .filter((item) => !item.deleted)
          .map(async (item) => {
            try {
              return { id: item.id, item, content: await openItem({ vaultKey: key, vaultId: personal.id, item }) };
            } catch (error) {
              return null;
            }
          }),
      );

      return opened.filter(Boolean);
    },
    [services],
  );

  /**
   * The personal vault with the envelope of its owner. Keys without a personal vault (a creation that
   * stopped after its first write) get it now: a new key sealed for the person.
   */
  const personalOf = useCallback(async () => {
    const vaults = await services.vaultService.get({ queryselector: 'mine' });

    if (!listOf(vaults)) {
      return null;
    }

    const found = personalVaultOf(vaults);

    if (found) {
      return found;
    }

    const key = newSymmetricKey();
    const envelope = await sealVaultKey({ vaultKey: key, publicKey: identity.current.publicKeyText, keyVersion: 1 });
    const answer = await services.vaultService.create({ kind: VAULT_KINDS.personal, envelope });

    wipe(key);

    return answerOf(answer).ok ? answer.result : null;
  }, [services]);

  /** With the identity open: the envelope of the personal vault, its key and every item, decrypted. */
  const openVault = useCallback(async () => {
    setStage(VAULT_STAGES.opening);

    const personal = await personalOf();

    if (!personal?.envelope) {
      setStage(VAULT_STAGES.failed);
      return false;
    }

    try {
      vaultKey.current = await openVaultKey({ envelope: personal.envelope, identity: identity.current });
    } catch (error) {
      setStage(VAULT_STAGES.failed);
      return false;
    }

    const opened = await decryptAll({ personal, key: vaultKey.current });

    if (!opened) {
      setStage(VAULT_STAGES.failed);
      return false;
    }

    setVault({ ...personal, item_count: opened.length });
    setEntries(opened);
    setLockReason(null);
    lastActivity.current = Date.now();
    setStage(VAULT_STAGES.ready);
    announce('unlocked', { vault_id: personal.id });

    return true;
  }, [personalOf, decryptAll, announce]);

  /** Tries the vault again after a failure, keeping the identity if it was open. */
  const retry = useCallback(() => (identity.current ? openVault() : check()), [check, openVault]);

  // -----------------------------------------------------
  // 4. Creating
  // -----------------------------------------------------
  /**
   * Creates the keys on the device, saves them and then the personal vault with its envelope. A retry
   * after the keys were saved only creates the vault, with the identity still open in memory.
   * @param {(step: number) => void} [onStep] Called with 1, 2 and 3 as each step ends.
   */
  const create = useCallback(
    async ({ phrase, recoveryKey, onStep = null }) => {
      if (!identity.current) {
        const made = await createVaultIdentity({ phrase, recoveryKey });

        onStep?.(1);

        const answer = await services.vaultKeyService.create(made.record);
        const read = answerOf(answer);

        if (!read.ok) {
          closeVaultIdentity(made.identity);
          return { ok: false };
        }

        identity.current = { ...made.identity, publicKeyText: made.record.public_key };
        setKeys(read.result || made.record);
      }

      onStep?.(2);

      const key = newSymmetricKey();
      const envelope = await sealVaultKey({ vaultKey: key, publicKey: identity.current.publicKeyText, keyVersion: 1 });
      const answer = await services.vaultService.create({ kind: VAULT_KINDS.personal, envelope });
      const read = answerOf(answer);

      if (!read.ok) {
        wipe(key);
        return { ok: false };
      }

      onStep?.(3);
      vaultKey.current = key;
      setVault({ ...read.result, item_count: 0 });
      setEntries([]);
      lastActivity.current = Date.now();
      setStage(VAULT_STAGES.ready);
      announce('created', { vault_id: read.result?.id });

      return { ok: true };
    },
    [services, announce],
  );

  // -----------------------------------------------------
  // 5. Unlocking
  // -----------------------------------------------------
  const waitSeconds = Math.max(0, Math.ceil((waitUntil - Date.now()) / SECOND));

  /** Opens with the phrase. Answers `{ ok, error }`: `wrong_phrase` or `waiting` after five attempts in a row. */
  const unlock = useCallback(
    async (phrase) => {
      if (Date.now() < waitUntil) {
        return { ok: false, error: 'waiting', seconds: Math.ceil((waitUntil - Date.now()) / SECOND) };
      }

      try {
        identity.current = withPublicText(await openVaultIdentity({ phrase, record: keys }), keys);
      } catch (error) {
        const next = attempts + 1;

        setAttempts(next >= UNLOCK_ATTEMPTS ? 0 : next);

        if (next >= UNLOCK_ATTEMPTS) {
          setWaitUntil(Date.now() + UNLOCK_WAIT_SECONDS * SECOND);
          return { ok: false, error: 'waiting', seconds: UNLOCK_WAIT_SECONDS };
        }

        return { ok: false, error: isVaultCryptoError(error, VAULT_CRYPTO_ERRORS.wrongPhrase) ? 'wrong_phrase' : 'failed' };
      }

      setAttempts(0);

      return { ok: await openVault() };
    },
    [keys, attempts, waitUntil, openVault],
  );

  const passkeyUnlocks = keys?.passkey_unlocks || [];

  const unlockWithPasskey = useCallback(async () => {
    const answer = await services.vaultPlatform.evaluatePasskeyPrf({ unlocks: passkeyUnlocks });

    if (!answer.success) {
      return { ok: false, error: answer.reason };
    }

    const unlockEntry = passkeyUnlocks.find((entry) => entry.credential_id === answer.credentialId);

    try {
      const opened = await openVaultIdentityWithPasskey({
        secret: answer.secret,
        wrapped: unlockEntry?.private_key_wrapped,
        credentialId: answer.credentialId,
        record: keys,
      });

      identity.current = withPublicText(opened, keys);
    } catch (error) {
      return { ok: false, error: 'wrong_passkey' };
    } finally {
      wipe(answer.secret);
    }

    services.vaultKeyService.markPasskeyUnlockUsed({ id: unlockEntry.id }).catch(() => null);

    return { ok: await openVault() };
  }, [services, passkeyUnlocks, keys, openVault]);

  /** Opens the private key with the kit. The vault stays closed until a new phrase and kit are saved. */
  const recover = useCallback(
    async (recoveryKey) => {
      try {
        identity.current = withPublicText(await openVaultIdentityWithRecovery({ recoveryKey, record: keys }), keys);
      } catch (error) {
        return { ok: false, error: 'wrong_recovery_key' };
      }

      setStage(VAULT_STAGES.recovering);

      return { ok: true };
    },
    [keys],
  );

  /** After `recover`: the new phrase and the new kit, then the vault opens. */
  const finishRecovery = useCallback(
    async ({ phrase, recoveryKey }) => {
      const changes = await rewrapVaultIdentity({ identity: identity.current, phrase, recoveryKey });
      const answer = await guard(() => services.vaultKeyService.update({ ...changes, reason: 'recovery' }));
      const outcome = outcomeOf(answer);

      if (!outcome.ok) {
        return outcome;
      }

      setKeys((current) => ({ ...current, ...changes, ...(outcome.result || {}) }));
      announce('kitChanged', {});

      return { ok: await openVault() };
    },
    [services, guard, openVault, announce],
  );

  const cancelRecovery = useCallback(() => {
    forget();
    setStage(VAULT_STAGES.locked);
  }, [forget]);

  // -----------------------------------------------------
  // 6. Items
  // -----------------------------------------------------
  const reloadItem = useCallback(
    async (itemId) => {
      const opened = await decryptAll({ personal: vault, key: vaultKey.current });

      if (opened) {
        setEntries(opened);
      }

      return opened?.find((entry) => entry.id === itemId) || null;
    },
    [decryptAll, vault],
  );

  /** Saves a new or changed item. A stale revision reloads the item and answers `isStale`. */
  const saveItem = useCallback(
    async ({ id = null, content }) => {
      const stamped = { ...content, changed_at: new Date().toISOString() };
      const current = entries.find((entry) => entry.id === id);

      if (!current) {
        const sealed = await sealItem({
          vaultKey: vaultKey.current,
          keyVersion: vault.key_version,
          vaultId: vault.id,
          content: stamped,
        });
        const answer = await services.vaultItemService.create({ vault_id: vault.id, ...sealed });
        const outcome = outcomeOf(answer);

        if (!outcome.ok) {
          return outcome;
        }

        const item = { ...sealed, vault_id: vault.id, ...(outcome.result || {}) };

        setEntries((list) => [...list, { id: item.id, item, content: stamped }]);
        announce('itemCreated', { item_id: item.id });

        return { ok: true, id: item.id };
      }

      const withPassword =
        current.content.password !== stamped.password ? { ...stamped, password_changed_at: stamped.changed_at } : stamped;
      const sealed = await resealItem({
        vaultKey: vaultKey.current,
        vaultId: vault.id,
        item: current.item,
        content: withPassword,
      });
      const answer = await services.vaultItemService.update({
        id,
        revision: current.item.revision,
        item_key_wrapped: current.item.item_key_wrapped,
        key_version: current.item.key_version,
        ...sealed,
      });
      const outcome = outcomeOf(answer);

      if (outcome.isStale) {
        await reloadItem(id);
        return outcome;
      }

      if (!outcome.ok) {
        return outcome;
      }

      const item = { ...current.item, ...sealed, revision: (current.item.revision || 0) + 1, ...(outcome.result || {}) };

      setEntries((list) => list.map((entry) => (entry.id === id ? { id, item, content: withPassword } : entry)));
      announce('itemChanged', { item_id: id });

      return { ok: true, id };
    },
    [services, entries, vault, reloadItem, announce],
  );

  const deleteItem = useCallback(
    async (itemId) => {
      const current = entries.find((entry) => entry.id === itemId);
      const answer = await services.vaultItemService.delete({ id: itemId, revision: current?.item.revision });
      const outcome = outcomeOf(answer);

      if (outcome.isStale) {
        await reloadItem(itemId);
      }

      if (outcome.ok) {
        setEntries((list) => list.filter((entry) => entry.id !== itemId));
        announce('itemDeleted', { item_id: itemId });
      }

      return outcome;
    },
    [services, entries, vault, reloadItem, announce],
  );

  /**
   * Encrypts each imported item on the device and saves it, one write each. If a write fails the
   * import stops and says how many were saved; those stay. `flag: false` leaves them out of the report.
   */
  const importItems = useCallback(
    async ({ items, flag = true, onProgress = null }) => {
      const saved = [];

      for (const content of items) {
        const stamped = flag ? content : { ...content, report_dismissed: true };
        const sealed = await sealItem({
          vaultKey: vaultKey.current,
          keyVersion: vault.key_version,
          vaultId: vault.id,
          content: stamped,
        });
        const outcome = outcomeOf(await services.vaultItemService.create({ vault_id: vault.id, ...sealed }));

        if (!outcome.ok) {
          setEntries((list) => [...list, ...saved]);
          return { ...outcome, count: saved.length };
        }

        const item = { ...sealed, vault_id: vault.id, ...(outcome.result || {}) };

        saved.push({ id: item.id, item, content: stamped });
        onProgress?.(saved.length, items.length);
      }

      setEntries((list) => [...list, ...saved]);
      announce('imported', { count: saved.length });

      return { ok: true, count: saved.length };
    },
    [services, vault, announce],
  );

  // -----------------------------------------------------
  // 7. Settings
  // -----------------------------------------------------
  const checkPhrase = useCallback(
    async (phrase) => {
      try {
        closeVaultIdentity(await openVaultIdentity({ phrase, record: keys }));
      } catch (error) {
        return false;
      }

      return true;
    },
    [keys],
  );

  const saveKeys = useCallback(
    async (changes, event) => {
      const answer = await guard(() => services.vaultKeyService.update(changes));
      const outcome = outcomeOf(answer);

      if (outcome.ok) {
        setKeys((current) => ({ ...current, ...changes, ...(outcome.result || {}) }));
        announce(event, {});
      }

      return outcome;
    },
    [services, guard, announce],
  );

  const changePhrase = useCallback(
    async ({ current, next }) => {
      if (!(await checkPhrase(current))) {
        return { ok: false, error: 'wrong_phrase' };
      }

      const changes = await rewrapVaultIdentity({ identity: identity.current, phrase: next });

      return saveKeys(changes, 'phraseChanged');
    },
    [checkPhrase, saveKeys],
  );

  const changeKit = useCallback(
    async ({ phrase, recoveryKey }) => {
      if (!(await checkPhrase(phrase))) {
        return { ok: false, error: 'wrong_phrase' };
      }

      const changes = await rewrapVaultIdentity({ identity: identity.current, phrase, recoveryKey });

      return saveKeys(changes, 'kitChanged');
    },
    [checkPhrase, saveKeys],
  );

  const enablePasskey = useCallback(async () => {
    const answer = await services.vaultPlatform.evaluatePasskeyPrf({ unlocks: [] });

    if (!answer.success) {
      return { ok: false, error: answer.reason };
    }

    const wrapped = await wrapIdentityForPasskey({
      identity: identity.current,
      secret: answer.secret,
      credentialId: answer.credentialId,
    });

    wipe(answer.secret);

    const saved = outcomeOf(
      await guard(() =>
        services.vaultKeyService.addPasskeyUnlock({
          credential_id: answer.credentialId,
          prf_salt: answer.salt,
          private_key_wrapped: wrapped,
          format_version: VAULT_FORMAT_VERSION,
        }),
      ),
    );

    if (saved.ok) {
      setKeys((current) => ({
        ...current,
        passkey_unlocks: [
          ...(current?.passkey_unlocks || []).filter((entry) => entry.credential_id !== answer.credentialId),
          saved.result,
        ],
      }));
      announce('passkeyChanged', {});
    }

    return saved;
  }, [services, guard, announce]);

  /** Removes every passkey copy: the vault opens again only with the phrase or the kit. */
  const disablePasskey = useCallback(async () => {
    for (const entry of passkeyUnlocks) {
      const removed = outcomeOf(await guard(() => services.vaultKeyService.removePasskeyUnlock({ id: entry.id })));

      if (!removed.ok) {
        return removed;
      }

      setKeys((current) => ({
        ...current,
        passkey_unlocks: (current?.passkey_unlocks || []).filter((unlock) => unlock.id !== entry.id),
      }));
    }

    announce('passkeyChanged', {});

    return { ok: true };
  }, [services, guard, passkeyUnlocks, announce]);

  const setLockMinutes = useCallback((minutes) => {
    storeLockMinutes(minutes);
    setLockMinutesState(minutes);
  }, []);

  /** The file of an export: encrypted with the phrase, or a CSV in clear. Answers `{ ok, text }`. */
  const exportVault = useCallback(
    async ({ format, phrase }) => {
      if (!(await checkPhrase(phrase))) {
        return { ok: false, error: 'wrong_phrase' };
      }

      if (format === 'csv') {
        const rows = [
          ['name', 'url', 'username', 'password', 'notes', 'totp'],
          ...entries.map(({ content }) => [
            content.name,
            content.sites?.[0] || '',
            content.username,
            content.password,
            content.kind === 'note' ? content.text : content.notes,
            content.totp?.secret || '',
          ]),
        ];

        return { ok: true, text: writeCsv(rows) };
      }

      return { ok: true, text: await encryptExport({ phrase, entries }) };
    },
    [checkPhrase, entries],
  );

  /** The key of a shared vault, from the envelope sealed for this person. Only while the vault is open. */
  const openEnvelope = useCallback(async (envelope) => {
    if (!identity.current) {
      return null;
    }

    try {
      return await openVaultKey({ envelope, identity: identity.current });
    } catch (error) {
      return null;
    }
  }, []);

  /**
   * Deletes the personal vault: every item on every device. The keys of the person stay, so a new
   * personal vault can be made. Asks for a recent proof; the typed word is of the screen.
   */
  const deleteVault = useCallback(async () => {
    if (!vault) {
      return { ok: false };
    }

    const outcome = outcomeOf(await guard(() => services.vaultService.delete({ id: vault.id })));

    if (!outcome.ok) {
      return outcome;
    }

    forget();
    setVault(null);
    setLockReason(null);
    setStage(VAULT_STAGES.locked);
    announce('deleted', { vaultId: vault.id });

    return outcome;
  }, [vault, guard, services, forget, announce]);

  /**
   * What only this device knows: a value shown, copied or filled. Never the value or the name; a
   * failed report changes nothing on the screen.
   */
  const reportAction = useCallback(
    ({ vaultId = vault?.id, itemId, action, field }) => {
      if (!vaultId || !itemId || !action || !field) {
        return;
      }

      Promise.resolve(
        services.vaultService.reportDeviceEvent({ vault_id: vaultId, item_id: itemId, action, field, surface }),
      ).catch(() => null);
    },
    [services, vault, surface],
  );

  const keepOpen = useCallback(() => {
    lastActivity.current = Date.now();
    setSecondsToLock(null);
  }, []);

  // -----------------------------------------------------
  // 8. Lifecycle: loading, the automatic lock and the hidden page
  // -----------------------------------------------------
  useEffect(() => {
    isAlive.current = true;
    check();

    return () => {
      isAlive.current = false;
      closeVaultIdentity(identity.current);
      wipe(vaultKey.current);
    };
  }, [check]);

  useEffect(() => {
    if (stage !== VAULT_STAGES.ready) {
      return undefined;
    }

    const touch = () => {
      lastActivity.current = Date.now();
      setSecondsToLock((current) => (current === null ? current : null));
    };
    const tick = () => {
      const left = Math.ceil((lastActivity.current + lockMinutes * MINUTE - Date.now()) / SECOND);

      if (left <= 0) {
        lock(LOCK_REASONS.idle);
        return;
      }

      setSecondsToLock(left <= LOCK_WARNING_SECONDS ? left : null);
    };
    const hide = () => {
      if (document.visibilityState === 'hidden' && isCoarsePointer()) {
        lock(LOCK_REASONS.hidden);
      }
    };
    const timer = setInterval(tick, SECOND);

    ACTIVITY_EVENTS.forEach((name) => window.addEventListener(name, touch, { passive: true }));
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', forget);

    return () => {
      clearInterval(timer);
      ACTIVITY_EVENTS.forEach((name) => window.removeEventListener(name, touch));
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('pagehide', forget);
    };
  }, [stage, lockMinutes, lock, forget]);

  const report = useMemo(() => passwordReportOf(entries), [entries]);
  const sorted = useMemo(() => sortedEntries(entries), [entries]);

  return {
    stage,
    keys,
    vault,
    entries: sorted,
    report,
    lockReason,
    lockMinutes,
    secondsToLock,
    waitSeconds,
    canUsePasskey: canUsePasskey && passkeyUnlocks.length > 0,
    canEnrolPasskey: canUsePasskey,
    hasPasskeyUnlock: passkeyUnlocks.length > 0,
    itemCount: stage === VAULT_STAGES.ready ? entries.length : Number(vault?.item_count) || 0,
    retry,
    create,
    unlock,
    unlockWithPasskey,
    recover,
    finishRecovery,
    cancelRecovery,
    lock,
    keepOpen,
    saveItem,
    deleteItem,
    importItems,
    changePhrase,
    changeKit,
    enablePasskey,
    disablePasskey,
    setLockMinutes,
    exportVault,
    checkPhrase,
    openEnvelope,
    deleteVault,
    reportAction,
  };
}

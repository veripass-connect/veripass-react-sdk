import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { ACTION_OUTCOMES, LIST_STATES, readActionAnswer, readList } from '@components/security/account/shared/security-flow';

import { expiryOf, readDirectory, readDirectoryKey } from '../shared/organization-security-flow';

export const DIRECTORY_VIEWS = Object.freeze({ create: 'create', created: 'created', revoke: 'revoke' });

const CLOSED = Object.freeze({ view: null, key: '', target: null, isBusy: false, error: false });
const UNKNOWN = Object.freeze({ state: LIST_STATES.loading, isEnabled: false, address: '', maxTokens: 0, keys: [] });

/**
 * The directory of an organization (SCIM): whether this service offers it, its address, and the
 * keys a directory signs with. A key is shown once; creating and revoking ask for a recent proof.
 *
 * @param {Object} args `services`, `guard`, `organizationId` (see `useOrganizationProviders`).
 * @param {Function} [args.onChanged] Called with `'created'` or `'revoked'`.
 */
export function useOrganizationDirectory({ services, guard, organizationId, onChanged = null }) {
  const [directory, setDirectory] = useState(UNKNOWN);
  const [dialog, setDialog] = useState(CLOSED);
  const asked = useRef(0);

  const reload = useCallback(async () => {
    const ticket = (asked.current += 1);
    const read = readDirectory(
      await services.scimTokenService.get({ queryselector: 'catalogs', organization_id: organizationId }),
    );

    if (ticket !== asked.current) {
      return;
    }

    if (!read.ok) {
      setDirectory((current) => ({ ...current, state: LIST_STATES.failed }));
      return;
    }

    if (!read.isEnabled) {
      setDirectory({ ...UNKNOWN, ...read, state: LIST_STATES.ready });
      return;
    }

    const keys = readList(await services.scimTokenService.get({ queryselector: 'organization-id', search: organizationId }));

    if (ticket !== asked.current) {
      return;
    }

    setDirectory(
      keys.ok
        ? { ...read, state: LIST_STATES.ready, keys: keys.items.map(readDirectoryKey) }
        : { ...UNKNOWN, state: LIST_STATES.failed },
    );
  }, [services, organizationId]);

  useEffect(() => {
    reload();
  }, [reload]);

  const isFull = useMemo(
    () => directory.maxTokens > 0 && directory.keys.length >= directory.maxTokens,
    [directory.maxTokens, directory.keys.length],
  );

  const close = useCallback(() => setDialog(CLOSED), []);
  const openCreate = useCallback(() => setDialog({ ...CLOSED, view: DIRECTORY_VIEWS.create }), []);
  const openRevoke = useCallback((target) => setDialog({ ...CLOSED, view: DIRECTORY_VIEWS.revoke, target }), []);

  const create = useCallback(
    async ({ name, days }) => {
      const expiresAt = expiryOf(days);

      setDialog((current) => ({ ...current, isBusy: true, error: false }));

      const answer = await guard(() =>
        services.scimTokenService.create({
          organization_id: organizationId,
          name,
          ...(expiresAt ? { expires_at: expiresAt } : {}),
        }),
      );

      if (answer?.isCancelled) {
        setDialog((current) => ({ ...current, isBusy: false }));
        return;
      }

      const read = readActionAnswer(answer);

      if (read.outcome !== ACTION_OUTCOMES.done || !read.result?.key) {
        setDialog((current) => ({ ...current, isBusy: false, error: true }));
        return;
      }

      setDialog({ ...CLOSED, view: DIRECTORY_VIEWS.created, key: read.result.key });
      await reload();
      onChanged?.('created');
    },
    [services, guard, reload, organizationId, onChanged],
  );

  const revoke = useCallback(async () => {
    const target = dialog.target;

    if (!target) {
      return;
    }

    setDialog((current) => ({ ...current, isBusy: true, error: false }));

    const answer = await guard(() => services.scimTokenService.remove({ id: target.id }));

    if (answer?.isCancelled) {
      setDialog((current) => ({ ...current, isBusy: false }));
      return;
    }

    if (readActionAnswer(answer).outcome !== ACTION_OUTCOMES.done) {
      setDialog((current) => ({ ...current, isBusy: false, error: true }));
      return;
    }

    setDialog(CLOSED);
    await reload();
    onChanged?.('revoked');
  }, [services, guard, reload, dialog.target, onChanged]);

  return { ...directory, isFull, dialog, openCreate, openRevoke, create, revoke, close, reload };
}

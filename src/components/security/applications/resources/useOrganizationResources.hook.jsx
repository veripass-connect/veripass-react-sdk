import { useCallback, useEffect, useMemo, useState } from 'react';

import { ACTION_OUTCOMES, readActionAnswer, readList } from '@components/security/account/shared/security-flow';
import { useSecurityList } from '@components/security/account/shared/useSecurityBase.hook';

import { isTaken, readResourceCatalogs, readResources, resourcePayloadOf } from '../shared/organization-applications-flow';

export const RESOURCE_VIEWS = Object.freeze({ record: 'record', remove: 'remove' });
export const RESOURCE_ERRORS = Object.freeze({ taken: 'taken', refused: 'refused', failed: 'failed' });

const PAGE_SIZE = 200;
const CLOSED = Object.freeze({ view: null, resource: null, isBusy: false, error: '' });
const NO_CATALOGS = readResourceCatalogs(null);

/**
 * The APIs an organization protects: the list, registering one, changing it and removing it. The
 * ones of the platform are read too, because an application of the organization may ask for them.
 *
 * @param {Object} args `services`, `guard`, `organizationId`, `locale` (see `useOrganizationClients`).
 * @param {Function} [args.onChanged] Called with `'registered'`, `'saved'` or `'removed'`.
 */
export function useOrganizationResources({ services, guard, organizationId, locale = 'en', onChanged = null }) {
  const load = useCallback(
    () => services.resourceService.get({ queryselector: 'organization-id', search: organizationId, pageSize: PAGE_SIZE }),
    [services, organizationId],
  );
  const list = useSecurityList(load);
  const [catalogs, setCatalogs] = useState(NO_CATALOGS);
  const [shared, setShared] = useState([]);
  const [dialog, setDialog] = useState(CLOSED);
  const resources = useMemo(() => readResources(list.items, { organizationId, locale }), [list.items, organizationId, locale]);
  /** What a client of the organization can be given: its own APIs and the ones of the platform. */
  const choices = useMemo(() => {
    const own = new Set(resources.map((resource) => resource.identifier));

    return [...resources, ...shared.filter((resource) => !own.has(resource.identifier))].map((resource) => ({
      value: resource.identifier,
      label: resource.name,
    }));
  }, [resources, shared]);

  useEffect(() => {
    let isAlive = true;

    services.resourceService.get({ queryselector: 'catalogs' }).then((answer) => {
      if (isAlive) {
        setCatalogs(readResourceCatalogs(answer));
      }
    });
    services.resourceService.get({ queryselector: 'platform', pageSize: PAGE_SIZE }).then((answer) => {
      if (isAlive) {
        setShared(readResources(readList(answer).items, { locale }));
      }
    });

    return () => {
      isAlive = false;
    };
  }, [services, locale]);

  const close = useCallback(() => setDialog(CLOSED), []);
  const openNew = useCallback(() => setDialog({ ...CLOSED, view: RESOURCE_VIEWS.record }), []);
  const open = useCallback((resource) => setDialog({ ...CLOSED, view: RESOURCE_VIEWS.record, resource }), []);
  const openRemove = useCallback((resource) => setDialog({ ...CLOSED, view: RESOURCE_VIEWS.remove, resource }), []);

  const save = useCallback(
    async (draft) => {
      const stored = dialog.resource;
      const payload = resourcePayloadOf({ draft, resource: stored, organizationId });

      setDialog((current) => ({ ...current, isBusy: true, error: '' }));

      const answer = await guard(() =>
        stored ? services.resourceService.update(payload) : services.resourceService.create(payload),
      );

      if (answer?.isCancelled) {
        setDialog((current) => ({ ...current, isBusy: false }));
        return false;
      }

      const read = readActionAnswer(answer);

      if (read.outcome !== ACTION_OUTCOMES.done) {
        const error =
          (isTaken(answer) && RESOURCE_ERRORS.taken) ||
          (read.outcome === ACTION_OUTCOMES.refused ? RESOURCE_ERRORS.refused : RESOURCE_ERRORS.failed);

        setDialog((current) => ({ ...current, isBusy: false, error }));
        return false;
      }

      setDialog(CLOSED);
      await list.reload();
      onChanged?.(stored ? 'saved' : 'registered');

      return true;
    },
    [services, guard, list, dialog.resource, organizationId, onChanged],
  );

  const remove = useCallback(async () => {
    const target = dialog.resource;

    if (!target) {
      return;
    }

    setDialog((current) => ({ ...current, isBusy: true, error: '' }));

    const answer = await guard(() => services.resourceService.remove({ id: target.id }));

    if (answer?.isCancelled) {
      setDialog((current) => ({ ...current, isBusy: false }));
      return;
    }

    if (readActionAnswer(answer).outcome !== ACTION_OUTCOMES.done) {
      setDialog((current) => ({ ...current, isBusy: false, error: RESOURCE_ERRORS.failed }));
      return;
    }

    setDialog(CLOSED);
    await list.reload();
    onChanged?.('removed');
  }, [services, guard, list, dialog.resource, onChanged]);

  return {
    state: list.state,
    resources,
    choices,
    catalogs,
    dialog,
    openNew,
    open,
    openRemove,
    save,
    remove,
    close,
    reload: list.reload,
  };
}

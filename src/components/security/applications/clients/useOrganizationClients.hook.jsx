import { useCallback, useEffect, useMemo, useState } from 'react';

import { ACTION_OUTCOMES, readActionAnswer } from '@components/security/account/shared/security-flow';
import { useSecurityList } from '@components/security/account/shared/useSecurityBase.hook';

import {
  APPLICATION_SECTIONS,
  APP_TABS,
  CLIENT_FAMILIES,
  clientPayloadOf,
  readClient,
  readClients,
} from '../shared/organization-applications-flow';

export const CLIENT_VIEWS = Object.freeze({ record: 'record', secret: 'secret', rotate: 'rotate', retire: 'retire' });
export const CLIENT_ERRORS = Object.freeze({ refused: 'refused', failed: 'failed' });

const PAGE_SIZE = 200;
const OAUTH_PATH = '/oauth';
const CLOSED = Object.freeze({
  view: null,
  client: null,
  family: CLIENT_FAMILIES.app,
  tab: APP_TABS.data,
  secret: '',
  isBusy: false,
  error: '',
});
const sectionOf = (family) => (family === CLIENT_FAMILIES.service ? APPLICATION_SECTIONS.services : APPLICATION_SECTIONS.apps);

/** The address of the service as an application must write it: whole, even when the product reaches it through its own origin. */
function absoluteOf(baseUrl = '') {
  if (!baseUrl.startsWith('/')) {
    return baseUrl;
  }

  return typeof window === 'undefined' ? '' : `${window.location.origin}${baseUrl}`;
}

/**
 * The OAuth clients of an organization: the applications people sign in to and the services that
 * sign in by themselves, in one list. Registering, changing, rotating a secret and retiring ask
 * for a recent proof. A secret is held here only while its dialog shows it.
 *
 * @param {Object} args
 * @param {Object} args.services What `useOrganizationApplicationsServices` answers.
 * @param {Function} args.guard The guard of `useSecurityBase`.
 * @param {string} args.organizationId The organization.
 * @param {string} [args.locale] To sort by name.
 * @param {Function} [args.onChanged] Called with `(section, change)`: `'registered'`, `'saved'`, `'rotated'` or `'retired'`.
 */
export function useOrganizationClients({ services, guard, organizationId, locale = 'en', onChanged = null }) {
  const load = useCallback(
    () => services.clientService.get({ queryselector: 'organization-id', search: organizationId, pageSize: PAGE_SIZE }),
    [services, organizationId],
  );
  const list = useSecurityList(load);
  const [catalogs, setCatalogs] = useState(null);
  const [dialog, setDialog] = useState(CLOSED);
  const clients = useMemo(() => readClients(list.items, locale), [list.items, locale]);
  const apps = useMemo(() => clients.filter((client) => client.family === CLIENT_FAMILIES.app), [clients]);
  const machines = useMemo(() => clients.filter((client) => client.family === CLIENT_FAMILIES.service), [clients]);
  const address = useMemo(() => {
    const base = absoluteOf(services.clientService.resolveBaseUrl?.() || '');

    return base ? `${base.replace(/\/$/, '')}${OAUTH_PATH}` : '';
  }, [services]);

  useEffect(() => {
    let isAlive = true;

    services.clientService.get({ queryselector: 'catalogs' }).then((answer) => {
      if (isAlive && answer?.success) {
        setCatalogs(answer.result || null);
      }
    });

    return () => {
      isAlive = false;
    };
  }, [services]);

  const close = useCallback(() => setDialog(CLOSED), []);
  const openNew = useCallback((family) => setDialog({ ...CLOSED, view: CLIENT_VIEWS.record, family }), []);
  const open = useCallback(
    (client, tab = APP_TABS.data) => setDialog({ ...CLOSED, view: CLIENT_VIEWS.record, client, family: client.family, tab }),
    [],
  );
  const openRotate = useCallback(
    (client) => setDialog({ ...CLOSED, view: CLIENT_VIEWS.rotate, client, family: client.family }),
    [],
  );
  const openRetire = useCallback(
    (client) => setDialog({ ...CLOSED, view: CLIENT_VIEWS.retire, client, family: client.family }),
    [],
  );

  /** After a secret was copied: a rotated one goes back to its record, a new client is done. */
  const closeSecret = useCallback(() => {
    setDialog((current) =>
      current.wasRotated && current.client
        ? { ...CLOSED, view: CLIENT_VIEWS.record, client: current.client, family: current.family, tab: APP_TABS.credentials }
        : CLOSED,
    );
  }, []);

  const save = useCallback(
    async (draft) => {
      const stored = dialog.client;
      const family = dialog.family;
      const payload = clientPayloadOf({ draft, client: stored, organizationId });

      setDialog((current) => ({ ...current, isBusy: true, error: '' }));

      const answer = await guard(() =>
        stored ? services.clientService.update(payload) : services.clientService.create(payload),
      );

      if (answer?.isCancelled) {
        setDialog((current) => ({ ...current, isBusy: false }));
        return false;
      }

      const read = readActionAnswer(answer);

      if (read.outcome !== ACTION_OUTCOMES.done) {
        const error = read.outcome === ACTION_OUTCOMES.refused ? CLIENT_ERRORS.refused : CLIENT_ERRORS.failed;

        setDialog((current) => ({ ...current, isBusy: false, error }));
        return false;
      }

      const secret = !stored && read.result?.secret ? read.result.secret : '';

      setDialog(secret ? { ...CLOSED, view: CLIENT_VIEWS.secret, client: readClient(read.result), family, secret } : CLOSED);
      await list.reload();
      onChanged?.(sectionOf(family), stored ? 'saved' : 'registered');

      return true;
    },
    [services, guard, list, dialog.client, dialog.family, organizationId, onChanged],
  );

  const rotate = useCallback(
    async ({ keepSeconds }) => {
      const target = dialog.client;

      if (!target) {
        return;
      }

      setDialog((current) => ({ ...current, isBusy: true, error: '' }));

      const answer = await guard(() =>
        services.clientService.rotateSecret({ id: target.id, keep_previous_seconds: keepSeconds }),
      );

      if (answer?.isCancelled) {
        setDialog((current) => ({ ...current, isBusy: false }));
        return;
      }

      const read = readActionAnswer(answer);

      if (read.outcome !== ACTION_OUTCOMES.done || !read.result?.secret) {
        setDialog((current) => ({ ...current, isBusy: false, error: CLIENT_ERRORS.failed }));
        return;
      }

      setDialog({
        ...CLOSED,
        view: CLIENT_VIEWS.secret,
        client: readClient(read.result),
        family: target.family,
        secret: read.result.secret,
        wasRotated: true,
      });
      await list.reload();
      onChanged?.(sectionOf(target.family), 'rotated');
    },
    [services, guard, list, dialog.client, onChanged],
  );

  const retire = useCallback(async () => {
    const target = dialog.client;

    if (!target) {
      return;
    }

    setDialog((current) => ({ ...current, isBusy: true, error: '' }));

    const answer = await guard(() => services.clientService.remove({ id: target.id }));

    if (answer?.isCancelled) {
      setDialog((current) => ({ ...current, isBusy: false }));
      return;
    }

    if (readActionAnswer(answer).outcome !== ACTION_OUTCOMES.done) {
      setDialog((current) => ({ ...current, isBusy: false, error: CLIENT_ERRORS.failed }));
      return;
    }

    setDialog(CLOSED);
    await list.reload();
    onChanged?.(sectionOf(target.family), 'retired');
  }, [services, guard, list, dialog.client, onChanged]);

  return {
    state: list.state,
    clients,
    apps,
    services: machines,
    catalogs,
    address,
    dialog,
    openNew,
    open,
    openRotate,
    openRetire,
    save,
    rotate,
    retire,
    close,
    closeSecret,
    reload: list.reload,
  };
}

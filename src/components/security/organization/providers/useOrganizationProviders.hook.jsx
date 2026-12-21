import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { ACTION_OUTCOMES, readActionAnswer } from '@components/security/account/shared/security-flow';
import { useSecurityList } from '@components/security/account/shared/useSecurityBase.hook';

import {
  PROTOCOLS,
  connectorCatalogsReady,
  connectorPayloadOf,
  readConnector,
  readConnectorCatalogs,
  recordOf,
  returnAddressesOf,
} from '../shared/organization-security-flow';

export const CONNECTOR_VIEWS = Object.freeze({ record: 'record', remove: 'remove' });
export const CONNECTOR_ERRORS = Object.freeze({ refused: 'refused', failed: 'failed', catalogs: 'catalogs' });

const CLOSED = Object.freeze({ view: null, connector: null, serviceProvider: null, isBusy: false, error: '' });
const NO_CATALOGS = Object.freeze({ ok: false, types: [], authModes: {}, statuses: {} });

/** The address of the service as a provider must write it: whole, even when the product reaches it through its own origin. */
function absoluteOf(baseUrl = '') {
  if (!baseUrl.startsWith('/')) {
    return baseUrl;
  }

  return typeof window === 'undefined' ? '' : `${window.location.origin}${baseUrl}`;
}

/**
 * The identity providers of an organization: the list, connecting one, changing it and removing it.
 * Every change asks for a recent proof.
 *
 * @param {Object} args
 * @param {Object} args.services What `useOrganizationSecurityServices` answers.
 * @param {Function} args.guard The guard of `useSecurityBase`.
 * @param {string} args.organizationId The organization.
 * @param {Function} [args.onChanged] Called with `'connected'`, `'saved'` or `'removed'`.
 */
export function useOrganizationProviders({ services, guard, organizationId, onChanged = null }) {
  const load = useCallback(
    () => services.connectorService.get({ queryselector: 'organization-id', search: organizationId }),
    [services, organizationId],
  );
  const list = useSecurityList(load);
  const [catalogs, setCatalogs] = useState(NO_CATALOGS);
  const [dialog, setDialog] = useState(CLOSED);
  const askedCatalogs = useRef(0);
  const connectors = useMemo(() => list.items.map(readConnector).filter((connector) => connector.protocol), [list.items]);
  const addresses = useMemo(() => returnAddressesOf(absoluteOf(services.connectorService.resolveBaseUrl?.() || '')), [services]);

  const loadCatalogs = useCallback(async () => {
    const ticket = (askedCatalogs.current += 1);
    const read = readConnectorCatalogs(
      await services.connectorService.get({ queryselector: 'catalogs', organization_id: organizationId }),
    );

    if (ticket === askedCatalogs.current) {
      setCatalogs(read);
    }

    return read;
  }, [services, organizationId]);

  useEffect(() => {
    setCatalogs(NO_CATALOGS);
    loadCatalogs();

    return () => {
      askedCatalogs.current += 1;
    };
  }, [loadCatalogs]);

  const reload = useCallback(() => Promise.all([list.reload(), loadCatalogs()]), [list.reload, loadCatalogs]);

  const close = useCallback(() => setDialog(CLOSED), []);
  const openNew = useCallback(() => setDialog({ ...CLOSED, view: CONNECTOR_VIEWS.record }), []);
  const openRemove = useCallback((connector) => setDialog({ ...CLOSED, view: CONNECTOR_VIEWS.remove, connector }), []);

  /** What a SAML provider needs from this service is asked when its record opens. */
  const open = useCallback(
    async (connector) => {
      setDialog({ ...CLOSED, view: CONNECTOR_VIEWS.record, connector });

      if (connector.protocol !== PROTOCOLS.saml) {
        return;
      }

      const answer = await services.connectorService.get({
        queryselector: 'service-provider',
        search: connector.id,
        organization_id: organizationId,
      });
      const serviceProvider = recordOf(answer);

      setDialog((current) => (current.connector?.id === connector.id ? { ...current, serviceProvider } : current));
    },
    [services, organizationId],
  );

  const save = useCallback(
    async (draft, { asDraft = false } = {}) => {
      const stored = dialog.connector;

      setDialog((current) => ({ ...current, isBusy: true, error: '' }));

      // Without the catalogs the status of the connector would not be sent: they are asked again, and nothing is saved without them.
      const known = connectorCatalogsReady(catalogs) ? catalogs : await loadCatalogs();

      if (!connectorCatalogsReady(known)) {
        setDialog((current) => ({ ...current, isBusy: false, error: CONNECTOR_ERRORS.catalogs }));
        return false;
      }

      const payload = connectorPayloadOf({ draft, connector: stored, organizationId, catalogs: known, addresses, asDraft });

      const answer = await guard(() =>
        stored ? services.connectorService.update(payload) : services.connectorService.create(payload),
      );

      if (answer?.isCancelled) {
        setDialog((current) => ({ ...current, isBusy: false }));
        return false;
      }

      const read = readActionAnswer(answer);

      if (read.outcome !== ACTION_OUTCOMES.done) {
        const error = read.outcome === ACTION_OUTCOMES.refused ? CONNECTOR_ERRORS.refused : CONNECTOR_ERRORS.failed;

        setDialog((current) => ({ ...current, isBusy: false, error }));
        return false;
      }

      setDialog(CLOSED);
      await list.reload();
      onChanged?.(asDraft ? 'drafted' : stored ? 'saved' : 'connected');

      return true;
    },
    [services, guard, list, dialog.connector, organizationId, catalogs, loadCatalogs, addresses, onChanged],
  );

  const remove = useCallback(async () => {
    const target = dialog.connector;

    if (!target) {
      return;
    }

    setDialog((current) => ({ ...current, isBusy: true, error: '' }));

    const answer = await guard(() => services.connectorService.remove({ id: target.id }));

    if (answer?.isCancelled) {
      setDialog((current) => ({ ...current, isBusy: false }));
      return;
    }

    if (readActionAnswer(answer).outcome !== ACTION_OUTCOMES.done) {
      setDialog((current) => ({ ...current, isBusy: false, error: CONNECTOR_ERRORS.failed }));
      return;
    }

    setDialog(CLOSED);
    await list.reload();
    onChanged?.('removed');
  }, [services, guard, list, dialog.connector, onChanged]);

  return {
    state: list.state,
    connectors,
    catalogs,
    addresses,
    dialog,
    openNew,
    open,
    openRemove,
    save,
    remove,
    close,
    reload,
  };
}

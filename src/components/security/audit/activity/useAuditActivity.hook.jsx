import { useCallback, useEffect, useRef, useState } from 'react';

import { LIST_STATES } from '@components/security/account/shared/security-flow';

import { DEFAULT_FILTERS, isRangeBackwards, queryOf, readEntries, readOneEntry } from '../shared/organization-audit-flow';

export const ENTRY_STATES = Object.freeze({ loading: 'loading', ready: 'ready', missing: 'missing' });

const EMPTY = Object.freeze({
  state: LIST_STATES.loading,
  entries: [],
  total: 0,
  page: 0,
  isLoadingMore: false,
  hasMoreFailed: false,
});
const CLOSED = Object.freeze({ isOpen: false, state: ENTRY_STATES.ready, entry: null });

/**
 * The activity of the security log of an organization: the entries, the newest first, narrowed by
 * what happened, how it ended, who did it and when, and the one entry that is opened.
 *
 * @param {Object} args
 * @param {Object} args.services The services of the log (see `useOrganizationAuditServices`).
 * @param {string} args.organizationId The organization.
 * @param {boolean} [args.isEnabled=true] False while the person is not known to be allowed: nothing is asked.
 */
export function useAuditActivity({ services, organizationId, isEnabled = true }) {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [list, setList] = useState(EMPTY);
  const [dialog, setDialog] = useState(CLOSED);
  const asked = useRef(0);
  const isAlive = useRef(true);

  useEffect(() => {
    isAlive.current = true;

    return () => {
      isAlive.current = false;
    };
  }, []);

  const load = useCallback(
    async (nextFilters, page) => {
      const ticket = (asked.current += 1);
      const isFirst = page === 1;

      setList((current) =>
        isFirst
          ? { ...current, state: LIST_STATES.loading, hasMoreFailed: false }
          : { ...current, isLoadingMore: true, hasMoreFailed: false },
      );

      const read = readEntries(await services.auditService.get(queryOf({ organizationId, filters: nextFilters, page })));

      if (!isAlive.current || ticket !== asked.current) {
        return;
      }

      if (!read.ok) {
        setList((current) =>
          isFirst ? { ...EMPTY, state: LIST_STATES.failed } : { ...current, isLoadingMore: false, hasMoreFailed: true },
        );
        return;
      }

      setList((current) => ({
        state: LIST_STATES.ready,
        entries: isFirst ? read.entries : [...current.entries, ...read.entries],
        total: read.total,
        page,
        isLoadingMore: false,
        hasMoreFailed: false,
      }));
    },
    [services, organizationId],
  );

  // Another organization starts with its own log: no filters, no entries and nothing opened of the one before.
  const shownOrganization = useRef(organizationId);

  useEffect(() => {
    if (shownOrganization.current === organizationId) {
      return;
    }

    shownOrganization.current = organizationId;
    setFilters(DEFAULT_FILTERS);
    setList(EMPTY);
    setDialog(CLOSED);
  }, [organizationId]);

  useEffect(() => {
    if (isEnabled && !isRangeBackwards(filters)) {
      load(filters, 1);
    }
  }, [isEnabled, load, filters]);

  const setFilter = useCallback((key, value) => setFilters((current) => ({ ...current, [key]: value || '' })), []);
  const clear = useCallback(() => setFilters(DEFAULT_FILTERS), []);
  const reload = useCallback(() => load(filters, 1), [load, filters]);
  const loadMore = useCallback(() => load(filters, list.page + 1), [load, filters, list.page]);

  const close = useCallback(() => setDialog(CLOSED), []);
  const open = useCallback((entry) => setDialog({ isOpen: true, state: ENTRY_STATES.ready, entry }), []);

  /** Opens an entry that is not in the list: by its id, or by its number in the chain. */
  const openBy = useCallback(
    async ({ id = '', sequence = null }) => {
      setDialog({ isOpen: true, state: ENTRY_STATES.loading, entry: null });

      const answer = id
        ? await services.auditService.get({ queryselector: 'id', search: id })
        : await services.auditService.get({ queryselector: 'organization-id', search: organizationId, sequence, pageSize: 1 });
      const { entry } = readOneEntry(answer);

      if (!isAlive.current) {
        return;
      }

      setDialog((current) =>
        current.isOpen ? { isOpen: true, state: entry ? ENTRY_STATES.ready : ENTRY_STATES.missing, entry } : current,
      );
    },
    [services, organizationId],
  );

  return {
    ...list,
    filters,
    isBackwards: isRangeBackwards(filters),
    hasMore: list.entries.length < list.total,
    setFilter,
    clear,
    reload,
    loadMore,
    dialog,
    open,
    openBy,
    close,
  };
}

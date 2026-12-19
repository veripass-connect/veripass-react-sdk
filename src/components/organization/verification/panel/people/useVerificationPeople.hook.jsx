import { useCallback, useEffect, useRef, useState } from 'react';

import {
  ASK_AUDIENCES,
  ASK_OUTCOMES,
  DEFAULT_REMINDER_DAYS,
  LOAD_STATES,
  NO_FILTERS,
  PEOPLE_PAGE,
  SEARCH_DELAY,
  addPeople,
  readAsk,
  readPeople,
  withAsked,
} from '../shared/organization-verification-flow';

const EMPTY = Object.freeze({
  state: LOAD_STATES.loading,
  people: [],
  total: 0,
  counts: { total: 0, verified: 0, basic: 0, unverified: 0 },
  canAsk: false,
  asking: { missing: 0, basic: 0, unverified: 0, recent: 0, askable: 0 },
  reminderDays: DEFAULT_REMINDER_DAYS,
  page: 1,
});

/**
 * The people of an organization with their verification level: the list by pages, its search and
 * its filter by level. The counts are of the whole organization, whatever the filters say. It also
 * asks a person, or everybody who is missing, to verify their identity: the person decides.
 *
 * @param {Object} args
 * @param {Object} args.services What `useOrganizationVerificationServices` returns.
 * @param {string} args.organizationId The organization.
 * @param {boolean} [args.isEnabled=true] False while the person is not known to see the verification.
 */
export function useVerificationPeople({ services, organizationId, isEnabled = true }) {
  const [list, setList] = useState(EMPTY);
  const [filters, setFilters] = useState(NO_FILTERS);
  const [typed, setTyped] = useState('');
  const [more, setMore] = useState({ isBusy: false, hasFailed: false });
  const turn = useRef(0);

  const load = useCallback(
    async (wanted) => {
      const own = ++turn.current;

      setList((current) => ({ ...current, state: LOAD_STATES.loading }));
      setMore({ isBusy: false, hasFailed: false });

      const answer = await services.requestService.getPeople({
        organizationId,
        level: wanted.level,
        text: wanted.text.trim(),
        page: 1,
        pageSize: PEOPLE_PAGE,
      });

      if (own !== turn.current) {
        return;
      }

      const read = readPeople(answer);

      setList((current) =>
        read.state === LOAD_STATES.ready ? { ...read, page: 1 } : { ...current, people: [], state: read.state },
      );
    },
    [services, organizationId],
  );

  useEffect(() => {
    if (isEnabled) {
      load(filters);
    }
  }, [isEnabled, load, filters]);

  useEffect(() => {
    if (typed === filters.text) {
      return undefined;
    }

    const timer = setTimeout(() => setFilters((current) => ({ ...current, text: typed })), SEARCH_DELAY);

    return () => clearTimeout(timer);
  }, [typed, filters.text]);

  const loadMore = useCallback(async () => {
    const own = turn.current;
    const page = list.page + 1;

    setMore({ isBusy: true, hasFailed: false });

    const answer = await services.requestService.getPeople({
      organizationId,
      level: filters.level,
      text: filters.text.trim(),
      page,
      pageSize: PEOPLE_PAGE,
    });

    if (own !== turn.current) {
      return;
    }

    const read = readPeople(answer);

    if (read.state !== LOAD_STATES.ready) {
      setMore({ isBusy: false, hasFailed: true });
      return;
    }

    setList((current) => ({ ...read, people: addPeople(current.people, read.people), page }));
    setMore({ isBusy: false, hasFailed: false });
  }, [services, organizationId, filters, list.page]);

  const clear = useCallback(() => {
    setTyped('');
    setFilters(NO_FILTERS);
  }, []);

  /** Asks one person. The row carries the request at once and the counts move with it. */
  const ask = useCallback(
    async (person) => {
      const read = readAsk(await services.requestService.create({ organization_id: organizationId, user_id: person.id }));

      if (read.outcome === ASK_OUTCOMES.done && read.asked.length) {
        setList((current) => ({
          ...current,
          people: withAsked(current.people, read.asked),
          asking: {
            ...current.asking,
            recent: current.asking.recent + 1,
            askable: Math.max(0, current.asking.askable - 1),
          },
        }));
      }

      return read;
    },
    [services, organizationId],
  );

  /** Asks everybody who is not verified. The list is read again: only the service knows who was asked. */
  const askAll = useCallback(async () => {
    const read = readAsk(
      await services.requestService.create({ organization_id: organizationId, audience: ASK_AUDIENCES.missing }),
    );

    if (read.outcome === ASK_OUTCOMES.done) {
      load(filters);
    }

    return read;
  }, [services, organizationId, load, filters]);

  return {
    ...list,
    filters,
    typed,
    hasMore: list.people.length < list.total,
    isMoreBusy: more.isBusy,
    hasMoreFailed: more.hasFailed,
    setTyped,
    setLevel: (level) => setFilters((current) => ({ ...current, level })),
    clear,
    reload: () => load(filters),
    loadMore,
    ask,
    askAll,
  };
}

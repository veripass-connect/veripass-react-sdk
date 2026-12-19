import { useCallback, useEffect, useRef, useState } from 'react';

import { ACTION_OUTCOMES, LIST_STATES, readActionAnswer } from '@components/security/account/shared/security-flow';

import { memberSessionsQueryOf, readMemberSessions, readPersonSessions } from '../shared/organization-security-flow';

const SEARCH_DELAY = 300;
const CLOSED = Object.freeze({
  person: null,
  state: LIST_STATES.loading,
  sessions: [],
  isMe: false,
  canClose: false,
  notice: '',
  busyId: '',
  isConfirming: false,
  isClosingAll: false,
});

/**
 * The sessions one person has open in an organization, in a dialog: see them, close one, close all.
 * Closing asks for a recent proof. The session of who is looking is never closed from here.
 *
 * @param {Object} args `services` (with `memberSessionService`), `guard` and `organizationId`.
 * @param {Function} [args.onClosedOne] Called with `{ person }` after one session is closed.
 * @param {Function} [args.onClosedAll] Called with `{ person, closed }` after all of them are.
 */
export function useMemberSessionDialog({ services, guard, organizationId, onClosedOne = null, onClosedAll = null }) {
  const [dialog, setDialog] = useState(CLOSED);
  const personId = dialog.person?.id || '';

  const load = useCallback(
    async (id) => {
      const read = readPersonSessions(
        await services.memberSessionService.get({ queryselector: 'user-id', search: id, organization_id: organizationId }),
      );

      setDialog((current) => {
        if (current.person?.id !== id) {
          return current;
        }

        if (!read.ok) {
          return { ...current, state: LIST_STATES.failed };
        }

        return {
          ...current,
          state: LIST_STATES.ready,
          sessions: read.sessions,
          isMe: read.isMe,
          canClose: read.canClose,
          person: { ...current.person, name: read.person.name || current.person.name, email: read.person.email },
        };
      });
    },
    [services, organizationId],
  );

  const open = useCallback(
    (person) => {
      setDialog({ ...CLOSED, person: { id: person.id, name: person.name || '', email: person.email || '' } });
      load(person.id);
    },
    [load],
  );
  const close = useCallback(() => setDialog(CLOSED), []);
  const reload = useCallback(() => {
    setDialog((current) => ({ ...current, state: LIST_STATES.loading, notice: '' }));
    load(personId);
  }, [load, personId]);

  const closeOne = useCallback(
    async (session) => {
      setDialog((current) => ({ ...current, busyId: session.id, notice: '' }));

      const answer = await guard(() =>
        services.memberSessionService.close({ organization_id: organizationId, user_id: personId, id: session.id }),
      );

      if (answer?.isCancelled) {
        setDialog((current) => ({ ...current, busyId: '' }));
        return false;
      }

      if (readActionAnswer(answer).outcome !== ACTION_OUTCOMES.done) {
        setDialog((current) => ({ ...current, busyId: '', notice: 'notClosed' }));
        return false;
      }

      setDialog((current) => ({
        ...current,
        busyId: '',
        notice: 'closedOne',
        sessions: current.sessions.filter((entry) => entry.id !== session.id),
      }));
      onClosedOne?.({ person: dialog.person });

      return true;
    },
    [services, guard, organizationId, personId, dialog.person, onClosedOne],
  );

  const askCloseAll = useCallback(() => setDialog((current) => ({ ...current, isConfirming: true, notice: '' })), []);
  const cancelCloseAll = useCallback(() => setDialog((current) => ({ ...current, isConfirming: false })), []);

  const closeAll = useCallback(async () => {
    const { person } = dialog;

    setDialog((current) => ({ ...current, isClosingAll: true }));

    const answer = await guard(() =>
      services.memberSessionService.close({ organization_id: organizationId, user_id: person.id }),
    );

    if (answer?.isCancelled) {
      setDialog((current) => ({ ...current, isClosingAll: false }));
      return false;
    }

    const read = readActionAnswer(answer);

    if (read.outcome !== ACTION_OUTCOMES.done) {
      setDialog((current) => ({ ...current, isClosingAll: false, isConfirming: false, notice: 'notClosed' }));
      return false;
    }

    setDialog(CLOSED);
    onClosedAll?.({ person, closed: Number(read.result?.closed) || 0 });

    return true;
  }, [services, guard, organizationId, dialog, onClosedAll]);

  return { ...dialog, isOpen: Boolean(dialog.person), open, close, reload, closeOne, askCloseAll, cancelCloseAll, closeAll };
}

/**
 * Who has an organization open now: the people, searched by name or email and brought a few at a
 * time, and the dialog with the sessions of one of them.
 *
 * @param {Object} args `services`, `guard`, `organizationId` (see `useOrganizationProviders`).
 * @param {boolean} [args.canRead=true] False when the person may not see the accounts of the members: nothing is asked.
 * @param {Function} [args.onChanged] Called with `'closed'` after any session is closed.
 */
export function useOrganizationMemberSessions({ services, guard, organizationId, canRead = true, onChanged = null }) {
  const [list, setList] = useState({ state: LIST_STATES.loading, people: [], peopleCount: 0, sessions: 0, oldestAt: null });
  const [typed, setTyped] = useState('');
  const [text, setText] = useState('');
  const [lastClosed, setLastClosed] = useState(null);
  const asked = useRef(0);

  const fetchPage = useCallback(
    async ({ page, search }) => {
      const turn = ++asked.current;
      const read = readMemberSessions(
        await services.memberSessionService.get(memberSessionsQueryOf({ organizationId, text: search, page })),
      );

      if (turn !== asked.current) {
        return;
      }

      setList((current) => {
        if (!read.ok) {
          return page > 1 ? { ...current, isLoadingMore: false, moreFailed: true } : { ...current, state: LIST_STATES.failed };
        }

        return {
          ...read,
          state: LIST_STATES.ready,
          people:
            page > 1
              ? [...current.people, ...read.people.filter((person) => !current.people.some((entry) => entry.id === person.id))]
              : read.people,
          page,
          isLoadingMore: false,
          moreFailed: false,
        };
      });
    },
    [services, organizationId],
  );

  const reload = useCallback(() => {
    if (!canRead) {
      return;
    }

    setList((current) => ({ ...current, state: current.people.length ? current.state : LIST_STATES.loading }));
    fetchPage({ page: 1, search: text });
  }, [canRead, fetchPage, text]);

  useEffect(() => {
    reload();
  }, [reload]);

  useEffect(() => {
    const timer = setTimeout(() => setText(typed.trim()), SEARCH_DELAY);

    return () => clearTimeout(timer);
  }, [typed]);

  const more = useCallback(() => {
    setList((current) => ({ ...current, isLoadingMore: true }));
    fetchPage({ page: (list.page || 1) + 1, search: text });
  }, [fetchPage, list.page, text]);

  const clear = useCallback(() => {
    setTyped('');
    setText('');
  }, []);

  const dialog = useMemberSessionDialog({
    services,
    guard,
    organizationId,
    onClosedOne: () => {
      fetchPage({ page: 1, search: text });
      onChanged?.('closed');
    },
    onClosedAll: (closed) => {
      setLastClosed(closed);
      fetchPage({ page: 1, search: text });
      onChanged?.('closed');
    },
  });

  return {
    ...list,
    typed,
    text,
    isSearching: typed.trim() !== text,
    hasMore: list.state === LIST_STATES.ready && list.people.length < list.peopleCount,
    lastClosed,
    setTyped,
    clear,
    more,
    reload,
    dialog,
  };
}

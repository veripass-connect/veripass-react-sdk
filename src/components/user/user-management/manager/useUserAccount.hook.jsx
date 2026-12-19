import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { LOAD_STATES, SAVE_OUTCOMES, firstNameOf, personNameOf, readSave, verificationOf } from '../shared/people-flow';
import { isOwnAccount, readAccount } from './user-manager-flow';

const EMPTY = Object.freeze({ state: LOAD_STATES.loading, account: null });

/**
 * The account the manager shows: its record, whose it is and the one way every section saves.
 * The record is asked by its id and, when nothing has that id, by its identity.
 *
 * @param {Object} args
 * @param {Object} args.services What `usePeopleServices` answers.
 * @param {string} args.userId The account to show.
 * @param {{ personIds: Array<string>, isAdmin: boolean }} args.session Who looks.
 * @param {boolean} [args.canEdit] Overrides who may change the account: by default its owner and a host administrator.
 * @returns {{ state: string, account: Object|null, isOwn: boolean, canEdit: boolean, name: string,
 *   firstName: string, level: string, reload: Function, save: Function }}
 */
export function useUserAccount({ services, userId, session, canEdit = undefined }) {
  const [data, setData] = useState(EMPTY);
  const isAlive = useRef(true);
  const asked = useRef(0);

  const load = useCallback(async () => {
    const ticket = (asked.current += 1);

    if (!userId) {
      setData({ state: LOAD_STATES.missing, account: null });
      return;
    }

    const ask = (queryselector) => services.userManagementService.getByParameters({ queryselector, search: userId });
    const byId = readAccount(await ask('id'));
    const read = byId.state === LOAD_STATES.missing ? readAccount(await ask('identity')) : byId;

    if (isAlive.current && ticket === asked.current) {
      setData(read);
    }
  }, [services, userId]);

  useEffect(() => {
    isAlive.current = true;
    setData(EMPTY);
    load();

    return () => {
      isAlive.current = false;
    };
  }, [load]);

  const reload = useCallback(() => {
    setData(EMPTY);

    return load();
  }, [load]);

  const accountId = data.account?.id;
  const save = useCallback(
    async (changes) => {
      const read = readSave(await services.userManagementService.update({ id: accountId, ...changes }));

      if (read.outcome === SAVE_OUTCOMES.done) {
        await load();
      }

      return read;
    },
    [services, accountId, load],
  );

  return useMemo(() => {
    const profile = data.account?.profile || {};
    const isOwn = isOwnAccount(data.account, session.personIds);

    return {
      state: data.state,
      account: data.account,
      isOwn,
      canEdit: canEdit ?? (isOwn || session.isAdmin),
      name: personNameOf(profile),
      firstName: firstNameOf(profile),
      level: verificationOf(profile),
      reload,
      save,
    };
  }, [data, session.personIds, session.isAdmin, canEdit, reload, save]);
}

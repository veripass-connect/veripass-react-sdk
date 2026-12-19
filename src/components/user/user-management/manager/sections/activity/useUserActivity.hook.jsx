import { useCallback, useState } from 'react';

import { LOAD_STATES, itemsOf, readItems } from '../../../shared/people-flow';
import { ACTIVITY_PAGE, readActivity } from '../../user-manager-flow';
import { useUserRead } from '../../useUserRead.hook';

/**
 * The activity of an account, the most recent first. The service is asked for the events of this
 * person alone; a person without the permission to see the audit log gets `refused`.
 *
 * @param {Object} args
 * @param {Object} args.services What `usePeopleServices` answers.
 * @param {Object} args.account What `useUserAccount` answers.
 * @param {string} args.locale
 */
export function useUserActivity({ services, account, locale }) {
  const userId = account.account.id;
  const [shown, setShown] = useState(ACTIVITY_PAGE);

  const load = useCallback(async () => {
    const answer = await services.eventLoggerService.getByParameters({ queryselector: 'user-id', search: userId });
    const read = readItems(answer);

    return { state: read.state, value: read.state === LOAD_STATES.ready ? readActivity(itemsOf(answer), { locale }) : [] };
  }, [services, userId, locale]);
  const activity = useUserRead(load);
  const events = activity.value || [];

  return {
    state: activity.state,
    events: events.slice(0, shown),
    hasMore: events.length > shown,
    showMore: () => setShown((count) => count + ACTIVITY_PAGE),
    reload: activity.reload,
  };
}

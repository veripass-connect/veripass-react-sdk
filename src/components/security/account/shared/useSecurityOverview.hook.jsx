import { useCallback, useEffect, useRef, useState } from 'react';

import { LIST_STATES, readOverview } from './security-flow';

/**
 * What the panel knows about the account besides its lists: the password, how this session was
 * opened and what the organization asks. Answers `{ state, overview, reload }`.
 */
export function useSecurityOverview({ services }) {
  const [state, setState] = useState({ state: LIST_STATES.loading, overview: null });
  const isAlive = useRef(true);

  const reload = useCallback(async () => {
    const overview = readOverview(await services.accountSecurityService.get({ queryselector: 'mine' }));

    if (!isAlive.current) {
      return;
    }

    setState((current) => (overview.ok ? { state: LIST_STATES.ready, overview } : { ...current, state: LIST_STATES.failed }));
  }, [services]);

  useEffect(() => {
    isAlive.current = true;
    reload();

    return () => {
      isAlive.current = false;
    };
  }, [reload]);

  return { ...state, reload };
}

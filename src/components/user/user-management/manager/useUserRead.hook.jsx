import { useCallback, useEffect, useRef, useState } from 'react';

import { LOAD_STATES } from '../shared/people-flow';

/**
 * Something a section asks the services for. `load` answers `{ state, value }` and must keep its
 * identity between renders. `reload({ isQuiet: true })` asks again without showing the wait.
 *
 * @returns {{ state: string, value: any, reload: Function }}
 */
export function useUserRead(load) {
  const [read, setRead] = useState({ state: LOAD_STATES.loading, value: null });
  const isAlive = useRef(true);
  const asked = useRef(0);

  const reload = useCallback(
    async ({ isQuiet = false } = {}) => {
      const ticket = (asked.current += 1);

      if (!isQuiet) {
        setRead((current) => ({ ...current, state: LOAD_STATES.loading }));
      }

      const next = await load();

      if (isAlive.current && ticket === asked.current) {
        setRead(next);
      }
    },
    [load],
  );

  useEffect(() => {
    isAlive.current = true;
    reload();

    return () => {
      isAlive.current = false;
    };
  }, [reload]);

  return { ...read, reload };
}

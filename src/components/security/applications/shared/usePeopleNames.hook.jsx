import { useEffect, useRef, useState } from 'react';

import { recordOf } from '@components/security/organization/shared/organization-security-flow';

import { readPersonName } from './organization-applications-flow';

const MOST_PEOPLE = 100;

/**
 * The names of some people of the organization, by their id, as the directory of the service
 * tells them. A person the directory does not answer stays without a name: the screen says
 * "a person of the organization" and never an id.
 *
 * A name is kept once it arrives: an answer still on its way when the ids change is kept too, and
 * an id without a name is asked again the next time the ids change. A new `scope` (another
 * organization) forgets every name and drops the answers still on their way.
 */
export function usePeopleNames({ services, ids = [], scope = '' }) {
  const [names, setNames] = useState({});
  const known = useRef(new Set());
  const asking = useRef(new Set());
  const round = useRef(0);
  const key = [...new Set(ids.filter(Boolean))].sort().join(',');

  useEffect(() => {
    known.current = new Set();
    asking.current = new Set();
    setNames({});

    return () => {
      round.current += 1;
    };
  }, [scope]);

  useEffect(() => {
    const current = round.current;
    const pending = key
      .split(',')
      .filter((id) => id && !known.current.has(id) && !asking.current.has(id))
      .slice(0, MOST_PEOPLE);

    pending.forEach((id) => asking.current.add(id));
    pending.forEach(async (id) => {
      const name = readPersonName(
        recordOf(await services.userService.getByParameters({ queryselector: 'id', search: id })) || {},
      );

      if (current !== round.current) {
        return;
      }

      asking.current.delete(id);

      if (!name) {
        return;
      }

      known.current.add(id);
      setNames((shown) => ({ ...shown, [id]: name }));
    });
  }, [services, key]);

  return names;
}

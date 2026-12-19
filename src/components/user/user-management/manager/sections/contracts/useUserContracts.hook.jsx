import { useCallback } from 'react';

import { LOAD_STATES, itemsOf, readItems } from '../../../shared/people-flow';
import { readContracts } from '../../user-manager-flow';
import { useUserRead } from '../../useUserRead.hook';

/**
 * The contracts of the signed-in person: the service only tells a person about their own, so
 * this is never asked for somebody else's account.
 *
 * @param {Object} args
 * @param {Object} args.services What `usePeopleServices` answers.
 * @param {Object} args.account What `useUserAccount` answers.
 */
export function useUserContracts({ services, account }) {
  const { id, identity } = account.account;

  const load = useCallback(async () => {
    const answer = await services.identityContractService.getMine();
    const read = readItems(answer);

    return { state: read.state, value: read.state === LOAD_STATES.ready ? readContracts(itemsOf(answer), [identity, id]) : [] };
  }, [services, id, identity]);
  const contracts = useUserRead(load);

  return { state: contracts.state, contracts: contracts.value || [], reload: contracts.reload };
}

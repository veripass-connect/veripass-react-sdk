import { useCallback, useEffect, useRef, useState } from 'react';

import { ACTION_OUTCOMES, LIST_STATES, readActionAnswer } from '@components/security/account/shared/security-flow';

import { REQUIREMENTS, readPolicy } from '../shared/organization-security-flow';

/**
 * Who must use a second step in an organization. Changing it asks for a recent proof.
 *
 * @param {Object} args `services`, `guard`, `organizationId` (see `useOrganizationProviders`).
 * @param {Function} [args.onChanged] Called with `'saved'`.
 */
export function useOrganizationTwoStep({ services, guard, organizationId, onChanged = null }) {
  const [policy, setPolicy] = useState({ state: LIST_STATES.loading, requirement: REQUIREMENTS.optional });
  const [action, setAction] = useState({ isBusy: false, error: false });
  const asked = useRef(0);

  const reload = useCallback(async () => {
    const ticket = (asked.current += 1);
    const read = readPolicy(await services.policyService.get({ queryselector: 'organization-id', search: organizationId }));

    if (ticket !== asked.current) {
      return;
    }

    setPolicy((current) =>
      read.ok ? { state: LIST_STATES.ready, requirement: read.requirement } : { ...current, state: LIST_STATES.failed },
    );
  }, [services, organizationId]);

  useEffect(() => {
    reload();
  }, [reload]);

  const save = useCallback(
    async (requirement) => {
      setAction({ isBusy: true, error: false });

      const answer = await guard(() =>
        services.policyService.update({ organization_id: organizationId, second_factor: { requirement } }),
      );

      if (answer?.isCancelled) {
        setAction({ isBusy: false, error: false });
        return false;
      }

      if (readActionAnswer(answer).outcome !== ACTION_OUTCOMES.done) {
        setAction({ isBusy: false, error: true });
        return false;
      }

      setAction({ isBusy: false, error: false });
      setPolicy({ state: LIST_STATES.ready, requirement });
      onChanged?.('saved');

      return true;
    },
    [services, guard, organizationId, onChanged],
  );

  return { ...policy, isRequired: policy.requirement === REQUIREMENTS.required, ...action, save, reload };
}

import { useCallback, useState } from 'react';

import { USER_EVENTS } from '@components/user/user-management/manager/user-manager-flow';
import { useUserRead } from '@components/user/user-management/manager/useUserRead.hook';
import { SAVE_OUTCOMES, readItems, readSave } from '@components/user/user-management/shared/people-flow';

const WITHOUT_DELETED = 'deleted';

/**
 * Assigning an access profile to a person: the profiles to choose from, asked once, and the
 * assignment itself.
 *
 * @param {Object} args
 * @param {Object} args.services What `usePeopleServices` answers.
 * @param {string} args.identity The identity of the person, or the id of their account.
 * @param {string} [args.organizationId] Only the profiles of this organization. Without it, every profile the person may see.
 * @param {Function} [args.onEvent] Called with `{ action, namespace: 'veripass', payload, error }`
 *   (`USER_EVENTS.profileAssigned`, `USER_EVENTS.profileError`).
 * @param {Function} [args.onAssigned] Called once the profile was assigned.
 */
export function useAssignAccessProfile({ services, identity, organizationId = '', onEvent = null, onAssigned = null }) {
  const [profile, setProfile] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [failure, setFailure] = useState('');

  const load = useCallback(async () => {
    const query = organizationId ? { queryselector: 'organization-id', search: organizationId } : { queryselector: 'all' };
    const read = readItems(await services.accessProfileService.getByParameters({ ...query, exclude_status: WITHOUT_DELETED }));

    return { state: read.state, value: read.items };
  }, [services, organizationId]);
  const profiles = useUserRead(load);

  const assign = async () => {
    setIsSaving(true);
    setFailure('');

    const answer = await services.userManagementService.assignAccessProfile({ identity, access_profile_id: profile.id });
    const { outcome } = readSave(answer);

    setIsSaving(false);

    if (outcome !== SAVE_OUTCOMES.done) {
      setFailure(outcome);
      onEvent?.({ action: USER_EVENTS.profileError, namespace: 'veripass', error: answer });
      return;
    }

    setProfile(null);
    onEvent?.({ action: USER_EVENTS.profileAssigned, namespace: 'veripass', payload: answer });
    onAssigned?.(answer);
  };

  return { state: profiles.state, profiles: profiles.value || [], profile, choose: setProfile, isSaving, failure, assign };
}

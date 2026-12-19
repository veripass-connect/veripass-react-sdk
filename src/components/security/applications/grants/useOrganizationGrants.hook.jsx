import { useCallback, useMemo, useState } from 'react';

import { ACTION_OUTCOMES, readActionAnswer } from '@components/security/account/shared/security-flow';
import { useSecurityList } from '@components/security/account/shared/useSecurityBase.hook';

import { peopleOf, readGrants } from '../shared/organization-applications-flow';
import { usePeopleNames } from '../shared/usePeopleNames.hook';

export const GRANT_VIEWS = Object.freeze({ detail: 'detail', revoke: 'revoke' });

const PAGE_SIZE = 200;
const CLOSED = Object.freeze({ view: null, grant: null, isBusy: false, error: false });

/**
 * What the people of an organization allowed applications to do with their account: the list and
 * taking one away. Each person can also take theirs away from the security of their account.
 *
 * @param {Object} args `services`, `guard`, `organizationId` (see `useOrganizationClients`).
 * @param {Function} [args.onChanged] Called with `'revoked'`.
 */
export function useOrganizationGrants({ services, guard, organizationId, onChanged = null }) {
  const load = useCallback(
    () => services.consentService.get({ queryselector: 'organization-id', search: organizationId, pageSize: PAGE_SIZE }),
    [services, organizationId],
  );
  const list = useSecurityList(load);
  const [dialog, setDialog] = useState(CLOSED);
  const grants = useMemo(() => readGrants(list.items), [list.items]);
  const names = usePeopleNames({ services, ids: grants.map((grant) => grant.userId) });
  const people = useMemo(() => peopleOf(grants), [grants]);

  const close = useCallback(() => setDialog(CLOSED), []);
  const open = useCallback((grant) => setDialog({ ...CLOSED, view: GRANT_VIEWS.detail, grant }), []);
  const openRevoke = useCallback((grant) => setDialog({ ...CLOSED, view: GRANT_VIEWS.revoke, grant }), []);

  const revoke = useCallback(async () => {
    const target = dialog.grant;

    if (!target) {
      return;
    }

    setDialog((current) => ({ ...current, isBusy: true, error: false }));

    const answer = await guard(() => services.consentService.remove({ id: target.id }));

    if (answer?.isCancelled) {
      setDialog((current) => ({ ...current, isBusy: false }));
      return;
    }

    if (readActionAnswer(answer).outcome !== ACTION_OUTCOMES.done) {
      setDialog((current) => ({ ...current, isBusy: false, error: true }));
      return;
    }

    setDialog(CLOSED);
    await list.reload();
    onChanged?.('revoked');
  }, [services, guard, list, dialog.grant, onChanged]);

  return { state: list.state, grants, names, people, dialog, open, openRevoke, revoke, close, reload: list.reload };
}

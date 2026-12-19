import { useCallback, useMemo, useState } from 'react';

import { ACTION_OUTCOMES, readActionAnswer } from '@components/security/account/shared/security-flow';
import { useSecurityList } from '@components/security/account/shared/useSecurityBase.hook';

import {
  DOMAIN_OUTCOMES,
  domainClaimProblemOf,
  isDomainName,
  readDomain,
  readDomainAnswer,
} from '../shared/organization-security-flow';

export const DOMAIN_VIEWS = Object.freeze({ add: 'add', record: 'record', remove: 'remove' });
export const DOMAIN_ERRORS = Object.freeze({
  invalid: 'invalid',
  public: 'public',
  taken: 'taken',
  full: 'full',
  notFound: 'not_found',
  limited: 'limited',
  failed: 'failed',
});

const CLOSED = Object.freeze({ view: null, domain: null, isBusy: false, error: '', isJustProved: false });

/**
 * Why a domain was not proved: its record is not seen yet, or another organization proved it first.
 * The service answers both with 409, so only its message tells them apart.
 */
function checkErrorOf(read, answer) {
  if (read.outcome === DOMAIN_OUTCOMES.limited) {
    return DOMAIN_ERRORS.limited;
  }

  if (read.outcome !== DOMAIN_OUTCOMES.taken) {
    return DOMAIN_ERRORS.failed;
  }

  return /another organization/i.test(answer?.message || '') ? DOMAIN_ERRORS.taken : DOMAIN_ERRORS.notFound;
}

/**
 * The email domains of an organization: the list, claiming one, proving it with its DNS record
 * and removing it. Every change asks for a recent proof.
 *
 * @param {Object} args `services`, `guard`, `organizationId` (see `useOrganizationProviders`).
 * @param {Function} [args.onChanged] Called with `'claimed'`, `'proved'` or `'removed'`.
 */
export function useOrganizationDomains({ services, guard, organizationId, onChanged = null }) {
  const load = useCallback(
    () => services.domainService.get({ queryselector: 'organization-id', search: organizationId }),
    [services, organizationId],
  );
  const list = useSecurityList(load);
  const [dialog, setDialog] = useState(CLOSED);
  const domains = useMemo(() => list.items.map(readDomain), [list.items]);
  const proved = useMemo(() => domains.filter((domain) => domain.isProved).map((domain) => domain.domain), [domains]);

  const close = useCallback(() => setDialog(CLOSED), []);
  const openAdd = useCallback(() => setDialog({ ...CLOSED, view: DOMAIN_VIEWS.add }), []);
  const openRecord = useCallback((domain) => setDialog({ ...CLOSED, view: DOMAIN_VIEWS.record, domain }), []);
  const openRemove = useCallback((domain) => setDialog({ ...CLOSED, view: DOMAIN_VIEWS.remove, domain }), []);

  const add = useCallback(
    async (text) => {
      const name = `${text}`.trim().toLowerCase();

      if (!isDomainName(name)) {
        setDialog((current) => ({ ...current, error: DOMAIN_ERRORS.invalid }));
        return;
      }

      setDialog((current) => ({ ...current, isBusy: true, error: '' }));

      const answer = await guard(() => services.domainService.create({ organization_id: organizationId, domain: name }));

      if (answer?.isCancelled) {
        setDialog((current) => ({ ...current, isBusy: false }));
        return;
      }

      const read = readDomainAnswer(answer);

      if (!read.domain) {
        setDialog((current) => ({ ...current, isBusy: false, error: domainClaimProblemOf(read) }));
        return;
      }

      setDialog({ ...CLOSED, view: DOMAIN_VIEWS.record, domain: read.domain, isJustProved: read.domain.isProved });
      await list.reload();
      onChanged?.('claimed');
    },
    [services, guard, list, organizationId, onChanged],
  );

  const check = useCallback(async () => {
    const target = dialog.domain;

    if (!target) {
      return;
    }

    setDialog((current) => ({ ...current, isBusy: true, error: '' }));

    const answer = await guard(() => services.domainService.verify({ id: target.id }));

    if (answer?.isCancelled) {
      setDialog((current) => ({ ...current, isBusy: false }));
      return;
    }

    const read = readDomainAnswer(answer);

    if (read.outcome !== DOMAIN_OUTCOMES.proved) {
      const error = read.domain ? DOMAIN_ERRORS.notFound : checkErrorOf(read, answer);

      setDialog((current) => ({ ...current, isBusy: false, error }));
      return;
    }

    setDialog((current) => ({ ...current, isBusy: false, domain: read.domain, isJustProved: true }));
    await list.reload();
    onChanged?.('proved');
  }, [services, guard, list, dialog.domain, onChanged]);

  const remove = useCallback(async () => {
    const target = dialog.domain;

    if (!target) {
      return;
    }

    setDialog((current) => ({ ...current, isBusy: true, error: '' }));

    const answer = await guard(() => services.domainService.remove({ id: target.id }));

    if (answer?.isCancelled) {
      setDialog((current) => ({ ...current, isBusy: false }));
      return;
    }

    if (readActionAnswer(answer).outcome !== ACTION_OUTCOMES.done) {
      setDialog((current) => ({ ...current, isBusy: false, error: DOMAIN_ERRORS.failed }));
      return;
    }

    setDialog(CLOSED);
    await list.reload();
    onChanged?.('removed');
  }, [services, guard, list, dialog.domain, onChanged]);

  return {
    state: list.state,
    domains,
    proved,
    dialog,
    openAdd,
    openRecord,
    openRemove,
    add,
    check,
    remove,
    close,
    reload: list.reload,
  };
}

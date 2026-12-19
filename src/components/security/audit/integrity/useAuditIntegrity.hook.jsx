import { useCallback, useEffect, useRef, useState } from 'react';

import { LIST_STATES } from '@components/security/account/shared/security-flow';

import {
  SEALS_PAGE,
  SEALS_SHOWN,
  SEALS_STEP,
  VERIFY_STATES,
  addVerification,
  readSeals,
  readVerification,
} from '../shared/organization-audit-flow';

const NO_SEALS = Object.freeze({ state: LIST_STATES.loading, seals: [], total: 0 });
const NOT_VERIFIED = Object.freeze({ state: VERIFY_STATES.idle, result: null });
const MOST_PARTS = 500;

/**
 * The integrity of the security log of an organization: the seals that fix its days and the check
 * of the whole chain, entry by entry and seal by seal. The service does the check; verifying is
 * itself written in the log.
 *
 * @param {Object} args
 * @param {Object} args.services The services of the log.
 * @param {string} args.organizationId The organization.
 * @param {boolean} [args.isEnabled=true] False while the person is not known to be allowed.
 * @param {Function} [args.onRead] Called after a verification, which adds an entry to the log.
 */
export function useAuditIntegrity({ services, organizationId, isEnabled = true, onRead = null }) {
  const [list, setList] = useState(NO_SEALS);
  const [shown, setShown] = useState(SEALS_SHOWN);
  const [verification, setVerification] = useState(NOT_VERIFIED);
  const [seal, setSeal] = useState(null);
  const isAlive = useRef(true);

  useEffect(() => {
    isAlive.current = true;

    return () => {
      isAlive.current = false;
    };
  }, []);

  const reload = useCallback(async () => {
    const read = readSeals(
      await services.auditService.get({ queryselector: 'seals', organization_id: organizationId, pageSize: SEALS_PAGE }),
    );

    if (!isAlive.current) {
      return;
    }

    setList((current) =>
      read.ok ? { state: LIST_STATES.ready, seals: read.seals, total: read.total } : { ...current, state: LIST_STATES.failed },
    );
  }, [services, organizationId]);

  useEffect(() => {
    if (isEnabled) {
      reload();
    }
  }, [isEnabled, reload]);

  const verify = useCallback(async () => {
    setVerification({ state: VERIFY_STATES.running, result: null });

    let whole = null;
    let from = 1;

    for (let part = 0; part < MOST_PARTS; part += 1) {
      const read = readVerification(
        await services.auditService.get({ queryselector: 'verify', organization_id: organizationId, from }),
      );

      if (!isAlive.current) {
        return;
      }

      if (!read.ok) {
        setVerification({ state: VERIFY_STATES.failed, result: null });
        return;
      }

      whole = addVerification(whole, read);

      if (!read.valid || read.nextFrom === null) {
        break;
      }

      from = read.nextFrom;
    }

    setVerification({ state: VERIFY_STATES.done, result: whole });
    onRead?.();
  }, [services, organizationId, onRead]);

  const showMore = useCallback(() => setShown((current) => current + SEALS_STEP), []);
  const openSeal = useCallback((target) => setSeal(target), []);
  const closeSeal = useCallback(() => setSeal(null), []);

  return {
    state: list.state,
    seals: list.seals,
    total: list.total,
    shownSeals: list.seals.slice(0, shown),
    hasMoreSeals: shown < list.seals.length,
    showMore,
    reload,
    verification,
    isVerifying: verification.state === VERIFY_STATES.running,
    broken: verification.result?.broken || null,
    verify,
    seal,
    openSeal,
    closeSeal,
  };
}

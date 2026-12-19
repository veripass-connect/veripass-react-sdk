import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useIsAlive, useVerificationServices } from '../shared/useVerificationBase.hook';
import {
  LOAD_STATES,
  VERIFICATION_LEVELS,
  firstPendingPartOf,
  isHalfway,
  partsOf,
  readBiometrics,
  readStatus,
} from '../shared/verification-flow';

const EMPTY = Object.freeze({ state: LOAD_STATES.loading, status: null, biometrics: null });

/**
 * The verification of the signed-in person: their level, what is done and what is missing.
 *
 * @param {Object} [args]
 * @param {Object} [args.services] Stand-ins of the services (tests, stories).
 * @param {string} [args.apiKey] Key of the product, when its services ask for one.
 * @param {string} [args.environment] Environment of the services.
 * @returns `{ state, status, biometrics, parts, level, isVerified, assuranceLevel, hasSecondFactor, isHalfway, pendingPart, reload, apply }`.
 *   `assuranceLevel` is `basic`, `substantial` or `high` once verified, and '' before.
 *   `reload()` answers what it read, or null when it could not. `apply(status)` takes the status a
 *   change already answered, without asking again.
 */
export function usePersonVerificationStatus(args = {}) {
  const services = useVerificationServices(args);
  const [record, setRecord] = useState(EMPTY);
  const latestServices = useRef(services);
  const isAlive = useIsAlive();

  useEffect(() => {
    latestServices.current = services;
  }, [services]);

  const reload = useCallback(async () => {
    const { personVerificationService, biometricService } = latestServices.current;
    const [mine, enrolled] = await Promise.all([
      personVerificationService.get({ queryselector: 'mine' }),
      biometricService.get({ queryselector: 'mine' }),
    ]);
    const status = readStatus(mine);
    const biometrics = readBiometrics(enrolled);

    if (!isAlive.current) {
      return null;
    }

    if (!status.ok) {
      setRecord((current) => ({ ...current, state: LOAD_STATES.failed }));
      return null;
    }

    const next = { state: LOAD_STATES.ready, status, biometrics: biometrics.ok ? biometrics : null };

    setRecord(next);

    return next;
  }, [isAlive]);

  const apply = useCallback((status) => {
    setRecord((current) => ({ ...current, state: LOAD_STATES.ready, status }));
  }, []);

  // Read again when the key or the environment change, not each time a host hands a new `services` object.
  useEffect(() => {
    reload();
  }, [reload, args.apiKey, args.environment]);

  const parts = useMemo(() => partsOf({ status: record.status, biometrics: record.biometrics }), [record]);

  return {
    ...record,
    parts,
    level: record.status?.level || VERIFICATION_LEVELS.unverified,
    isVerified: record.status?.level === VERIFICATION_LEVELS.verified,
    assuranceLevel: record.status?.assuranceLevel || '',
    hasSecondFactor: record.status?.hasSecondFactor === true,
    isHalfway: isHalfway({ status: record.status, parts }),
    pendingPart: firstPendingPartOf(parts),
    reload,
    apply,
  };
}

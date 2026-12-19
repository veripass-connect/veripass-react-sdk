import React from 'react';

import { VERIFICATION_LEVELS, levelOfEntity } from '@components/identity/person-verification/shared/verification-flow';
import { VeripassPersonVerificationRecord } from '@components/identity/person-verification/status/VeripassPersonVerificationStatus.component';

/**
 * Kept for the hosts that already mount it. It is `VeripassPersonVerificationRecord` for a record
 * that is not verified: identified when the record says so, not verified otherwise.
 */
export const VeripassUserNotVerifiedBanner = ({ entity = null, ...props }) => {
  const isIdentified = levelOfEntity(entity) === VERIFICATION_LEVELS.basic;

  return (
    <VeripassPersonVerificationRecord
      {...props}
      entity={entity}
      level={isIdentified ? VERIFICATION_LEVELS.basic : VERIFICATION_LEVELS.unverified}
    />
  );
};

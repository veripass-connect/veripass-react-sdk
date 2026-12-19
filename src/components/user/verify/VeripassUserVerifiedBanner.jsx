import React from 'react';

import { VERIFICATION_LEVELS } from '@components/identity/person-verification/shared/verification-flow';
import { VeripassPersonVerificationRecord } from '@components/identity/person-verification/status/VeripassPersonVerificationStatus.component';

/** Kept for the hosts that already mount it. It is `VeripassPersonVerificationRecord` at the level "verified". */
export const VeripassUserVerifiedBanner = (props) => (
  <VeripassPersonVerificationRecord {...props} level={VERIFICATION_LEVELS.verified} />
);

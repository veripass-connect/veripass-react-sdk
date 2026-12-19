import React from 'react';

import { VeripassPersonVerificationRecord } from '@components/identity/person-verification/status/VeripassPersonVerificationStatus.component';

/**
 * Kept for the hosts that already mount it. It is `VeripassPersonVerificationRecord`: the level
 * the record says, as a notice.
 */
export const VeripassUserVerificationStatus = (props) => <VeripassPersonVerificationRecord {...props} />;

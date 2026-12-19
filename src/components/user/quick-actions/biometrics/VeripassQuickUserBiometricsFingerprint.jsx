import React from 'react';

import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { VerificationRoot } from '@components/identity/person-verification/shared/elements/VeripassVerificationElements.component';
import { useVerificationLook } from '@components/identity/person-verification/shared/useVerificationBase.hook';

/**
 * Kept so that the hosts that import it still build. A browser cannot read a fingerprint and
 * nothing in Veripass enrols one, so it says so instead of drawing a step that does nothing.
 */
export const VeripassQuickUserBiometricsFingerprint = ({ ui = null, locale = 'en' }) => {
  const { copy, colors } = useVerificationLook({ ui, locale });

  return (
    <VerificationRoot colors={colors}>
      <AccessNotice tone="info">{copy.legacy.fingerprint}</AccessNotice>
    </VerificationRoot>
  );
};

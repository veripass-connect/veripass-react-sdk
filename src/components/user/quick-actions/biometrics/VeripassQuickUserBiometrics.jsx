import React from 'react';

import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { VeripassPersonVerification } from '@components/identity/person-verification/VeripassPersonVerification.component';
import {
  VerificationInline,
  VerificationPanel,
} from '@components/identity/person-verification/shared/elements/VeripassVerificationElements.component';
import { useVerificationLook } from '@components/identity/person-verification/shared/useVerificationBase.hook';
import { VERIFICATION_NAMESPACE, isSamePerson } from '@components/identity/person-verification/shared/verification-flow';
import { SecurityButton } from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { useAuth } from '@hooks/useAuth.hook';

const FINISHED = 'quick-user-biometrics::finished';

/**
 * Kept for the hosts that already mount it, with the props they pass today. It is the assistant
 * `VeripassPersonVerification`, drawn in the page, for the signed-in person. When the person
 * leaves it calls `setIsOpen(false)` and tells `onEvent` `quick-user-biometrics::finished`, as before.
 *
 * Handed the record of anybody else (another person, an organization) it says that only the
 * person of the account verifies their identity, and asks nothing.
 */
export const VeripassQuickUserBiometrics = ({
  entity = null,
  onEvent = null,
  setIsOpen = null,
  ui = null,
  locale = 'en',
  ...assistant
}) => {
  const { copy, colors } = useVerificationLook({ ui, locale });
  const session = useAuth();
  const leave = () => {
    setIsOpen?.(false);
    onEvent?.({ action: FINISHED, namespace: VERIFICATION_NAMESPACE, payload: null });
  };

  if (!isSamePerson(entity, session?.user)) {
    return (
      <VerificationInline colors={colors}>
        <VerificationPanel
          title={copy.intro.title}
          copy={copy}
          colors={colors}
          actions={
            <SecurityButton colors={colors} onClick={leave}>
              {copy.common.close}
            </SecurityButton>
          }
        >
          <AccessNotice tone="info">{copy.status.otherPerson}</AccessNotice>
        </VerificationPanel>
      </VerificationInline>
    );
  }

  return <VeripassPersonVerification {...assistant} ui={ui} locale={locale} onEvent={onEvent} onClose={leave} />;
};

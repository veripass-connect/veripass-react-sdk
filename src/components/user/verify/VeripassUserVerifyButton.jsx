import React, { useState } from 'react';

import { VeripassPersonVerification } from '@components/identity/person-verification/VeripassPersonVerification.component';
import {
  VerificationAction,
  VerificationRoot,
  VerificationSeal,
} from '@components/identity/person-verification/shared/elements/VeripassVerificationElements.component';
import { useVerificationLook } from '@components/identity/person-verification/shared/useVerificationBase.hook';
import {
  VERIFICATION_LEVELS,
  isSamePerson,
  levelOfEntity,
} from '@components/identity/person-verification/shared/verification-flow';
import { useAuth } from '@hooks/useAuth.hook';

const INLINE = { width: 'auto', display: 'inline-flex', containerType: 'normal' };

/**
 * Kept for the hosts that already mount it, with the props they pass today.
 *
 * With `style="chip"`, or once verified, it is the seal of a list: it says the level and opens
 * nothing, because nobody verifies the identity of somebody else. Otherwise it is the button that
 * opens the assistant for the signed-in person; for the record of anybody else it keeps its
 * place, disabled, and says why. `className` goes to the seal; the button has the look of the family.
 *
 * New code mounts `VeripassPersonVerificationSeal` or `VeripassPersonVerificationButton`.
 */
export const VeripassUserVerifyButton = ({
  entity = null,
  style = '',
  isVerified = false,
  verifiedLabel = '',
  notVerifiedLabel = '',
  className = '',
  ui = null,
  locale = 'en',
  ...assistant
}) => {
  const { copy, colors } = useVerificationLook({ ui, locale });
  const [isOpen, setIsOpen] = useState(false);
  const session = useAuth();
  const level = isVerified ? VERIFICATION_LEVELS.verified : levelOfEntity(entity);
  const isSeal = style === 'chip' || level === VERIFICATION_LEVELS.verified;

  if (isSeal) {
    return (
      <VerificationSeal
        level={level}
        label={level === VERIFICATION_LEVELS.verified ? verifiedLabel : notVerifiedLabel}
        copy={copy}
        colors={colors}
        className={['veripass', className].filter(Boolean).join(' ')}
      />
    );
  }

  return (
    <VerificationRoot colors={colors} sx={INLINE}>
      <VerificationAction
        kind="main"
        colors={colors}
        onClick={() => setIsOpen(true)}
        disabled={!isSamePerson(entity, session?.user)}
        why={copy.status.otherPerson}
      >
        {notVerifiedLabel || copy.status.verify}
      </VerificationAction>
      <VeripassPersonVerification {...assistant} ui={ui} locale={locale} isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </VerificationRoot>
  );
};

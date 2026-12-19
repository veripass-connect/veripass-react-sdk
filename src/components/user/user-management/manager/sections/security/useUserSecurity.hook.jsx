import { useState } from 'react';

import { ACTION_OUTCOMES, readActionAnswer } from '@components/security/account/shared/security-flow';

export const RESET_LINK_STATES = Object.freeze({
  idle: 'idle',
  sending: 'sending',
  sent: 'sent',
  limited: 'limited',
  failed: 'failed',
});

const STATE_OF_OUTCOME = Object.freeze({
  [ACTION_OUTCOMES.done]: RESET_LINK_STATES.sent,
  [ACTION_OUTCOMES.limited]: RESET_LINK_STATES.limited,
});

/**
 * The one thing somebody else may do for the security of an account: send its owner the link to
 * create a new password, through the same request the sign-in screen makes.
 *
 * @param {Object} args
 * @param {Object} args.services What `usePeopleServices` answers.
 * @param {Object} args.account What `useUserAccount` answers.
 * @param {Function} [args.onSent] Called with the email once the link was sent.
 */
export function useUserSecurity({ services, account, onSent = null }) {
  const [state, setState] = useState(RESET_LINK_STATES.idle);
  const email = account.account.profile?.primary_email_address || '';

  const sendLink = async () => {
    setState(RESET_LINK_STATES.sending);

    const { outcome } = readActionAnswer(await services.authService.emailRecoverPassword({ email }));

    setState(STATE_OF_OUTCOME[outcome] || RESET_LINK_STATES.failed);

    if (outcome === ACTION_OUTCOMES.done) {
      onSent?.(email);
    }
  };

  return { state, email, sendLink };
}

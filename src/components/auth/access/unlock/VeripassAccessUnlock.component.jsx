import React from 'react';
import { useAuth } from '@hooks/useAuth.hook';

import { VeripassAccessSignIn } from '../sign-in/VeripassAccessSignIn.component';

const personOfSession = (user) => {
  const profile = user?.payload?.profile || user?.profile || {};

  return { name: profile.display_name || '', email: profile.primary_email_address || '' };
};

/**
 * The lock screen of a product: the person is known and proves it again with any of the ways their
 * organization allows. It is a sign-in for that one person, so the second step and every rule of
 * the organization apply the same.
 *
 * @component
 * @param {Object} props Every prop of `VeripassAccessSignIn`, plus:
 * @param {{ name?: string, email: string }} [props.person] Who is locked. The person of the session when it is not given.
 * @param {function(Object): void} [props.onUnlocked] Called with the new session. The default is `useAuth().login`.
 * @param {function(): void} [props.onUseAnotherAccount] The default signs out.
 */
export const VeripassAccessUnlock = ({ person = null, onUnlocked = null, onUseAnotherAccount = null, ...props }) => {
  const authProvider = useAuth();
  const who = person?.email ? person : personOfSession(authProvider?.user);

  if (!who.email) {
    return <VeripassAccessSignIn {...props} onSignedIn={onUnlocked || props.onSignedIn} />;
  }

  return (
    <VeripassAccessSignIn {...props} onSignedIn={onUnlocked || props.onSignedIn} unlock={{ person: who, onUseAnotherAccount }} />
  );
};

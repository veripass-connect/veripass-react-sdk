import React, { useEffect } from 'react';
import { personOfSession, useAuth } from '@hooks/useAuth.hook';

import { VeripassAccessSignIn } from '../sign-in/VeripassAccessSignIn.component';

/**
 * The lock screen of a product: the person is known and proves it again with any of the ways their
 * organization allows. It is a sign-in for that one person, so the second step and every rule of
 * the organization apply the same.
 *
 * Opening it over a session that is still open locks that session, so no other page of the product opens until the
 * person proves it is them. When a host gives `person` it owns the lock and nothing is closed here.
 *
 * @component
 * @param {Object} props Every prop of `VeripassAccessSignIn`, plus:
 * @param {{ name?: string, email: string }} [props.person] Who is locked. When it is not given, the person of the locked
 *   session (`useAuth().lockedPerson`), else the person of the open session.
 * @param {function(Object): void} [props.onUnlocked] Called with the new session. The default is `useAuth().login`, and
 *   then `redirectUrl` or, without one, the page the person was on or asked for while it was locked.
 * @param {function(): void} [props.onUseAnotherAccount] The default signs out.
 */
export const VeripassAccessUnlock = ({ person = null, onUnlocked = null, onUseAnotherAccount = null, ...props }) => {
  const authProvider = useAuth();
  const who = (person?.email && person) || authProvider?.lockedPerson || personOfSession(authProvider?.user);

  const shared = {
    ...props,
    onSignedIn: onUnlocked || props.onSignedIn,
    landingUrlOf: authProvider?.takeUnlockedUrl,
  };

  // Only on opening: the session that the unlock itself opens is not locked again.
  useEffect(() => {
    if (!person) {
      authProvider?.lockHere?.();
    }
  }, []);

  if (!who?.email) {
    return <VeripassAccessSignIn {...shared} />;
  }

  return <VeripassAccessSignIn {...shared} unlock={{ person: who, onUseAnotherAccount }} />;
};

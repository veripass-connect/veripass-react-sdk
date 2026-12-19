import React from 'react';
import { VeripassAccessSignedOut } from '../../access/signed-out/VeripassAccessSignedOut.component';

/**
 * Kept for the products that mount it. It is the signed-out screen of the access screens; `signinUrl`
 * and `texts` of before are still read.
 */
export const VeripassLogoutSuccess = ({ signinUrl = '', texts = null, ui = null, ...props }) => {
  const copy = texts
    ? {
        signedOut: {
          ...(texts.farewellMessage ? { title: texts.farewellMessage } : {}),
          ...(texts.successMessage ? { lead: texts.successMessage } : {}),
          ...(texts.signinText ? { submit: texts.signinText } : {}),
        },
      }
    : null;

  return (
    <VeripassAccessSignedOut {...props} signInUrl={signinUrl || props.signInUrl} ui={{ ...ui, copy: { ...copy, ...ui?.copy } }} />
  );
};

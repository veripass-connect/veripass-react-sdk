import React, { useMemo } from 'react';

import { VeripassOrganizationStart } from '../VeripassOrganizationStart.component';

const TOKEN_PARAMETER = 'invitation';

/**
 * The page an invitation email opens (`/auth/invitation?invitation=<token>`): the signed-in person
 * accepts or declines it. The token is read from the address unless the host passes it. A person
 * who is not signed in must sign in first: the host sends them to its sign-in screen and back.
 *
 * @component
 * @param {Object} props The props of `VeripassOrganizationStart`.
 * @param {string} [props.token] The token of the invitation; read from the address when it is not given.
 */
export const VeripassOrganizationInvitation = ({ token = '', ...props }) => {
  const found = useMemo(() => {
    if (token || typeof window === 'undefined') {
      return token;
    }

    return new URLSearchParams(window.location.search).get(TOKEN_PARAMETER) || '';
  }, [token]);

  return <VeripassOrganizationStart {...props} invitationToken={found} />;
};

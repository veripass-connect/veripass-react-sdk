import React from 'react';
import { VeripassAccessSignIn } from '@components/auth/access/sign-in/VeripassAccessSignIn.component';

/**
 * Kept for the hosts that mount it by name. It draws the same access screen as
 * `VeripassSignInManager`: one flow that starts with the email.
 *
 * @component
 */
export const VeripassStandardSignin = (props) => <VeripassAccessSignIn {...props} />;

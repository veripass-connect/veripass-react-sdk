import React from 'react';
import { VeripassAccessSignUp } from '../../access/sign-up/VeripassAccessSignUp.component';

/**
 * Kept for the products that mount it. It is the sign-up of the access screens: the same form,
 * then the code sent to the address.
 */
export const VeripassStandardSignup = (props) => <VeripassAccessSignUp {...props} />;

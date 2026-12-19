import React from 'react';
import { VeripassAccessSignIn } from '@components/auth/access/sign-in/VeripassAccessSignIn.component';

/**
 * Sign-in of a product. It draws the access screen (`VeripassAccessSignIn`): the person types
 * their email and sees the ways their organization allows.
 *
 * `signinType` is kept for the hosts that pass it and no longer changes the screen: there is one
 * flow, and it always starts with the email.
 *
 * @component
 * @param {Object} props
 * @param {Object} [props.ui] `logo`, `heroImage`, `theme`, `copy`, `title`, `showRegister`, `showForgotPass`, `providers`.
 * @param {string} [props.locale='en']
 * @param {{ name?: string, logoSrc?: string, slogan?: string }} [props.organization]
 * @param {string} [props.organizationSlug] When the product already knows the organization.
 * @param {string} [props.registerUrl]
 * @param {function(Event): void} [props.onRegisterClick]
 * @param {string} [props.redirectUrl]
 * @param {function(Object): void} [props.onFederatedRedirect]
 */
export const VeripassSignInManager = ({ signinType, ...props }) => <VeripassAccessSignIn {...props} />;

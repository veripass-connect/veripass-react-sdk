import React, { useMemo } from 'react';

import { accessThemeOf } from '@components/auth/access/shared/access-theme';
import {
  AccessHeading,
  AccessSpinner,
  AccessStack,
} from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { VeripassAccessShell, hostLogoOf } from '@components/auth/access/shared/shell/VeripassAccessShell.component';
import { VeripassAccessSignIn } from '@components/auth/access/sign-in/VeripassAccessSignIn.component';
import { VeripassAccessConsent } from '@components/auth/consent/VeripassAccessConsent.component';
import { consentCopyOf } from '@components/auth/consent/shared/consent.copy';

import { OAUTH_SIGN_IN_PHASES, oauthSignInCopyOf } from './oauth-sign-in-flow';
import { useOauthSignIn } from './useOauthSignIn.hook';

/**
 * The sign-in of an OAuth flow on the access page of a product (KI-59): the provider sends the
 * browser here instead of its own page, which takes the password only. The person signs in with
 * every method Veripass has (passkey, password, a code by email, the provider of the organization,
 * the second step), and the session goes back to the flow. Mount it on a public route and name its
 * address in `security.oauth.signInPage`.
 *
 * @component
 * @param {Object} props
 * @param {string} [props.apiKey] The publishable api-key of the product.
 * @param {string} [props.environment]
 * @param {Object} [props.settings] Settings of the services of the SDK.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {Object} [props.ui] As `VeripassAccessSignIn`: `theme`, `logo`, `heroImage`, `copy`, `providers`.
 * @param {boolean} [props.registersInApp=false] As `VeripassAccessSignIn`: for a page that is the person's own (veripass.me).
 * @param {function(Object): void} [props.onFederatedRedirect] As `VeripassAccessSignIn`.
 * @param {{ describe: Function, complete: Function }} [props.service] Instead of the service of the SDK, for stories.
 * @param {string} [props.ticket] The ticket, instead of reading it from the address.
 * @param {function(string): void} [props.onReturn] Instead of following the address of the provider.
 */
export const VeripassOauthSignIn = ({
  apiKey = '',
  environment = undefined,
  settings = null,
  locale = 'en',
  ui = null,
  registersInApp = false,
  onFederatedRedirect = null,
  service = null,
  ticket = null,
  onReturn = null,
}) => {
  const request = useOauthSignIn({ apiKey, settings, service, ticket, onReturn });
  const consentCopy = useMemo(() => consentCopyOf({ locale, copy: ui?.copy }), [locale, ui?.copy]);
  const copy = useMemo(() => oauthSignInCopyOf({ locale, application: request.application }), [locale, request.application]);
  const colors = useMemo(() => accessThemeOf(ui?.theme), [ui?.theme]);

  if (request.phase === OAUTH_SIGN_IN_PHASES.failed) {
    return <VeripassAccessConsent problem={request.problem} locale={locale} ui={ui} />;
  }

  if (request.phase !== OAUTH_SIGN_IN_PHASES.ready) {
    const isReturning = request.phase === OAUTH_SIGN_IN_PHASES.returning;

    return (
      <VeripassAccessShell heroImage={ui?.heroImage} logo={hostLogoOf({ ui })} theme={ui?.theme} locale={locale} copy={ui?.copy}>
        <AccessStack gap={20}>
          <AccessSpinner label={isReturning ? copy.returning : consentCopy.loading.label} colors={colors} />
          <AccessHeading
            title={isReturning ? copy.returning : consentCopy.loading.title}
            lead={isReturning ? '' : consentCopy.loading.lead}
            colors={colors}
          />
        </AccessStack>
      </VeripassAccessShell>
    );
  }

  return (
    <VeripassAccessSignIn
      apiKey={apiKey}
      environment={environment}
      locale={locale}
      ui={{ showRegister: false, ...ui, title: copy.title, applicationName: request.application }}
      registersInApp={registersInApp}
      onFederatedRedirect={onFederatedRedirect}
      onSignedIn={request.complete}
    />
  );
};

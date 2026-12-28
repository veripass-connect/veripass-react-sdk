import React, { useMemo } from 'react';

import { accessThemeOf } from '@components/auth/access/shared/access-theme';
import {
  AccessHeading,
  AccessSpinner,
  AccessStack,
} from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { VeripassAccessShell, hostLogoOf } from '@components/auth/access/shared/shell/VeripassAccessShell.component';

import { VeripassAccessConsent } from '../VeripassAccessConsent.component';
import { consentCopyOf } from '../shared/consent.copy';
import { CONSENT_REQUEST_PHASES } from './consent-request-flow';
import { useConsentRequest } from './useConsentRequest.hook';

/**
 * The consent screen on the page of a product: veripass.me mounts it for what a person gives of
 * themselves, the portal for what they give in an organization. It reads the ticket the provider
 * put after `#`, draws `VeripassAccessConsent` and sends the decision; nobody needs to be signed in
 * to the product. Mount it on a public route.
 *
 * @component
 * @param {Object} props
 * @param {string} [props.apiKey] The publishable api-key of the product.
 * @param {Object} [props.settings] Settings of the services of the SDK.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {Object} [props.ui] `theme`, `logo`, `heroImage`, `copy`, as `VeripassAccessConsent`.
 * @param {{ describe: Function, decide: Function }} [props.service] Instead of the service of the SDK, for stories.
 * @param {string} [props.ticket] The ticket, instead of reading it from the address.
 * @param {function(string): void} [props.onReturn] Instead of following the address of the provider.
 */
export const VeripassConsentRequest = ({
  apiKey = '',
  settings = null,
  locale = 'en',
  ui = null,
  service = null,
  ticket = null,
  onReturn = null,
}) => {
  const request = useConsentRequest({ apiKey, settings, service, ticket, onReturn });
  const copy = useMemo(() => consentCopyOf({ locale, copy: ui?.copy }), [locale, ui?.copy]);
  const colors = useMemo(() => accessThemeOf(ui?.theme), [ui?.theme]);

  if (request.phase === CONSENT_REQUEST_PHASES.loading) {
    return (
      <VeripassAccessShell heroImage={ui?.heroImage} logo={hostLogoOf({ ui })} theme={ui?.theme} locale={locale} copy={ui?.copy}>
        <AccessStack gap={20}>
          <AccessSpinner label={copy.loading.label} colors={colors} />
          <AccessHeading title={copy.loading.title} lead={copy.loading.lead} colors={colors} />
        </AccessStack>
      </VeripassAccessShell>
    );
  }

  if (request.phase === CONSENT_REQUEST_PHASES.failed) {
    return <VeripassAccessConsent problem={request.problem} locale={locale} ui={ui} />;
  }

  return (
    <VeripassAccessConsent
      key={request.attempt}
      consent={request.consent}
      problem={request.problem}
      organizationId={request.organizationId}
      locale={locale}
      ui={ui}
      onDecision={request.decide}
    />
  );
};

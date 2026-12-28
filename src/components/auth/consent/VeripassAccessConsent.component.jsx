import React, { useEffect, useId, useMemo, useRef } from 'react';

import { fill } from '@components/auth/access/shared/access.copy';
import { accessThemeOf } from '@components/auth/access/shared/access-theme';
import {
  AccessHeading,
  AccessHint,
  AccessIdentityChip,
  AccessMark,
  AccessNotice,
  AccessPrimaryButton,
  AccessSecondaryButton,
  AccessSpinner,
  AccessStack,
} from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { AccessPicker } from '@components/auth/access/shared/picker/VeripassAccessPicker.component';
import { VeripassAccessShell, hostLogoOf } from '@components/auth/access/shared/shell/VeripassAccessShell.component';

import { CONSENT_VIEWS, consentLinesOf } from './shared/consent-flow';
import { consentCopyOf } from './shared/consent.copy';
import { ConsentApplicationHead, ConsentCanList } from './shared/elements/VeripassConsentElements.component';
import { useConsent } from './useConsent.hook';

const DECIDING_VIEWS = [CONSENT_VIEWS.ask, CONSENT_VIEWS.nothing];

/**
 * The page where a person allows an application to use their account in one organization. It is
 * drawn from the model the service answers and decides nothing by itself: what the application
 * gets is decided again by the service when the form arrives.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.consent The model of `describeConsent`, as the service answers it:
 *   `{ application, host, is_self_registered, published_by, returns_to_device, account, organizations, scopes, resources }`.
 * @param {{ consent?: string, leave?: string }} [props.actions] Where the browser posts each decision: paths of the same site.
 * @param {string} [props.problem] The name of a problem the service answered.
 * @param {string} [props.organizationId] The organization chosen at first; the one the problem is about.
 * @param {string} [props.locale='en'] Language of the texts (`en`, `es`, `zh`).
 * @param {Object} [props.ui] `theme`, `logo`, `heroImage`, `copy`.
 * @param {function({ decision: string, organizationId: string }): void} [props.onDecision]
 *   Called instead of posting the form: `decision` is `allow` or `deny`.
 * @param {function(Event): void} [props.onChangeAccount] Draws "Change" beside the account and is called when it is pressed.
 */
export const VeripassAccessConsent = ({
  consent = null,
  actions = null,
  problem = '',
  organizationId = '',
  locale = 'en',
  ui = null,
  onDecision = null,
  onChangeAccount = null,
}) => {
  const copy = useMemo(() => consentCopyOf({ locale, copy: ui?.copy }), [locale, ui?.copy]);
  const colors = useMemo(() => accessThemeOf(ui?.theme), [ui?.theme]);
  const pickerId = useId();
  const headingRef = useRef(null);
  const flow = useConsent({ consent, actions, problem, organizationId, onDecision });
  const { view, grant } = flow;
  const isDeciding = DECIDING_VIEWS.includes(view);
  const say = (text) =>
    fill(text, {
      application: flow.consent.application,
      host: flow.consent.host,
      publisher: flow.consent.publisher,
      organization: flow.organization?.name,
      resource: flow.consent.connector,
    });

  // Choosing an organization can change the title without changing the step: the focus stays in the field.
  const step = isDeciding ? CONSENT_VIEWS.ask : view;

  useEffect(() => {
    headingRef.current?.focus();
  }, [step]);

  const submit = (event) => {
    event.preventDefault();
    flow.allow();
  };

  const renderDeciding = () => {
    const canAllow = view === CONSENT_VIEWS.ask;
    const { host, account, organizations } = flow.consent;

    return (
      <AccessStack component="form" gap={20} onSubmit={submit} noValidate>
        <ConsentApplicationHead
          application={flow.consent.application}
          title={say(canAllow ? (flow.consent.connector ? copy.ask.titleConnector : copy.ask.title) : copy.nothing.title)}
          lead={canAllow ? host && say(copy.ask.lead) : copy.nothing.lead}
          colors={colors}
          headingRef={headingRef}
        />
        {canAllow && flow.originNotice && <AccessNotice tone="warn">{say(copy.ask[flow.originNotice])}</AccessNotice>}
        {flow.problem && <AccessNotice tone="error">{copy.problems[flow.problem]}</AccessNotice>}
        {canAllow && account && (
          <AccessIdentityChip email={account} changeLabel={copy.common.change} onChange={onChangeAccount} colors={colors} />
        )}
        {!flow.isPersonal && (
          <AccessPicker
            id={`${pickerId}organization`}
            label={copy.ask.organization}
            value={flow.organizationId}
            options={organizations.map((organization) => ({ value: organization.id, label: organization.name }))}
            onChange={flow.choose}
            hint={canAllow ? '' : copy.nothing.hint}
            noOptionsText={copy.ask.noOrganization}
            colors={colors}
          />
        )}
        {canAllow && <ConsentCanList label={copy.ask.list} lines={consentLinesOf({ grant, copy })} colors={colors} />}
        <AccessStack gap={10}>
          <AccessPrimaryButton type="submit" disabled={!canAllow} colors={colors}>
            {copy.ask.allow}
          </AccessPrimaryButton>
          <AccessSecondaryButton onClick={flow.cancel} colors={colors}>
            {copy.ask.cancel}
          </AccessSecondaryButton>
        </AccessStack>
        {canAllow && (
          <AccessHint align="center" colors={colors}>
            {flow.consent.connector
              ? copy.ask.connectorSmallPrint
              : flow.isPersonal
                ? copy.ask.personalSmallPrint
                : copy.ask.smallPrint}
          </AccessHint>
        )}
      </AccessStack>
    );
  };

  const renderReturning = () => (
    <AccessStack gap={20}>
      <AccessSpinner label={copy.returning.label} colors={colors} />
      <AccessHeading
        title={say(copy.returning.title)}
        lead={say(flow.isPersonal ? copy.returning.personalLead : copy.returning.lead)}
        colors={colors}
        headingRef={headingRef}
      />
    </AccessStack>
  );

  const renderCancelled = () => (
    <AccessStack gap={20}>
      <AccessMark tone="block" />
      <AccessHeading title={copy.cancelled.title} lead={say(copy.cancelled.lead)} colors={colors} headingRef={headingRef} />
    </AccessStack>
  );

  const renderFailed = () => (
    <AccessStack gap={20}>
      <AccessMark tone="error" />
      <AccessHeading
        title={copy.failed.title}
        lead={flow.problem ? copy.problems[flow.problem] : copy.failed.lead}
        colors={colors}
        headingRef={headingRef}
      />
    </AccessStack>
  );

  const renderView = () => {
    if (isDeciding) {
      return renderDeciding();
    }

    if (view === CONSENT_VIEWS.returning) {
      return renderReturning();
    }

    if (view === CONSENT_VIEWS.cancelled) {
      return renderCancelled();
    }

    return renderFailed();
  };

  return (
    <VeripassAccessShell heroImage={ui?.heroImage} logo={hostLogoOf({ ui })} theme={ui?.theme} locale={locale} copy={ui?.copy}>
      {renderView()}
    </VeripassAccessShell>
  );
};

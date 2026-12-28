import React from 'react';
import { Box } from '@mui/material';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { IN_PANEL } from '@constants/theme';
import { useAuth } from '@hooks/useAuth.hook';

import { SecurityBiometricsGroup } from './biometrics/VeripassSecurityBiometrics.component';
import { SecurityConnectedAppsRow } from './connected-apps/VeripassSecurityConnectedApps.component';
import { SecurityDevicesRow } from './devices/VeripassSecurityDevices.component';
import { SecurityPasskeysRow } from './passkeys/VeripassSecurityPasskeys.component';
import { SecurityPasswordRow, SecurityProviderRow } from './password/VeripassSecurityPassword.component';
import { SecurityPersonalKeysRow } from './personal-keys/VeripassSecurityPersonalKeys.component';
import { VeripassSecurityProof } from './proof/VeripassSecurityProof.component';
import { SecurityRecoveryCodesRow } from './recovery-codes/VeripassSecurityRecoveryCodes.component';
import { SecuritySessionsRow } from './sessions/VeripassSecuritySessions.component';
import {
  SecurityFailure,
  SecurityGroup,
  SecurityHeading,
  SecurityRoot,
} from './shared/elements/VeripassSecurityElements.component';
import { LIST_STATES, SECURITY_SECTIONS } from './shared/security-flow';
import { useSecurityLook, useSecurityOpen } from './shared/useSecurityBase.hook';
import { SecurityTwoStepRow, twoStepNoticeOf } from './two-step/VeripassSecurityTwoStep.component';
import { useAccountSecurity } from './useAccountSecurity.hook';

const PANEL_WIDTH = 880;

function doneTextOf(change, copy) {
  if (!change) {
    return '';
  }

  const texts = {
    [SECURITY_SECTIONS.password]: () => copy.password.saved,
    [SECURITY_SECTIONS.passkeys]: () => (change.change === 'added' ? copy.passkeys.added : ''),
    [SECURITY_SECTIONS.twoStep]: () => twoStepNoticeOf(change, copy),
    [SECURITY_SECTIONS.sessions]: () => copy.sessions.closed,
  };

  return texts[change.section]?.() || '';
}

function providerTextOf({ overview, copy }) {
  const provider = overview?.signIn?.provider?.name || copy.panel.providerFallback;
  const organization = overview?.organization?.name;

  return organization
    ? fill(copy.panel.provider, { provider, organization })
    : fill(copy.panel.providerNoOrganization, { provider });
}

/**
 * The security of the signed-in person in one panel: how they sign in (password, passkeys, two
 * steps, recovery codes), where their account is open (sessions, remembered devices) and what
 * uses it (personal keys, connected applications). Each row opens in its place, and each change
 * that touches the security of the account asks the person to confirm it is them.
 *
 * Every section is also exported on its own (`VeripassSecurityPasskeys`, `VeripassSecurityTwoStep`
 * and the rest), with its hook for a host that draws its own interface.
 *
 * @component
 * @param {Object} props
 * @param {Object} [props.ui] `{ theme: { brandPrimary, brandPrimaryForeground, linkColor }, copy }`.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {boolean} [props.isFramed=true] Draws the page behind the panel. False when the host already has one.
 * @param {string} [props.defaultOpen] A section opened from the start: one of `SECURITY_SECTIONS`.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {string} [props.apiKey] Key of the product, when its services ask for one.
 * @param {string} [props.environment] Environment of the services.
 * @param {Function} [props.onChanged] Called with `{ section, ...detail }` after every change.
 * @param {Function} [props.onSignedOut] Called once every session was closed. By default the SDK signs the person out.
 */
export const VeripassAccountSecurity = ({
  ui = null,
  locale = 'en',
  isFramed = true,
  defaultOpen = '',
  services = null,
  apiKey = '',
  environment = undefined,
  onChanged = null,
  onSignedOut = null,
}) => {
  const look = useSecurityLook({ ui, locale });
  const { copy, colors } = look;
  const auth = useAuth();
  const security = useAccountSecurity({
    services,
    apiKey,
    environment,
    onChanged,
    onSignedOut: onSignedOut || (() => auth?.logout?.()),
  });
  const opens = {
    passkeys: useSecurityOpen(defaultOpen === SECURITY_SECTIONS.passkeys),
    twoStep: useSecurityOpen(defaultOpen === SECURITY_SECTIONS.twoStep),
    sessions: useSecurityOpen(defaultOpen === SECURITY_SECTIONS.sessions),
    devices: useSecurityOpen(defaultOpen === SECURITY_SECTIONS.devices),
    personalKeys: useSecurityOpen(defaultOpen === SECURITY_SECTIONS.personalKeys),
    connectedApps: useSecurityOpen(defaultOpen === SECURITY_SECTIONS.connectedApps),
  };
  const { overview } = security;
  const done = doneTextOf(security.lastChange, copy);
  const isRequired = security.isSecondStepRequiredWithoutOwn;

  return (
    <SecurityRoot colors={colors} padded={isFramed} sx={{ maxWidth: PANEL_WIDTH }}>
      <Box
        className="veripass-flex-column"
        // In `sx`, not as the flex class: the class is `!important`.
        sx={{ display: 'flex', gap: '16px', [IN_PANEL]: { gap: '28px' } }}
      >
        <SecurityHeading title={copy.panel.title} lead={copy.panel.lead} leadShort={copy.panel.leadShort} colors={colors} />
        {done && <AccessNotice tone="done">{done}</AccessNotice>}
        {security.overviewState === LIST_STATES.failed && (
          <SecurityFailure
            message={copy.common.loadFailed}
            retryLabel={copy.common.retry}
            onRetry={security.reloadOverview}
            colors={colors}
          />
        )}
        {security.isManagedByProvider && <AccessNotice tone="info">{providerTextOf({ overview, copy })}</AccessNotice>}
        {isRequired && (
          <AccessNotice tone="warn">{fill(copy.panel.required, { organization: overview.organization.name })}</AccessNotice>
        )}
        {security.isPasswordOnly && !done && <AccessNotice tone="info">{copy.panel.onlyPassword}</AccessNotice>}
        <SecurityGroup title={copy.panel.groupSignIn} colors={colors}>
          {security.isManagedByProvider ? (
            <SecurityProviderRow as="li" overview={overview} {...look} />
          ) : (
            <>
              <SecurityPasswordRow as="li" state={security.password} overview={overview} {...look} />
              <SecurityPasskeysRow
                as="li"
                state={security.passkeys}
                open={opens.passkeys}
                isSecondStepRequired={isRequired}
                isAddPrimary={!isRequired}
                {...look}
              />
              <SecurityTwoStepRow as="li" state={security.twoStep} open={opens.twoStep} overview={overview} {...look} />
              <SecurityRecoveryCodesRow
                as="li"
                state={security.recoveryCodes}
                canGenerate={security.twoStep.factors.length > 0}
                isSecondStepRequired={isRequired}
                {...look}
              />
            </>
          )}
        </SecurityGroup>
        <SecurityBiometricsGroup ui={ui} locale={locale} services={services} apiKey={apiKey} environment={environment} />
        <SecurityGroup title={copy.panel.groupSessions} colors={colors}>
          <SecuritySessionsRow as="li" state={security.sessions} open={opens.sessions} {...look} />
          <SecurityDevicesRow as="li" state={security.devices} open={opens.devices} {...look} />
        </SecurityGroup>
        <SecurityGroup title={copy.panel.groupTools} colors={colors}>
          <SecurityPersonalKeysRow as="li" state={security.personalKeys} open={opens.personalKeys} {...look} />
          <SecurityConnectedAppsRow as="li" state={security.connectedApps} open={opens.connectedApps} {...look} />
        </SecurityGroup>
      </Box>
      <VeripassSecurityProof proof={security.proofDialog} copy={copy} colors={colors} />
    </SecurityRoot>
  );
};

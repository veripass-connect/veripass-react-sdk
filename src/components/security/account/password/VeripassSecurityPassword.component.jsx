import React, { useEffect, useState } from 'react';
import ApartmentOutlinedIcon from '@mui/icons-material/ApartmentOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { passwordRulesOf } from '@components/auth/access/shared/access-flow';
import {
  AccessField,
  AccessNotice,
  AccessRules,
  AccessStack,
} from '@components/auth/access/shared/elements/VeripassAccessElements.component';

import { SecurityButton, SecurityDialog, SecurityRow } from '../shared/elements/VeripassSecurityElements.component';
import { dayOf } from '../shared/security-flow';
import { useSecurityBase, useSecurityLook, useSecurityNotice } from '../shared/useSecurityBase.hook';
import { useSecurityOverview } from '../shared/useSecurityOverview.hook';
import { SecurityStandalone } from '../shared/VeripassSecurityStandalone.component';
import { PASSWORD_ERRORS, useSecurityPassword } from './useSecurityPassword.hook';

function summaryOf({ overview, copy, locale }) {
  if (!overview) {
    return '';
  }

  if (!overview.password.isSet) {
    return copy.password.none;
  }

  return overview.password.changedAt
    ? fill(copy.password.changedOn, { day: dayOf(overview.password.changedAt, locale) })
    : copy.password.unknown;
}

const PasswordDialog = ({ state, copy, colors }) => {
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const rules = passwordRulesOf({ password, repeat });
  const canSave = rules.isLongEnough && rules.isMatch;
  const errors = {
    [PASSWORD_ERRORS.weak]: copy.password.weak,
    [PASSWORD_ERRORS.limited]: copy.common.tooMany,
    [PASSWORD_ERRORS.failed]: copy.common.actionFailed,
  };

  useEffect(() => {
    setPassword('');
    setRepeat('');
  }, [state.dialog.isOpen]);

  return (
    <SecurityDialog
      isOpen={state.dialog.isOpen}
      title={copy.password.dialogTitle}
      lead={copy.password.dialogLead}
      onClose={state.close}
      onSubmit={() => canSave && !state.dialog.isBusy && state.save(password)}
      colors={colors}
      copy={copy}
      actions={
        <>
          <SecurityButton colors={colors} onClick={state.close}>
            {copy.common.cancel}
          </SecurityButton>
          <SecurityButton colors={colors} kind="main" type="submit" isBusy={state.dialog.isBusy} disabled={!canSave}>
            {copy.password.save}
          </SecurityButton>
        </>
      }
    >
      <AccessStack gap={14}>
        {state.dialog.error && <AccessNotice tone="error">{errors[state.dialog.error]}</AccessNotice>}
        <AccessField
          id="veripass-security-password-new"
          label={copy.password.new}
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoFocus
          colors={colors}
          copy={copy}
        />
        <AccessField
          id="veripass-security-password-repeat"
          label={copy.password.repeat}
          type="password"
          autoComplete="new-password"
          value={repeat}
          onChange={(event) => setRepeat(event.target.value)}
          colors={colors}
          copy={copy}
        />
        <AccessRules
          colors={colors}
          metLabel={copy.common.ruleMet}
          pendingLabel={copy.common.rulePending}
          items={[
            { text: fill(copy.password.ruleLength, { count: rules.minLength }), isMet: rules.isLongEnough },
            { text: copy.password.ruleMatch, isMet: rules.isMatch },
          ]}
        />
      </AccessStack>
    </SecurityDialog>
  );
};

/** The row of the password, with its dialog. `state` is what `useSecurityPassword` answers. */
export const SecurityPasswordRow = ({ state, overview, copy, colors, locale, as = 'div' }) => (
  <>
    <SecurityRow
      as={as}
      icon={LockOutlinedIcon}
      title={copy.password.title}
      summary={summaryOf({ overview, copy, locale })}
      colors={colors}
      action={
        <SecurityButton colors={colors} onClick={state.open} aria-label={`${copy.password.change}: ${copy.password.title}`}>
          {copy.password.change}
        </SecurityButton>
      }
    />
    <PasswordDialog state={state} copy={copy} colors={colors} />
  </>
);

/** The row of an account whose password lives at the provider of its organization: nothing to change here. */
export const SecurityProviderRow = ({ overview, copy, colors, as = 'div' }) => {
  const provider = overview?.signIn?.provider?.name || copy.panel.providerFallback;
  const organization = overview?.organization?.name || '';

  return (
    <SecurityRow
      as={as}
      icon={ApartmentOutlinedIcon}
      title={organization ? fill(copy.panel.providerTitle, { provider, organization }) : provider}
      summary={overview?.email || ''}
      colors={colors}
      action={
        <SecurityButton colors={colors} disabled>
          {copy.password.changeAtProvider}
        </SecurityButton>
      }
    />
  );
};

/**
 * The password of the signed-in person, as one row that any product mounts. The change asks for a
 * recent proof ("Confirm it is you") and closes the other sessions.
 *
 * @component
 * @param {Object} props
 * @param {Object} [props.ui] `{ theme, copy }`.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {string} [props.apiKey] Key of the product, when its services ask for one.
 * @param {string} [props.environment] Environment of the services.
 * @param {Function} [props.onChanged] Called once the password changed.
 */
export const VeripassSecurityPassword = ({ ui = null, locale = 'en', onChanged = null, ...args }) => {
  const look = useSecurityLook({ ui, locale });
  const base = useSecurityBase(args);
  const { overview, reload } = useSecurityOverview({ services: base.services });
  const { notice, announce } = useSecurityNotice();
  const state = useSecurityPassword({
    services: base.services,
    proof: { guard: base.guard },
    onChanged: () => {
      announce(look.copy.password.saved);
      reload();
      onChanged?.();
    },
  });

  return (
    <SecurityStandalone look={look} notice={notice} proofDialog={base.proofDialog}>
      {overview?.isManagedByProvider ? (
        <SecurityProviderRow overview={overview} {...look} />
      ) : (
        <SecurityPasswordRow state={state} overview={overview} {...look} />
      )}
    </SecurityStandalone>
  );
};

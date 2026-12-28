import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Box } from '@mui/material';
import { useAuth } from '@hooks/useAuth.hook';

import { VeripassOrganizationStart } from '@components/organization/start/VeripassOrganizationStart.component';

import { SIGN_UP_MODES, SIGN_UP_NEXT, formatCountdown, passwordRulesOf } from '../shared/access-flow';
import { accessCopyOf, fill } from '../shared/access.copy';
import { accessThemeOf } from '../shared/access-theme';
import { VeripassAccessCodeInput } from '../shared/code-input/VeripassAccessCodeInput.component';
import {
  AccessCheckbox,
  AccessField,
  AccessHeading,
  AccessHint,
  AccessLink,
  AccessNotice,
  AccessPrimaryButton,
  AccessRow,
  AccessRules,
  AccessStack,
  leaveTo,
} from '../shared/elements/VeripassAccessElements.component';
import { VeripassAccessShell, hostLogoOf } from '../shared/shell/VeripassAccessShell.component';
import { SIGN_UP_VIEWS, useAccessSignUp } from './useAccessSignUp.hook';

const FOCUS_MARK = { 'data-veripass-focus': 'true' };
const EMPTY_FORM = { firstName: '', lastName: '', email: '', password: '', hasAccepted: false };

/**
 * The sign-up screen. By default the quick one: the email and the code sent to it, with no
 * password; `mode="password"` asks for a name and a password too. The account exists only after
 * the code: nobody opens one with an address that is not theirs.
 *
 * `afterSignUp` says what follows: `host` (default) hands the account to the product, as before;
 * `organization` draws the organization step here (join, create, or go on alone); `enter` takes
 * the person into the product without an organization.
 *
 * @component
 * @param {Object} props
 * @param {Object} [props.ui] `logo`, `heroImage`, `theme`, `copy`, `title`, `showTitle`, `termsUrl`, `privacyUrl`, `loginUrl`, `onLoginClick`.
 * @param {string} [props.locale='en'] Language of the texts (`en`, `es`, `zh`).
 * @param {{ name?: string, logoSrc?: string, logoOnDarkSrc?: string, slogan?: string }} [props.organization]
 * @param {string} [props.apiKey]
 * @param {string} [props.environment]
 * @param {string} [props.redirectUrl] Where the product goes once the account is opened.
 * @param {string} [props.loginUrl]
 * @param {string} [props.termsUrl] With `privacyUrl`, shows the box to accept them. Without both, nothing is asked.
 * @param {string} [props.privacyUrl]
 * @param {number} [props.passwordMinLength=8] Never below 8.
 * @param {string} [props.mode='quick'] `quick` or `password`.
 * @param {string} [props.afterSignUp='host'] `host`, `organization` or `enter`.
 * @param {Object} [props.organizationProps] Props for `VeripassOrganizationStart` when `afterSignUp` is `organization` (`ui`, `mode`, `services`...).
 * @param {function(string, Event): void} [props.onNavigate] Called with `sign-in` instead of following the link.
 * @param {function(Event): void} [props.onLoginClick]
 * @param {function(Object): void} [props.onSignedUp] Replaces the default, which is `useAuth().login`.
 * @param {function(Object): void} [props.onDone] Called at the end of the organization step, or with the session after `enter`, instead of going to `redirectUrl`.
 */
export const VeripassAccessSignUp = ({
  ui = null,
  locale = 'en',
  organization = null,
  apiKey = '',
  environment = undefined,
  redirectUrl = '',
  loginUrl = '',
  termsUrl = '',
  privacyUrl = '',
  passwordMinLength = undefined,
  mode = SIGN_UP_MODES.quick,
  afterSignUp = SIGN_UP_NEXT.host,
  organizationProps = null,
  heroImage = null,
  onNavigate = null,
  onLoginClick = null,
  onSignedUp = null,
  onDone = null,
}) => {
  const authProvider = useAuth();
  const copy = useMemo(() => accessCopyOf({ locale, copy: ui?.copy }), [locale, ui?.copy]);
  const colors = useMemo(() => accessThemeOf(ui?.theme), [ui?.theme]);
  const formRef = useRef(null);
  const headingRef = useRef(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [code, setCode] = useState('');
  const finalTermsUrl = ui?.termsUrl || termsUrl;
  const finalPrivacyUrl = ui?.privacyUrl || privacyUrl;
  const asksTerms = Boolean(finalTermsUrl && finalPrivacyUrl);
  const finalLoginUrl = ui?.loginUrl || loginUrl || '#';
  const rules = passwordRulesOf({ password: form.password, minLength: passwordMinLength });

  const flow = useAccessSignUp({
    apiKey,
    environment,
    passwordMinLength,
    asksTerms,
    mode,
    next: afterSignUp,
    onSignedUp: (account) => (onSignedUp ? onSignedUp(account) : authProvider?.login({ user: account || {}, redirectUrl })),
    onEntered: (session) => (onDone ? onDone({ kind: 'solo', session }) : authProvider?.login({ user: session, redirectUrl })),
  });
  const { view, actions, error, lock, resend } = flow;
  const isLocked = lock.isRunning;
  const title = ui?.showTitle === false ? '' : ui?.title || copy.signUp.title;

  useEffect(() => {
    const target = formRef.current?.querySelector('[data-veripass-focus]') || headingRef.current;

    target?.focus();
    setCode('');
  }, [view]);

  const errorText = (where) => {
    if (!error || error.where !== where) {
      return '';
    }

    return fill(copy.errors[error.key] || copy.errors.failed, {
      time: formatCountdown(lock.secondsLeft),
      count: rules.minLength,
    });
  };

  const set = (name) => (event) => {
    setForm((current) => ({ ...current, [name]: event.target.value }));
    flow.clearError();
  };

  const submit = (work) => (event) => {
    event.preventDefault();

    if (flow.isBusy) {
      return;
    }

    work();
  };

  const formNotice = error?.where === 'form' && !(error.key === 'tooManyAttempts' && !isLocked) && (
    <AccessNotice tone={error.tone || 'error'}>{errorText('form')}</AccessNotice>
  );
  const terms = fill(copy.signUp.terms, { terms: '\u0000', privacy: '\u0001' }).split(/(\u0000|\u0001)/);

  const views = {
    [SIGN_UP_VIEWS.form]: () => (
      <form ref={formRef} noValidate onSubmit={submit(() => actions.start(form))}>
        <AccessStack gap={20}>
          <AccessHeading
            title={title}
            lead={flow.isQuick ? copy.signUp.quickLead : organization?.slogan || copy.signUp.lead}
            colors={colors}
            headingRef={headingRef}
          />
          {formNotice}
          {!flow.isQuick && (
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' }, gap: '12px' }}>
              <AccessField
                id="veripass-access-first-name"
                label={copy.common.firstName}
                name="given-name"
                autoComplete="given-name"
                value={form.firstName}
                onChange={set('firstName')}
                inputProps={{ ...FOCUS_MARK, maxLength: 80 }}
                colors={colors}
                copy={copy}
              />
              <AccessField
                id="veripass-access-last-name"
                label={copy.common.lastName}
                name="family-name"
                autoComplete="family-name"
                value={form.lastName}
                onChange={set('lastName')}
                inputProps={{ maxLength: 80 }}
                colors={colors}
                copy={copy}
              />
            </Box>
          )}
          <AccessField
            id="veripass-access-email"
            label={copy.common.email}
            type="email"
            name="username"
            autoComplete="username"
            placeholder={copy.common.emailPlaceholder}
            value={form.email}
            onChange={set('email')}
            error={errorText('email')}
            inputProps={flow.isQuick ? FOCUS_MARK : undefined}
            colors={colors}
            copy={copy}
          />
          {!flow.isQuick && (
            <AccessStack gap={8}>
              <AccessField
                id="veripass-access-new-password"
                label={copy.common.password}
                type="password"
                name="new-password"
                autoComplete="new-password"
                value={form.password}
                onChange={set('password')}
                error={errorText('password')}
                colors={colors}
                copy={copy}
              />
              <AccessRules
                colors={colors}
                metLabel={copy.common.ruleMet}
                pendingLabel={copy.common.rulePending}
                items={[{ text: fill(copy.signUp.ruleLength, { count: rules.minLength }), isMet: rules.isLongEnough }]}
              />
              <AccessHint colors={colors}>{copy.signUp.ruleHint}</AccessHint>
            </AccessStack>
          )}
          {asksTerms && (
            <AccessCheckbox
              id="veripass-access-terms"
              checked={form.hasAccepted}
              onChange={(hasAccepted) => {
                setForm((current) => ({ ...current, hasAccepted }));
                flow.clearError();
              }}
              error={errorText('terms')}
              colors={colors}
            >
              {terms.map((part) => {
                if (part === '\u0000') {
                  return (
                    <AccessLink key="terms" colors={colors} href={finalTermsUrl} size={13}>
                      {copy.signUp.termsLink}
                    </AccessLink>
                  );
                }

                if (part === '\u0001') {
                  return (
                    <AccessLink key="privacy" colors={colors} href={finalPrivacyUrl} size={13}>
                      {copy.signUp.privacyLink}
                    </AccessLink>
                  );
                }

                return part;
              })}
            </AccessCheckbox>
          )}
          <AccessPrimaryButton type="submit" colors={colors} isBusy={flow.busy === 'start'} disabled={flow.isBusy || isLocked}>
            {flow.isQuick ? copy.signUp.quickSubmit : copy.signUp.submit}
          </AccessPrimaryButton>
          <AccessHint colors={colors} align="center">
            {copy.signUp.haveAccount}{' '}
            <AccessLink
              colors={colors}
              href={finalLoginUrl}
              onClick={leaveTo({ target: 'sign-in', onNavigate, handler: ui?.onLoginClick || onLoginClick })}
            >
              {copy.signUp.signIn}
            </AccessLink>
          </AccessHint>
        </AccessStack>
      </form>
    ),

    [SIGN_UP_VIEWS.verify]: () => (
      <form ref={formRef} noValidate onSubmit={submit(() => actions.verify(code))}>
        <AccessStack gap={20}>
          <AccessHeading
            title={flow.isQuick ? copy.signUp.quickCodeTitle : copy.verifyEmail.title}
            lead={fill(copy.verifyEmail.lead, { destination: flow.email })}
            colors={colors}
            headingRef={headingRef}
          />
          {formNotice}
          <AccessStack gap={6}>
            <VeripassAccessCodeInput
              value={code}
              onChange={(next) => {
                setCode(next);
                flow.clearError();
              }}
              onComplete={actions.verify}
              hasError={error?.where === 'code'}
              disabled={flow.isBusy}
              autoFocus
              colors={colors}
              copy={copy}
              describedBy={error?.where === 'code' ? 'veripass-access-code-error' : undefined}
            />
            {error?.where === 'code' && (
              <AccessHint colors={{ ...colors, soft: colors.danger }} role="alert" id="veripass-access-code-error">
                {errorText('code')}
              </AccessHint>
            )}
          </AccessStack>
          <AccessPrimaryButton type="submit" colors={colors} isBusy={flow.busy === 'verify'} disabled={flow.isBusy || isLocked}>
            {copy.verifyEmail.submit}
          </AccessPrimaryButton>
          <AccessRow>
            {resend.isRunning ? (
              <AccessHint colors={colors} aria-live="off">
                {fill(copy.common.resendIn, { time: formatCountdown(resend.secondsLeft) })}
              </AccessHint>
            ) : (
              <AccessLink colors={colors} onClick={actions.resendCode} disabled={flow.isBusy}>
                {copy.common.resend}
              </AccessLink>
            )}
            <AccessLink colors={colors} onClick={actions.back}>
              {copy.verifyEmail.useAnotherEmail}
            </AccessLink>
          </AccessRow>
        </AccessStack>
      </form>
    ),
  };

  if (view === SIGN_UP_VIEWS.organization) {
    // The session the organization step opened is already with `useAuth`: what is left is to go on.
    const finish = (done) => {
      if (onDone) {
        onDone(done);
        return;
      }

      if (done?.session) {
        authProvider?.login({ user: done.session, redirectUrl });
        return;
      }

      if (onNavigate) {
        onNavigate('sign-in');
        return;
      }

      if (finalLoginUrl !== '#') {
        window.location.assign(finalLoginUrl);
      }
    };

    return (
      <VeripassOrganizationStart
        locale={locale}
        organization={organization}
        user={flow.account}
        apiKey={apiKey}
        environment={environment}
        onNavigate={onNavigate}
        {...organizationProps}
        ui={{
          theme: ui?.theme,
          logo: hostLogoOf({ organization, ui }),
          heroImage: heroImage || ui?.heroImage,
          loginUrl: finalLoginUrl,
          ...organizationProps?.ui,
        }}
        onDone={finish}
      />
    );
  }

  return (
    <VeripassAccessShell
      heroImage={heroImage || ui?.heroImage}
      logo={hostLogoOf({ organization, ui })}
      theme={ui?.theme}
      locale={locale}
      copy={ui?.copy}
    >
      {views[view]()}
    </VeripassAccessShell>
  );
};

import React, { useEffect, useMemo, useRef, useState } from 'react';
import ApartmentOutlinedIcon from '@mui/icons-material/ApartmentOutlined';
import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';
import FingerprintOutlinedIcon from '@mui/icons-material/FingerprintOutlined';
import PhoneIphoneOutlinedIcon from '@mui/icons-material/PhoneIphoneOutlined';
import KeyOutlinedIcon from '@mui/icons-material/KeyOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import MailOutlineOutlinedIcon from '@mui/icons-material/MailOutlineOutlined';
import PasswordOutlinedIcon from '@mui/icons-material/PasswordOutlined';
import PhonelinkLockOutlinedIcon from '@mui/icons-material/PhonelinkLockOutlined';
import SmsOutlinedIcon from '@mui/icons-material/SmsOutlined';
import { useAuth } from '@hooks/useAuth.hook';

import { VeripassSignInApprovalWait } from './approval/VeripassSignInApprovalWait.component';
import { ACCESS_VIEWS, PASSWORD_SOURCES, SECOND_METHODS, formatCountdown, initialsOf, isSentCode } from '../shared/access-flow';
import { accessCopyOf, fill } from '../shared/access.copy';
import { accessThemeOf } from '../shared/access-theme';
import { VeripassAccessCodeInput } from '../shared/code-input/VeripassAccessCodeInput.component';
import {
  AccessChoice,
  AccessDivider,
  AccessField,
  AccessHeading,
  AccessHint,
  AccessIdentityChip,
  AccessLink,
  AccessMark,
  AccessNotice,
  AccessOption,
  AccessPerson,
  AccessPrimaryButton,
  AccessRow,
  AccessSecondaryButton,
  AccessSpinner,
  AccessStack,
} from '../shared/elements/VeripassAccessElements.component';
import { VeripassAccessShell, hostLogoOf } from '../shared/shell/VeripassAccessShell.component';
import { useAccessSignIn } from './useAccessSignIn.hook';

const SECOND_ICONS = {
  [SECOND_METHODS.approval]: PhoneIphoneOutlinedIcon,
  [SECOND_METHODS.authenticator]: PhonelinkLockOutlinedIcon,
  [SECOND_METHODS.passkey]: FingerprintOutlinedIcon,
  [SECOND_METHODS.emailCode]: MailOutlineOutlinedIcon,
  [SECOND_METHODS.phoneCode]: SmsOutlinedIcon,
  [SECOND_METHODS.recoveryCode]: KeyOutlinedIcon,
  [SECOND_METHODS.password]: PasswordOutlinedIcon,
};
const SECOND_LEADS = {
  [SECOND_METHODS.authenticator]: 'authenticatorLead',
  [SECOND_METHODS.passkey]: 'passkeyLead',
  [SECOND_METHODS.emailCode]: 'emailLead',
  [SECOND_METHODS.phoneCode]: 'phoneLead',
  [SECOND_METHODS.recoveryCode]: 'recoveryLead',
  [SECOND_METHODS.password]: 'passwordLead',
};
const FOCUS_MARK = { 'data-veripass-focus': 'true' };

const MicrosoftMark = () => (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 21 21" style={{ flex: 'none' }}>
    <rect x="1" y="1" width="9" height="9" fill="#f25022" />
    <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
    <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
    <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
  </svg>
);

const isMicrosoft = (provider) => /entra|microsoft|azure/i.test(`${provider?.type || ''}`);
const providerMarkOf = (provider) =>
  isMicrosoft(provider) ? <MicrosoftMark /> : <ApartmentOutlinedIcon sx={{ fontSize: 18 }} />;

/**
 * The sign-in screen: the person types their email and sees only the ways their organization
 * allows (passkey, password, a code by email, the providers of the organization), then the second
 * step or the proof of their address when one is owed.
 *
 * @component
 * @param {Object} props
 * @param {Object} [props.ui] `logo`, `heroImage`, `theme`, `copy`, `title`, `showRegister`, `showForgotPass`, `providers`, `applicationName` (the name of the product, for a person it does not know). Merged over the defaults.
 * @param {string} [props.locale='en'] Language of the texts (`en`, `es`, `zh`).
 * @param {{ name?: string, logoSrc?: string, logoOnDarkSrc?: string, slogan?: string }} [props.organization]
 * @param {string} [props.organizationSlug] When the product already knows the organization.
 * @param {string} [props.apiKey]
 * @param {string} [props.environment]
 * @param {string} [props.redirectUrl] Where the product goes once the person is in.
 * @param {string} [props.initialEmail]
 * @param {boolean} [props.opensWithCode=false] For a product of quick accounts: once the address is typed the code goes out by email and the screen asks for it. The other ways stay behind "Use another method".
 * @param {string} [props.registerUrl]
 * @param {string} [props.recoverUrl]
 * @param {function(string, Event): void} [props.onNavigate] Called with `sign-up` or `recover` instead of following the link.
 * @param {function(Event): void} [props.onRegisterClick]
 * @param {function(Object): void} [props.onFederatedRedirect]
 * @param {function(Object): void} [props.onSignedIn] Replaces the default, which is `useAuth().login`.
 * @param {function(): string} [props.landingUrlOf] Asked, once the person is in, where to go when there is no `redirectUrl`. Used by `VeripassAccessUnlock`.
 * @param {boolean} [props.registersInApp=false] Registers in this product, with the least privilege, a person the service says is not registered yet.
 * @param {{ person: { name?: string, email: string }, onUseAnotherAccount?: function(): void }} [props.unlock] Draws the screen for a person already known, who proves it again. Used by `VeripassAccessUnlock`.
 * @param {Object} [props.approvalService] A stand-in of `SignInApprovalService` for approving the second step in veripass.me (tests, stories).
 */
export const VeripassAccessSignIn = ({
  ui = null,
  locale = 'en',
  organization = null,
  organizationSlug = '',
  apiKey = '',
  environment = undefined,
  redirectUrl = '',
  initialEmail = '',
  opensWithCode = false,
  registerUrl = '',
  recoverUrl = '',
  heroImage = null,
  onNavigate = null,
  onRegisterClick = null,
  onFederatedRedirect = null,
  onSignedIn = null,
  landingUrlOf = null,
  registersInApp = false,
  unlock = null,
  approvalService = null,
}) => {
  const authProvider = useAuth();
  const copy = useMemo(() => accessCopyOf({ locale, copy: ui?.copy }), [locale, ui?.copy]);
  const colors = useMemo(() => accessThemeOf(ui?.theme), [ui?.theme]);
  const formRef = useRef(null);
  const headingRef = useRef(null);
  const unlockEmail = unlock?.person?.email || '';
  const [typedEmail, setTypedEmail] = useState(unlockEmail || initialEmail || '');
  const [typed, setTyped] = useState({ step: '', password: '', code: '' });
  const [directoryUser, setDirectoryUser] = useState('');

  const flow = useAccessSignIn({
    apiKey,
    environment,
    organizationSlug,
    initialEmail: unlockEmail || initialEmail,
    redirectUrl,
    opensWithCode,
    registersInApp,
    hostRoutesOnboarding: Boolean(onSignedIn),
    onFederatedRedirect,
    approvalService,
    onSignedIn: (session) =>
      onSignedIn
        ? onSignedIn(session)
        : authProvider?.login({ user: session || {}, redirectUrl: redirectUrl || landingUrlOf?.() || '' }),
  });
  const { view, actions, error, lock, resend, second, options } = flow;
  const isLocked = lock.isRunning;
  const directory = options.directory;
  const isDirectoryPassword = flow.passwordSource === PASSWORD_SOURCES.directory;
  const hasPasswordChoice = options.methods.password && options.methods.directoryPassword;
  const hasPassword = options.methods.password || options.methods.directoryPassword;
  const isDirectoryOnly = isDirectoryPassword && !hasPasswordChoice;
  const isDirectoryDown = error?.key === 'directoryUnreachable';
  const hasDirectoryError = isDirectoryPassword && error?.where === 'password' && error.key === 'badDirectoryCredential';
  const organizationName = options.organizationName || organization?.name || copy.signIn.yourOrganization;
  const applicationName = ui?.applicationName || copy.notRegistered.thisApplication;
  const showPasskey = options.methods.passkey && !isDirectoryDown;
  const asksDirectoryUser = isDirectoryPassword && Boolean(directory?.asksUsername);
  // The first field of the form takes the focus, unless what is wrong is in the second.
  const isUserFocused = asksDirectoryUser && error?.where !== 'password';
  const directoryHelpId = 'veripass-access-directory-help';
  const title = ui?.showTitle === false ? '' : ui?.title || (unlock ? copy.unlock.title : copy.signIn.title);
  const showRegister = ui?.showRegister !== false;
  const showForgotPass = ui?.showForgotPass !== false && !unlock;
  const useAnotherAccount = unlock ? () => (unlock.onUseAnotherAccount || authProvider?.logout)?.() : actions.restart;
  const hostProviders = Array.isArray(ui?.providers) ? ui.providers : [];
  const finalRegisterUrl = ui?.registerUrl || registerUrl || '#';
  const finalRecoverUrl = ui?.recoverUrl || recoverUrl || `${String(redirectUrl || '').replace(/\/+$/, '')}/recover-password`;
  const finalOnRegisterClick = ui?.onRegisterClick || onRegisterClick;
  const secondEntry = second.methods.find((entry) => entry.method === second.method) || null;
  const otherSecondMethods = second.methods.filter((entry) => entry.method !== second.method);
  const destination = secondEntry?.hint || flow.email;
  // What is typed belongs to one step: a new step starts empty without waiting for an effect.
  const step = `${view}:${second.method || ''}:${flow.passwordSource}`;
  const password = typed.step === step ? typed.password : '';
  const code = typed.step === step ? typed.code : '';
  const setPassword = (value) => setTyped({ step, password: value, code: '' });
  const setCode = (value) => setTyped({ step, password: '', code: value });
  const [pointerChoice, setPointerChoice] = useState(0);
  // A password typed for one is not kept for the other, nor for a later visit to this step.
  const choosePasswordSource = (source, { isPointer = false } = {}) => {
    setTyped({ step: '', password: '', code: '' });
    actions.choosePasswordSource(source);

    if (isPointer) {
      setPointerChoice((count) => count + 1);
    }
  };

  useEffect(() => {
    const target = formRef.current?.querySelector('[data-veripass-focus]') || headingRef.current;

    target?.focus();
  }, [view, second.method]);

  useEffect(() => {
    setTyped({ step: '', password: '', code: '' });
  }, [view]);

  // Choosing with the pointer goes on to the first field; with the arrows the focus stays in the choice.
  useEffect(() => {
    if (pointerChoice) {
      formRef.current?.querySelector('[data-veripass-focus]')?.focus();
    }
  }, [pointerChoice]);

  useEffect(() => {
    if (unlockEmail && view === ACCESS_VIEWS.identify && !flow.isBusy && !error) {
      actions.identify(unlockEmail);
    }
  }, [unlockEmail, view, flow.isBusy, error]);

  useEffect(() => {
    if (error && error.where !== 'form') {
      formRef.current?.querySelector('[data-veripass-focus]')?.focus();
    }
  }, [error]);

  const errorText = (where) => {
    if (!error || error.where !== where) {
      return '';
    }

    return fill(copy.errors[error.key] || copy.errors.failed, {
      time: formatCountdown(lock.secondsLeft),
      organization: organizationName,
    });
  };

  const leave = (target, handler) => (event) => {
    if (handler) {
      event.preventDefault();
      handler(event);
      return;
    }

    if (onNavigate) {
      event.preventDefault();
      onNavigate(target, event);
    }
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

  const resendRow = (lastLink) => (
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
      {lastLink}
    </AccessRow>
  );

  const codeBoxes = (onComplete) => (
    <AccessStack gap={6}>
      <VeripassAccessCodeInput
        value={code}
        onChange={(next) => {
          setCode(next);
          flow.clearError();
        }}
        onComplete={onComplete}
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
  );

  const providerButtons = (
    <AccessRow justify="stretch">
      {options.providers.map((provider) => (
        <AccessSecondaryButton
          key={provider.id}
          colors={colors}
          lead={providerMarkOf(provider)}
          isBusy={flow.busy === `provider:${provider.id}`}
          disabled={flow.isBusy}
          onClick={() => actions.continueWithProvider(provider)}
          sx={{ flex: '1 1 160px' }}
        >
          {isMicrosoft(provider) ? 'Microsoft' : provider.name || copy.signIn.organizationProvider}
        </AccessSecondaryButton>
      ))}
      {hostProviders.map((provider) => (
        <AccessSecondaryButton
          key={provider.id}
          colors={colors}
          lead={provider.icon}
          disabled={flow.isBusy}
          onClick={provider.onClick}
          aria-label={provider.label || provider.id}
          sx={{ flex: '1 1 160px' }}
        >
          {provider.label || null}
        </AccessSecondaryButton>
      ))}
    </AccessRow>
  );
  const hasProviders = options.providers.length + hostProviders.length > 0;

  const identifyForm = () => (
    <form ref={formRef} noValidate onSubmit={submit(() => actions.identify(typedEmail))}>
      <AccessStack gap={20}>
        <AccessHeading
          title={title}
          lead={organization?.slogan || copy.signIn.identifyLead}
          colors={colors}
          headingRef={headingRef}
        />
        {formNotice}
        <AccessField
          id="veripass-access-email"
          label={copy.common.email}
          type="email"
          name="username"
          autoComplete="username"
          placeholder={copy.common.emailPlaceholder}
          value={typedEmail}
          onChange={(event) => {
            setTypedEmail(event.target.value);
            flow.clearError();
          }}
          error={errorText('email')}
          inputProps={FOCUS_MARK}
          colors={colors}
          copy={copy}
        />
        <AccessPrimaryButton type="submit" colors={colors} isBusy={flow.busy === 'identify'}>
          {copy.common.continue}
        </AccessPrimaryButton>
        {hasProviders && !options.methods.password && providerButtons}
        {showRegister && (
          <AccessHint colors={colors} align="center">
            {copy.signIn.noAccount}{' '}
            <AccessLink
              colors={colors}
              href={finalRegisterUrl}
              onClick={finalOnRegisterClick || onNavigate ? leave('sign-up', finalOnRegisterClick) : null}
            >
              {copy.signIn.createAccount}
            </AccessLink>
          </AccessHint>
        )}
      </AccessStack>
    </form>
  );

  const views = {
    [ACCESS_VIEWS.identify]: () =>
      unlock ? (
        <AccessStack gap={20} ref={formRef}>
          {!error && <AccessSpinner label={copy.common.loading} colors={colors} />}
          <AccessHeading title={title} lead={copy.unlock.lead} colors={colors} headingRef={headingRef} />
          {formNotice}
          {error && (
            <AccessSecondaryButton colors={colors} onClick={() => actions.identify(unlockEmail)}>
              {copy.federatedReturn.retry}
            </AccessSecondaryButton>
          )}
        </AccessStack>
      ) : (
        identifyForm()
      ),

    [ACCESS_VIEWS.methods]: () => (
      <form ref={formRef} noValidate onSubmit={submit(() => actions.signInWithPassword(password, { username: directoryUser }))}>
        <AccessStack gap={20}>
          <AccessHeading title={title} lead={unlock ? copy.unlock.lead : ''} colors={colors} headingRef={headingRef} />
          {unlock ? (
            <AccessPerson initials={initialsOf(unlock.person)} name={unlock.person.name} email={flow.email} colors={colors} />
          ) : (
            <AccessIdentityChip email={flow.email} changeLabel={copy.common.change} onChange={actions.restart} colors={colors} />
          )}
          {formNotice}
          {isDirectoryOnly && !formNotice && (
            <AccessNotice tone="info">{fill(copy.signIn.directoryOnly, { organization: organizationName })}</AccessNotice>
          )}
          {showPasskey && (
            <AccessStack gap={8}>
              <AccessPrimaryButton
                colors={colors}
                lead={<FingerprintOutlinedIcon sx={{ fontSize: 20 }} />}
                isBusy={flow.busy === 'passkey'}
                disabled={flow.isBusy || isLocked}
                onClick={actions.signInWithPasskey}
              >
                {unlock ? copy.unlock.withPasskey : copy.signIn.withPasskey}
              </AccessPrimaryButton>
              <AccessHint colors={colors} align="center">
                {copy.signIn.passkeyHint}
              </AccessHint>
            </AccessStack>
          )}
          {showPasskey && hasPassword && <AccessDivider colors={colors}>{copy.signIn.orPassword}</AccessDivider>}
          {hasPasswordChoice && (
            <AccessChoice
              id="veripass-access-password-of"
              label={copy.signIn.passwordOf}
              value={flow.passwordSource}
              onChange={choosePasswordSource}
              disabled={flow.isBusy}
              options={[
                { value: PASSWORD_SOURCES.veripass, label: copy.signIn.veripass },
                { value: PASSWORD_SOURCES.directory, label: directory.name || copy.signIn.directory },
              ]}
              colors={colors}
            />
          )}
          {asksDirectoryUser && (
            <AccessField
              id="veripass-access-directory-user"
              label={copy.signIn.directoryUser}
              type="text"
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={directoryUser}
              onChange={(event) => {
                setDirectoryUser(event.target.value);
                flow.clearError();
              }}
              error={errorText('username')}
              inputProps={isUserFocused ? FOCUS_MARK : undefined}
              colors={colors}
              copy={copy}
            />
          )}
          {hasPassword && (
            <AccessStack gap={8}>
              {!asksDirectoryUser && (
                <input type="email" name="username" autoComplete="username" value={flow.email} readOnly hidden />
              )}
              <AccessField
                id="veripass-access-password"
                label={
                  isDirectoryPassword
                    ? copy.signIn.directoryPassword
                    : hasPasswordChoice
                      ? copy.signIn.veripassPassword
                      : copy.common.password
                }
                type="password"
                name="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  flow.clearError();
                }}
                error={errorText('password')}
                inputProps={{
                  ...(isUserFocused ? {} : FOCUS_MARK),
                  ...(isDirectoryPassword && !errorText('password') ? { 'aria-describedby': directoryHelpId } : {}),
                }}
                colors={colors}
                copy={copy}
              />
              {isDirectoryPassword && (
                <AccessHint colors={colors} id={directoryHelpId}>
                  {hasDirectoryError && !isDirectoryOnly
                    ? fill(copy.signIn.directoryForgot, { organization: organizationName })
                    : copy.signIn.directoryHelp}
                </AccessHint>
              )}
              {!isDirectoryPassword && showForgotPass && (
                <AccessRow justify="flex-end">
                  <AccessLink colors={colors} href={finalRecoverUrl} onClick={onNavigate ? leave('recover') : null}>
                    {copy.signIn.forgotPassword}
                  </AccessLink>
                </AccessRow>
              )}
            </AccessStack>
          )}
          <AccessStack gap={12}>
            {hasPassword && showPasskey && (
              <AccessSecondaryButton
                type="submit"
                colors={colors}
                isBusy={flow.busy === 'password'}
                disabled={flow.isBusy || isLocked}
              >
                {unlock ? copy.unlock.submit : copy.signIn.submit}
              </AccessSecondaryButton>
            )}
            {hasPassword && !showPasskey && isDirectoryDown && (
              <AccessSecondaryButton
                type="submit"
                colors={colors}
                isBusy={flow.busy === 'password'}
                disabled={flow.isBusy || isLocked}
              >
                {copy.signIn.retry}
              </AccessSecondaryButton>
            )}
            {hasPassword && !showPasskey && !isDirectoryDown && (
              <AccessPrimaryButton
                type="submit"
                colors={colors}
                isBusy={flow.busy === 'password'}
                disabled={flow.isBusy || isLocked}
              >
                {unlock ? copy.unlock.submit : copy.signIn.submit}
              </AccessPrimaryButton>
            )}
            {isDirectoryOnly && (
              <AccessHint colors={colors} align="center">
                {fill(copy.signIn.directoryForgot, { organization: organizationName })}
              </AccessHint>
            )}
            {options.methods.emailCode && (
              <AccessHint colors={colors} align="center">
                <AccessLink colors={colors} onClick={actions.sendCode} disabled={flow.isBusy || isLocked}>
                  {copy.signIn.sendCode}
                </AccessLink>
              </AccessHint>
            )}
          </AccessStack>
          {hasProviders && <AccessDivider colors={colors}>{copy.signIn.orContinueWith}</AccessDivider>}
          {hasProviders && providerButtons}
          {unlock && (
            <AccessHint colors={colors} align="center">
              <AccessLink colors={colors} onClick={useAnotherAccount}>
                {copy.common.useAnotherAccount}
              </AccessLink>
            </AccessHint>
          )}
        </AccessStack>
      </form>
    ),

    [ACCESS_VIEWS.code]: () => (
      <form ref={formRef} noValidate onSubmit={submit(() => actions.verifyCode(code))}>
        <AccessStack gap={20}>
          <AccessHeading
            title={copy.code.title}
            lead={fill(copy.code.lead, { destination: flow.email })}
            colors={colors}
            headingRef={headingRef}
          />
          {formNotice}
          {codeBoxes(actions.verifyCode)}
          <AccessPrimaryButton type="submit" colors={colors} isBusy={flow.busy === 'verify'} disabled={flow.isBusy || isLocked}>
            {copy.common.verify}
          </AccessPrimaryButton>
          {resendRow(
            <AccessLink colors={colors} onClick={actions.backToMethods}>
              {copy.common.useAnotherMethod}
            </AccessLink>,
          )}
        </AccessStack>
      </form>
    ),

    [ACCESS_VIEWS.proveEmail]: () => (
      <form ref={formRef} noValidate onSubmit={submit(() => actions.verifySecond(code))}>
        <AccessStack gap={20}>
          <AccessHeading
            title={copy.proveEmail.title}
            lead={fill(copy.proveEmail.lead, { destination })}
            colors={colors}
            headingRef={headingRef}
          />
          {formNotice}
          {codeBoxes(actions.verifySecond)}
          <AccessPrimaryButton type="submit" colors={colors} isBusy={flow.busy === 'verify'} disabled={flow.isBusy || isLocked}>
            {copy.proveEmail.submit}
          </AccessPrimaryButton>
          {resendRow(
            <AccessLink colors={colors} onClick={useAnotherAccount}>
              {copy.common.useAnotherAccount}
            </AccessLink>,
          )}
        </AccessStack>
      </form>
    ),

    [ACCESS_VIEWS.second]: () => {
      if (second.method === SECOND_METHODS.approval) {
        return (
          <VeripassSignInApprovalWait
            approval={flow.approval}
            email={flow.email}
            copy={copy}
            colors={colors}
            headingRef={headingRef}
            hasOtherMethods={otherSecondMethods.length > 0}
            onChangeEmail={useAnotherAccount}
            onAgain={actions.requestApproval}
            onOtherMethod={() => actions.chooseSecondMethod(otherSecondMethods[0]?.method)}
          />
        );
      }

      const isPasskey = second.method === SECOND_METHODS.passkey;
      const isTyped = second.method === SECOND_METHODS.recoveryCode || second.method === SECOND_METHODS.password;
      const isPassword = second.method === SECOND_METHODS.password;
      const typed = isTyped ? password : code;

      return (
        <form
          ref={formRef}
          noValidate
          onSubmit={submit(() => (isPasskey ? actions.confirmSecondPasskey() : actions.verifySecond(typed)))}
        >
          <AccessStack gap={20}>
            <AccessHeading
              title={copy.second.title}
              lead={fill(copy.second[SECOND_LEADS[second.method]] || '', { destination })}
              colors={colors}
              headingRef={headingRef}
            />
            {formNotice}
            {!isPasskey && !isTyped && codeBoxes(actions.verifySecond)}
            {isTyped && (
              <AccessField
                id="veripass-access-second"
                label={isPassword ? copy.common.password : copy.second.recoveryLabel}
                type={isPassword ? 'password' : 'text'}
                autoComplete={isPassword ? 'current-password' : 'off'}
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  flow.clearError();
                }}
                error={errorText('code')}
                inputProps={FOCUS_MARK}
                colors={colors}
                copy={copy}
              />
            )}
            <AccessPrimaryButton
              type="submit"
              colors={colors}
              lead={isPasskey ? <FingerprintOutlinedIcon sx={{ fontSize: 20 }} /> : null}
              isBusy={flow.busy === 'verify' || flow.busy === 'passkey'}
              disabled={flow.isBusy || isLocked}
            >
              {isPasskey ? copy.second.usePasskey : copy.common.verify}
            </AccessPrimaryButton>
            {isSentCode(second.method) && resendRow(null)}
            {otherSecondMethods.length > 0 && (
              <AccessStack gap={8}>
                <AccessHint colors={colors}>{copy.second.others}</AccessHint>
                {otherSecondMethods.map((entry) => (
                  <AccessOption
                    key={entry.method}
                    icon={SECOND_ICONS[entry.method]}
                    title={copy.second.methods[entry.method].title}
                    hint={fill(copy.second.methods[entry.method].hint, { destination: entry.hint || flow.email })}
                    onClick={() => actions.chooseSecondMethod(entry.method)}
                    disabled={flow.isBusy}
                    colors={colors}
                  />
                ))}
              </AccessStack>
            )}
            <AccessHint colors={colors} align="center">
              <AccessLink colors={colors} onClick={useAnotherAccount}>
                {copy.common.useAnotherAccount}
              </AccessLink>
            </AccessHint>
          </AccessStack>
        </form>
      );
    },

    [ACCESS_VIEWS.providerOnly]: () => (
      <AccessStack gap={20} ref={formRef}>
        <AccessHeading title={title} colors={colors} headingRef={headingRef} />
        <AccessIdentityChip
          email={flow.email}
          changeLabel={unlock ? copy.common.useAnotherAccount : copy.common.change}
          onChange={useAnotherAccount}
          colors={colors}
        />
        <AccessNotice tone="info">
          {options.organizationName || organization?.name
            ? fill(copy.providerOnly.notice, { organization: options.organizationName || organization?.name })
            : copy.providerOnly.noticeUnnamed}
        </AccessNotice>
        {formNotice}
        <AccessStack gap={8}>
          {options.providers.map((provider, index) => {
            const ProviderButton = index === 0 ? AccessPrimaryButton : AccessSecondaryButton;
            const mark = isMicrosoft(provider) ? (
              <span style={{ display: 'flex', padding: 3, borderRadius: 3, background: '#ffffff' }}>
                <MicrosoftMark />
              </span>
            ) : (
              providerMarkOf(provider)
            );

            return (
              <ProviderButton
                key={provider.id}
                colors={colors}
                lead={mark}
                isBusy={flow.busy === `provider:${provider.id}`}
                disabled={flow.isBusy}
                onClick={() => actions.continueWithProvider(provider)}
              >
                {fill(copy.signIn.continueWith, {
                  provider: isMicrosoft(provider) ? 'Microsoft' : provider.name || copy.signIn.organizationProvider,
                })}
              </ProviderButton>
            );
          })}
          <AccessHint colors={colors} align="center">
            {copy.providerOnly.hint}
          </AccessHint>
        </AccessStack>
      </AccessStack>
    ),

    [ACCESS_VIEWS.notRegistered]: () => (
      <AccessStack gap={20} ref={formRef}>
        <AccessMark tone="info" glyph={LockOutlinedIcon} />
        <AccessHeading
          title={fill(copy.notRegistered.title, { application: applicationName })}
          lead={copy.notRegistered.lead}
          colors={colors}
          headingRef={headingRef}
        />
        <AccessHint colors={colors}>
          {fill(copy.notRegistered.hint, { organization: organizationName, application: applicationName })}
        </AccessHint>
        <AccessIdentityChip email={flow.email} changeLabel={copy.common.change} onChange={actions.restart} colors={colors} />
        <AccessSecondaryButton colors={colors} onClick={actions.restart}>
          {copy.common.backToSignIn}
        </AccessSecondaryButton>
      </AccessStack>
    ),

    [ACCESS_VIEWS.denied]: () => (
      <AccessStack gap={20} ref={formRef}>
        <AccessMark tone="error" glyph={BlockOutlinedIcon} />
        <AccessHeading title={copy.denied.title} lead={copy.denied.lead} colors={colors} headingRef={headingRef} />
        <AccessHint colors={colors}>{copy.denied.hint}</AccessHint>
        <AccessSecondaryButton colors={colors} onClick={actions.restart}>
          {copy.common.backToSignIn}
        </AccessSecondaryButton>
      </AccessStack>
    ),
  };

  return (
    <VeripassAccessShell
      heroImage={heroImage || ui?.heroImage}
      logo={hostLogoOf({ organization, ui })}
      theme={ui?.theme}
      locale={locale}
      copy={ui?.copy}
    >
      {(views[view] || views[ACCESS_VIEWS.identify])()}
    </VeripassAccessShell>
  );
};

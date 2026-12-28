import React, { useEffect, useMemo, useRef, useState } from 'react';
import CheckOutlinedIcon from '@mui/icons-material/CheckOutlined';
import LinkOffOutlinedIcon from '@mui/icons-material/LinkOffOutlined';
import { AuthStandardService } from '@services';

import {
  NEW_PASSWORD_OUTCOMES,
  PROTECT_OUTCOMES,
  formatCountdown,
  passwordRulesOf,
  readNewPasswordAnswer,
  readProtectAnswer,
} from '../shared/access-flow';
import { accessCopyOf, fill } from '../shared/access.copy';
import { accessThemeOf } from '../shared/access-theme';
import {
  AccessField,
  AccessHeading,
  AccessHint,
  AccessMark,
  AccessNotice,
  AccessPrimaryButton,
  AccessRules,
  AccessSpinner,
  AccessStack,
  leaveTo,
} from '../shared/elements/VeripassAccessElements.component';
import { VeripassAccessShell, hostLogoOf } from '../shared/shell/VeripassAccessShell.component';
import { useCountdown } from '../shared/useCountdown.hook';

const VIEWS = Object.freeze({
  form: 'form',
  saved: 'saved',
  invalid: 'invalid',
  protecting: 'protecting',
  unprotected: 'unprotected',
});
const FOCUS_MARK = { 'data-veripass-focus': 'true' };

const ofAddress = (name) => {
  try {
    return new URLSearchParams(window.location.search).get(name) || '';
  } catch (failure) {
    return '';
  }
};

/**
 * Sets a new password with the link of the email. The link names the account and works once; when
 * the password is saved every session of the person is closed, so they sign in again.
 *
 * The link "it was not me" of a notice (`?protect=`) lands here too: the sessions of the account
 * are closed first, and the person then sets the new password without a second email.
 *
 * @component
 * @param {Object} props
 * @param {Object} [props.ui] `logo`, `heroImage`, `theme`, `copy`, `signInUrl`, `recoverUrl`.
 * @param {string} [props.locale='en']
 * @param {{ name?: string, logoSrc?: string, logoOnDarkSrc?: string }} [props.organization]
 * @param {string} [props.apiKey]
 * @param {string} [props.environment]
 * @param {string} [props.token] The token of the link. Read from `?token=` of the address when it is not given.
 * @param {string} [props.protectToken] The token of an "it was not me" link. Read from `?protect=` when it is not given.
 * @param {string} [props.signInUrl]
 * @param {string} [props.recoverUrl]
 * @param {number} [props.passwordMinLength=8] Never below 8.
 * @param {function(string, Event): void} [props.onNavigate] Called with `sign-in` or `recover` instead of following the link.
 * @param {function(): void} [props.onSaved]
 */
export const VeripassAccessNewPassword = ({
  ui = null,
  locale = 'en',
  organization = null,
  apiKey = '',
  environment = undefined,
  token = '',
  protectToken = '',
  signInUrl = '',
  recoverUrl = '',
  passwordMinLength = undefined,
  heroImage = null,
  onNavigate = null,
  onSaved = null,
}) => {
  const copy = useMemo(() => accessCopyOf({ locale, copy: ui?.copy }), [locale, ui?.copy]);
  const colors = useMemo(() => accessThemeOf(ui?.theme), [ui?.theme]);
  const linkToken = useMemo(() => token || ofAddress('token'), [token]);
  const protectLink = useMemo(() => (linkToken ? '' : protectToken || ofAddress('protect')), [linkToken, protectToken]);
  const containerRef = useRef(null);
  const protectedWith = useRef('');
  const [resetToken, setResetToken] = useState(linkToken);
  const [isProtected, setIsProtected] = useState(false);
  const [protectFailure, setProtectFailure] = useState('failed');
  const [view, setView] = useState(() => {
    if (linkToken) {
      return VIEWS.form;
    }

    return protectLink ? VIEWS.protecting : VIEWS.invalid;
  });
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState(null);
  const lock = useCountdown();
  const rules = passwordRulesOf({ password, repeat, minLength: passwordMinLength });

  useEffect(() => {
    const target =
      containerRef.current?.querySelector('[data-veripass-focus]') || containerRef.current?.querySelector('h1') || null;

    target?.focus();
  }, [view]);

  const protect = async () => {
    setView(VIEWS.protecting);

    const service = new AuthStandardService({ apiKey, settings: { environment } });
    const read = readProtectAnswer(await service.protectAccount({ token: protectLink }));

    if (read.outcome === PROTECT_OUTCOMES.protected) {
      setResetToken(read.token);
      setIsProtected(true);
      setView(VIEWS.form);
      return;
    }

    if (read.outcome === PROTECT_OUTCOMES.invalidLink) {
      setView(VIEWS.invalid);
      return;
    }

    protectedWith.current = '';
    setProtectFailure(read.outcome === PROTECT_OUTCOMES.unreachable ? 'unreachable' : 'failed');
    setView(VIEWS.unprotected);
  };

  useEffect(() => {
    // The link works once: it is sent a single time, however many times this effect runs.
    if (!protectLink || protectedWith.current === protectLink) {
      return;
    }

    protectedWith.current = protectLink;
    protect();
  }, [protectLink]);

  const save = async (event) => {
    event.preventDefault();

    if (isBusy || lock.isRunning) {
      return;
    }

    if (!rules.isLongEnough) {
      setError({ key: 'passwordShort', where: 'password' });
      return;
    }

    if (!rules.isMatch) {
      setError({ key: 'passwordMismatch', where: 'repeat' });
      return;
    }

    setIsBusy(true);
    setError(null);

    const service = new AuthStandardService({ apiKey, settings: { environment } });
    const read = readNewPasswordAnswer(await service.newPassword({ token: resetToken, password }));

    setIsBusy(false);

    if (read.outcome === NEW_PASSWORD_OUTCOMES.saved) {
      setPassword('');
      setRepeat('');
      setView(VIEWS.saved);

      if (onSaved) {
        onSaved();
      }

      return;
    }

    if (read.outcome === NEW_PASSWORD_OUTCOMES.invalidLink) {
      setView(VIEWS.invalid);
      return;
    }

    if (read.outcome === NEW_PASSWORD_OUTCOMES.tooManyAttempts) {
      lock.start(read.retryAfterSeconds);
    }

    const failures = {
      [NEW_PASSWORD_OUTCOMES.weakPassword]: { key: 'passwordWeak', where: 'password' },
      [NEW_PASSWORD_OUTCOMES.tooManyAttempts]: { key: 'tooManyAttempts', where: 'form', tone: 'warn' },
      [NEW_PASSWORD_OUTCOMES.unreachable]: { key: 'unreachable', where: 'form' },
    };

    setError(failures[read.outcome] || { key: 'failed', where: 'form' });
  };

  const errorText = (where) =>
    error?.where === where
      ? fill(copy.errors[error.key] || copy.errors.failed, { time: formatCountdown(lock.secondsLeft), count: rules.minLength })
      : '';
  const showsFormError = error?.where === 'form' && !(error.key === 'tooManyAttempts' && !lock.isRunning);
  const finalSignInUrl = ui?.signInUrl || signInUrl || '#';
  const finalRecoverUrl = ui?.recoverUrl || recoverUrl || '#';

  const views = {
    [VIEWS.form]: () => (
      <form noValidate onSubmit={save}>
        <AccessStack gap={20}>
          <AccessHeading title={copy.newPassword.title} colors={colors} />
          {isProtected && !showsFormError && <AccessNotice tone="done">{copy.newPassword.protectedNotice}</AccessNotice>}
          {showsFormError && <AccessNotice tone={error.tone || 'error'}>{errorText('form')}</AccessNotice>}
          <AccessField
            id="veripass-access-new-password"
            label={copy.newPassword.label}
            type="password"
            name="new-password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              setError(null);
            }}
            error={errorText('password')}
            inputProps={FOCUS_MARK}
            colors={colors}
            copy={copy}
          />
          <AccessStack gap={8}>
            <AccessField
              id="veripass-access-repeat-password"
              label={copy.newPassword.repeat}
              type="password"
              name="repeat-password"
              autoComplete="new-password"
              value={repeat}
              onChange={(event) => {
                setRepeat(event.target.value);
                setError(null);
              }}
              error={errorText('repeat')}
              colors={colors}
              copy={copy}
            />
            <AccessRules
              colors={colors}
              metLabel={copy.common.ruleMet}
              pendingLabel={copy.common.rulePending}
              items={[
                { text: fill(copy.signUp.ruleLength, { count: rules.minLength }), isMet: rules.isLongEnough },
                { text: copy.newPassword.ruleMatch, isMet: rules.isMatch },
              ]}
            />
          </AccessStack>
          <AccessPrimaryButton type="submit" colors={colors} isBusy={isBusy} disabled={isBusy || lock.isRunning}>
            {copy.newPassword.submit}
          </AccessPrimaryButton>
          <AccessHint colors={colors} align="center">
            {copy.newPassword.hint}
          </AccessHint>
        </AccessStack>
      </form>
    ),

    [VIEWS.saved]: () => (
      <AccessStack gap={20}>
        <AccessMark tone="done" glyph={CheckOutlinedIcon} />
        <AccessHeading title={copy.newPassword.doneTitle} lead={copy.newPassword.doneLead} colors={colors} />
        <AccessPrimaryButton
          colors={colors}
          component="a"
          href={finalSignInUrl}
          onClick={leaveTo({ target: 'sign-in', onNavigate })}
          {...FOCUS_MARK}
        >
          {copy.common.signIn}
        </AccessPrimaryButton>
      </AccessStack>
    ),

    [VIEWS.protecting]: () => (
      <AccessStack gap={20}>
        <AccessHeading title={copy.newPassword.protecting} colors={colors} />
        <AccessSpinner label={copy.common.loading} colors={colors} />
      </AccessStack>
    ),

    [VIEWS.unprotected]: () => (
      <AccessStack gap={20}>
        <AccessMark tone="error" />
        <AccessHeading title={copy.newPassword.protectFailedTitle} lead={copy.errors[protectFailure]} colors={colors} />
        <AccessPrimaryButton
          colors={colors}
          onClick={() => {
            protectedWith.current = protectLink;
            protect();
          }}
          {...FOCUS_MARK}
        >
          {copy.federatedReturn.retry}
        </AccessPrimaryButton>
      </AccessStack>
    ),

    [VIEWS.invalid]: () => (
      <AccessStack gap={20}>
        <AccessMark tone="error" glyph={LinkOffOutlinedIcon} />
        <AccessHeading title={copy.newPassword.invalidTitle} lead={copy.newPassword.invalidLead} colors={colors} />
        <AccessPrimaryButton
          colors={colors}
          component="a"
          href={finalRecoverUrl}
          onClick={leaveTo({ target: 'recover', onNavigate })}
          {...FOCUS_MARK}
        >
          {copy.newPassword.askAgain}
        </AccessPrimaryButton>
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
      <div ref={containerRef}>{views[view]()}</div>
    </VeripassAccessShell>
  );
};

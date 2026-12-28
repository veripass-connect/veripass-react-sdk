import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AuthStandardService } from '@services';

import { formatCountdown, isEmail } from '../shared/access-flow';
import { accessCopyOf, fill } from '../shared/access.copy';
import { accessThemeOf } from '../shared/access-theme';
import {
  AccessField,
  AccessHeading,
  AccessHint,
  AccessLink,
  AccessNotice,
  AccessPrimaryButton,
  AccessStack,
  leaveTo,
} from '../shared/elements/VeripassAccessElements.component';
import { VeripassAccessShell, hostLogoOf } from '../shared/shell/VeripassAccessShell.component';
import { useCountdown } from '../shared/useCountdown.hook';

const RESEND_WAIT_SECONDS = 60;
const FOCUS_MARK = { 'data-veripass-focus': 'true' };

/**
 * Asks for the link to set a new password. The answer is the same whether or not the address has
 * an account, so the screen never tells who is registered.
 *
 * @component
 * @param {Object} props
 * @param {Object} [props.ui] `logo`, `heroImage`, `theme`, `copy`, `title`, `signInUrl`.
 * @param {string} [props.locale='en']
 * @param {{ name?: string, logoSrc?: string, logoOnDarkSrc?: string }} [props.organization]
 * @param {string} [props.apiKey]
 * @param {string} [props.environment]
 * @param {string} [props.initialEmail]
 * @param {string} [props.signInUrl]
 * @param {function(string, Event): void} [props.onNavigate] Called with `sign-in` instead of following the link.
 * @param {function(string): void} [props.onSent] Called with the address once the request was accepted.
 */
export const VeripassAccessRecover = ({
  ui = null,
  locale = 'en',
  organization = null,
  apiKey = '',
  environment = undefined,
  initialEmail = '',
  signInUrl = '',
  heroImage = null,
  onNavigate = null,
  onSent = null,
}) => {
  const copy = useMemo(() => accessCopyOf({ locale, copy: ui?.copy }), [locale, ui?.copy]);
  const colors = useMemo(() => accessThemeOf(ui?.theme), [ui?.theme]);
  const fieldRef = useRef(null);
  const [email, setEmail] = useState(initialEmail || '');
  const [isBusy, setIsBusy] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [error, setError] = useState(null);
  const wait = useCountdown();
  const lock = useCountdown();

  useEffect(() => {
    fieldRef.current?.focus();
  }, []);

  const send = async (event) => {
    event.preventDefault();

    const address = email.trim();

    if (isBusy || wait.isRunning || lock.isRunning) {
      return;
    }

    if (!address || !isEmail(address)) {
      setError({ key: address ? 'emailInvalid' : 'emailRequired', where: 'email' });
      return;
    }

    setIsBusy(true);
    setError(null);

    const answer = await new AuthStandardService({ apiKey, settings: { environment } }).emailRecoverPassword({ email: address });

    setIsBusy(false);

    if (answer?.success) {
      setIsSent(true);
      wait.start(RESEND_WAIT_SECONDS);

      if (onSent) {
        onSent(address);
      }

      return;
    }

    if (Number(answer?.status) === 429) {
      lock.start(Number(answer?.transport?.retryAfterSeconds) || 0);
      setError({ key: 'tooManyAttempts', where: 'form', tone: 'warn' });
      return;
    }

    setError({ key: answer?.isNetworkError || answer?.isTimeout ? 'unreachable' : 'failed', where: 'form' });
  };

  const errorText = (where) =>
    error?.where === where ? fill(copy.errors[error.key] || copy.errors.failed, { time: formatCountdown(lock.secondsLeft) }) : '';
  const waitingLabel = isSent && wait.isRunning ? fill(copy.recover.resendIn, { time: formatCountdown(wait.secondsLeft) }) : '';
  const submitLabel = waitingLabel || (isSent ? copy.recover.resend : copy.recover.submit);
  const showsFormError = error?.where === 'form' && !(error.key === 'tooManyAttempts' && !lock.isRunning);

  return (
    <VeripassAccessShell
      heroImage={heroImage || ui?.heroImage}
      logo={hostLogoOf({ organization, ui })}
      theme={ui?.theme}
      locale={locale}
      copy={ui?.copy}
    >
      <form noValidate onSubmit={send}>
        <AccessStack gap={20}>
          <AccessHeading title={ui?.title || copy.recover.title} lead={copy.recover.lead} colors={colors} />
          <AccessField
            id="veripass-access-email"
            label={copy.common.email}
            type="email"
            name="username"
            autoComplete="username"
            placeholder={copy.common.emailPlaceholder}
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setError(null);
            }}
            error={errorText('email')}
            inputRef={fieldRef}
            inputProps={FOCUS_MARK}
            colors={colors}
            copy={copy}
          />
          {showsFormError && <AccessNotice tone={error.tone || 'error'}>{errorText('form')}</AccessNotice>}
          {isSent && !showsFormError && <AccessNotice tone="done">{copy.recover.sent}</AccessNotice>}
          <AccessPrimaryButton
            type="submit"
            colors={colors}
            isBusy={isBusy}
            disabled={isBusy || wait.isRunning || lock.isRunning}
          >
            {submitLabel}
          </AccessPrimaryButton>
          <AccessHint colors={colors} align="center">
            <AccessLink
              colors={colors}
              href={ui?.signInUrl || signInUrl || '#'}
              onClick={leaveTo({ target: 'sign-in', onNavigate })}
            >
              {copy.common.backToSignIn}
            </AccessLink>
          </AccessHint>
        </AccessStack>
      </form>
    </VeripassAccessShell>
  );
};

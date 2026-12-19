import { useCallback, useEffect, useRef, useState } from 'react';
import { AuthStandardService } from '@services';

import { SIGN_UP_MODES, SIGN_UP_NEXT, SIGN_UP_OUTCOMES, isEmail, passwordRulesOf, readSignUpAnswer } from '../shared/access-flow';
import { useCountdown } from '../shared/useCountdown.hook';

export { SIGN_UP_MODES, SIGN_UP_NEXT };

export const SIGN_UP_VIEWS = Object.freeze({ form: 'form', verify: 'verify', organization: 'organization' });

const RESEND_WAIT_SECONDS = 60;
const CODE_LENGTH = 6;

/**
 * The sign-up of a person in two steps: what they type, then the code sent to their address. The
 * account is opened by the second step, so what was typed is kept in memory between both and is
 * never stored.
 *
 * `mode`: `quick` (default) asks for nothing but the address, and the account has no password;
 * `password` asks for a name and a password too.
 *
 * `next`, once the account is opened: `host` (default) hands it to `onSignedUp`; `organization`
 * moves to the view where the screen draws the organization step; `enter` registers the person in
 * the product without an organization and hands the session to `onEntered`. When that cannot be
 * done the account goes to `onSignedUp`, as with `host`.
 *
 * @param {Object} args
 * @param {string} [args.apiKey] Key of the product that mounts the screen.
 * @param {string} [args.environment]
 * @param {number} [args.passwordMinLength] Never below 8.
 * @param {boolean} [args.asksTerms] Whether the form shows terms to accept.
 * @param {string} [args.mode='quick'] One of `SIGN_UP_MODES`.
 * @param {string} [args.next='host'] One of `SIGN_UP_NEXT`.
 * @param {function(Object): void} args.onSignedUp Called with the account once it is opened.
 * @param {function(Object): void} [args.onEntered] Called with the session, for `next: 'enter'`.
 */
export const useAccessSignUp = ({
  apiKey = '',
  environment = undefined,
  passwordMinLength,
  asksTerms = false,
  mode = SIGN_UP_MODES.quick,
  next = SIGN_UP_NEXT.host,
  onSignedUp,
  onEntered = null,
}) => {
  const isQuick = mode !== SIGN_UP_MODES.password;
  const [view, setView] = useState(SIGN_UP_VIEWS.form);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const [challengeId, setChallengeId] = useState(null);
  const [email, setEmail] = useState('');
  const [account, setAccount] = useState(null);
  const typed = useRef(null);
  const isMounted = useRef(true);
  const lock = useCountdown();
  const resend = useCountdown();

  const service = useCallback(() => new AuthStandardService({ apiKey, settings: { environment } }), [apiKey, environment]);

  // Back to true on every mount: React in strict mode mounts twice, and a flag left false would keep
  // the screen busy for good.
  useEffect(() => {
    isMounted.current = true;

    return () => {
      isMounted.current = false;
    };
  }, []);

  const run = useCallback(async (name, work) => {
    setBusy(name);
    setError(null);

    try {
      return await work();
    } catch (failure) {
      setError({ key: 'failed', where: 'form' });
      return null;
    } finally {
      if (isMounted.current) {
        setBusy(null);
      }
    }
  }, []);

  const refuse = useCallback(
    (read, { where }) => {
      const failures = {
        [SIGN_UP_OUTCOMES.weakPassword]: { key: 'passwordWeak', where: 'password' },
        [SIGN_UP_OUTCOMES.badCode]: { key: 'badCode', where: 'code' },
        [SIGN_UP_OUTCOMES.tooManyAttempts]: { key: 'tooManyAttempts', where: 'form', tone: 'warn' },
        [SIGN_UP_OUTCOMES.unreachable]: { key: 'unreachable', where: 'form' },
      };

      if (read.outcome === SIGN_UP_OUTCOMES.tooManyAttempts) {
        lock.start(read.retryAfterSeconds);
      }

      setError(failures[read.outcome] || { key: 'signUpFailed', where });
    },
    [lock],
  );

  /** What happens with the account that was just opened: see `next`. */
  const settle = useCallback(
    async (opened) => {
      if (next === SIGN_UP_NEXT.organization) {
        setAccount(opened);
        setView(SIGN_UP_VIEWS.organization);
        return;
      }

      if (next !== SIGN_UP_NEXT.enter) {
        onSignedUp(opened);
        return;
      }

      // The account exists by now: a failure here must not look like a failed sign-up.
      const answer = await service()
        .registerApp({ identity: opened?.id || opened?.identity })
        .catch(() => null);
      const session = answer?.success && answer.result?.token ? answer.result : null;

      if (!session || !onEntered) {
        onSignedUp(opened);
        return;
      }

      onEntered(session);
    },
    [next, onSignedUp, onEntered, service],
  );

  const ask = useCallback(
    async (values) => {
      const answer = isQuick ? await service().signUpWithCode({ email: values.email }) : await service().signUpStandard(values);
      const read = readSignUpAnswer(answer, { kind: 'start', hasPassword: !isQuick });

      if (read.outcome === SIGN_UP_OUTCOMES.opened) {
        await settle(read.account);
        return read;
      }

      if (read.outcome !== SIGN_UP_OUTCOMES.codeSent) {
        refuse(read, { where: 'form' });
        return read;
      }

      setChallengeId(read.challengeId);
      resend.start(RESEND_WAIT_SECONDS);
      setView(SIGN_UP_VIEWS.verify);

      return read;
    },
    [service, isQuick, settle, refuse, resend],
  );

  const start = useCallback(
    ({ firstName = '', lastName = '', email: address = '', password = '', hasAccepted = false }) => {
      const cleanEmail = `${address}`.trim();

      if (!cleanEmail) {
        setError({ key: 'emailRequired', where: 'email' });
        return null;
      }

      if (!isEmail(cleanEmail)) {
        setError({ key: 'emailInvalid', where: 'email' });
        return null;
      }

      if (!isQuick && !passwordRulesOf({ password, minLength: passwordMinLength }).isLongEnough) {
        setError({ key: 'passwordShort', where: 'password' });
        return null;
      }

      if (asksTerms && !hasAccepted) {
        setError({ key: 'termsRequired', where: 'terms' });
        return null;
      }

      typed.current = isQuick
        ? { email: cleanEmail }
        : { email: cleanEmail, password, first_name: `${firstName}`.trim(), last_name: `${lastName}`.trim() };
      setEmail(cleanEmail);

      return run('start', () => ask(typed.current));
    },
    [run, ask, isQuick, passwordMinLength, asksTerms],
  );

  const verify = useCallback(
    (code) => {
      if (`${code || ''}`.length !== CODE_LENGTH) {
        setError({ key: 'codeRequired', where: 'code' });
        return null;
      }

      return run('verify', async () => {
        const proof = { ...typed.current, challenge_id: challengeId, code };
        const answer = isQuick ? await service().verifySignUpCode(proof) : await service().verifySignUp(proof);
        const read = readSignUpAnswer(answer, { kind: 'verify' });

        if (read.outcome !== SIGN_UP_OUTCOMES.opened) {
          refuse(read, { where: 'code' });
          return read;
        }

        typed.current = null;
        await settle(read.account);

        return read;
      });
    },
    [run, service, isQuick, challengeId, refuse, settle],
  );

  const resendCode = useCallback(() => run('resend', () => ask(typed.current)), [run, ask]);

  const back = useCallback(() => {
    setError(null);
    setChallengeId(null);
    setView(SIGN_UP_VIEWS.form);
  }, []);

  return {
    view,
    email,
    account,
    isQuick,
    busy,
    isBusy: Boolean(busy),
    error,
    lock,
    resend,
    clearError: () => setError(null),
    actions: { start, verify, resendCode, back },
  };
};

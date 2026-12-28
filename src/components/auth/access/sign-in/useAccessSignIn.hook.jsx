import { useCallback, useEffect, useRef, useState } from 'react';
import { AuthFederatedService, AuthStandardService } from '@services';
import { PASSKEY_ERRORS, getPasskey, isPasskeySupported } from '@/utils/webauthn';

import {
  ACCESS_VIEWS,
  APP_REGISTRATION_STEPS,
  PASSWORD_SOURCES,
  SECOND_METHODS,
  SIGN_IN_OUTCOMES,
  appRegistrationStepOf,
  domainOf,
  isDirectoryUnavailable,
  isEmail,
  isSentCode,
  passwordSourceOf,
  readAuthOptions,
  readSignInAnswer,
} from '../shared/access-flow';
import { markFederatedStart, prepareFederatedBinding, takeFederatedSecondStep } from '../shared/federated-start';
import { useCountdown } from '../shared/useCountdown.hook';
import { useSignInApprovalWait } from './approval/useSignInApprovalWait.hook';

const RESEND_WAIT_SECONDS = 60;
const CODE_LENGTH = 6;

// An organization that signs in only with its providers still types a password when one of them is a directory.
const methodsViewOf = (options) =>
  options.isExternalOnly && !options.methods.directoryPassword ? ACCESS_VIEWS.providerOnly : ACCESS_VIEWS.methods;

const absoluteUrlOf = (address) => {
  if (`${address || ''}`.startsWith('http')) {
    return address;
  }

  return `${window.location.origin}${address || ''}`;
};

/**
 * The sign-in of a person, as a state the screen draws: which view, what is being done, what went
 * wrong and where. It owns every request; the screen owns nothing but what is typed.
 *
 * @param {Object} args
 * @param {string} [args.apiKey] Key of the product that mounts the screen.
 * @param {string} [args.environment]
 * @param {string} [args.organizationSlug] When the product already knows the organization.
 * @param {string} [args.initialEmail]
 * @param {string} [args.redirectUrl] Where the product goes after the sign-in; also the return address of a provider.
 * @param {boolean} [args.opensWithCode] Sends the code by email as soon as the address is typed, where the organization takes it.
 * @param {function(Object): void} args.onSignedIn Called with what the service answered once the person is in.
 * @param {boolean} [args.registersInApp] When the service answers that the person is not registered in this product yet, registers them
 *   with the least privilege and goes on. For a product that is the person's own (veripass.me), not one an organization admits to.
 * @param {function(Object): void} [args.onFederatedRedirect] Called before the browser leaves for a provider.
 */
export const useAccessSignIn = ({
  apiKey = '',
  environment = undefined,
  organizationSlug = '',
  initialEmail = '',
  redirectUrl = '',
  opensWithCode = false,
  registersInApp = false,
  hostRoutesOnboarding = false,
  onSignedIn,
  onFederatedRedirect = null,
  approvalService = null,
}) => {
  const [view, setView] = useState(ACCESS_VIEWS.identify);
  const [email, setEmail] = useState(initialEmail || '');
  const [options, setOptions] = useState(() => readAuthOptions(null, { isPasskeySupported: isPasskeySupported() }));
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const [challengeId, setChallengeId] = useState(null);
  const [second, setSecond] = useState({ ticket: null, methods: [], method: null, challengeId: null });
  const [chosenSource, setChosenSource] = useState(null);
  const passwordSource = passwordSourceOf({ methods: options.methods, chosen: chosenSource });
  const knownOptions = useRef(null);
  const proof = useRef({ key: '', session: null });
  const isMounted = useRef(true);
  const lock = useCountdown();
  const resend = useCountdown();

  const standard = useCallback(() => new AuthStandardService({ apiKey, settings: { environment } }), [apiKey, environment]);
  const federated = useCallback(() => new AuthFederatedService({ apiKey, settings: { environment } }), [apiKey, environment]);
  const settleRef = useRef(null);
  // The phone approved: the stream carries the answer of the finished sign-in, read like a correct code.
  const approval = useSignInApprovalWait({
    apiKey,
    environment,
    service: approvalService,
    onApproved: (answer) => settleRef.current?.(standard().rememberConnection(answer), { where: 'form' }),
  });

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

  const readOptions = useCallback(
    async ({ queryselector, search }) => {
      const answer = await federated().getAuthOptions({ queryselector, search });
      const read = readAuthOptions(answer?.success ? answer.result : null, { isPasskeySupported: isPasskeySupported() });

      return answer?.success ? read : null;
    },
    [federated],
  );

  useEffect(() => {
    if (!organizationSlug) {
      return;
    }

    readOptions({ queryselector: 'slug', search: organizationSlug }).then((read) => {
      if (!read || !isMounted.current) {
        return;
      }

      knownOptions.current = read;
      setOptions(read);
    });
  }, [organizationSlug, readOptions]);

  const sendSecondCode = useCallback(
    async ({ ticket, entry }) => {
      const answer = await standard().sendSecondFactorCode({ ticket, method: entry.method, factor_id: entry.factor_id });

      if (!answer?.success || !answer.result?.challenge_id) {
        setError({
          key: readSignInAnswer(answer).outcome === SIGN_IN_OUTCOMES.unreachable ? 'unreachable' : 'expired',
          where: 'form',
        });
        return;
      }

      setSecond((current) => ({ ...current, challengeId: answer.result.challenge_id }));
      resend.start(RESEND_WAIT_SECONDS);
    },
    [standard, resend],
  );

  const openSecond = useCallback(
    async ({ secondFactor, isEmailProof }) => {
      const entry = secondFactor.methods[0] || null;

      setSecond({ ticket: secondFactor.ticket, methods: secondFactor.methods, method: entry?.method || null, challengeId: null });
      setView(isEmailProof ? ACCESS_VIEWS.proveEmail : ACCESS_VIEWS.second);

      if (entry?.method === SECOND_METHODS.approval && !isEmailProof) {
        approval.request(secondFactor.ticket);
        return;
      }

      if (entry && isSentCode(entry.method)) {
        await sendSecondCode({ ticket: secondFactor.ticket, entry });
      }
    },
    [sendSecondCode, approval.request],
  );

  // Back from a provider with a second step owed (KI-66): the screen opens on that step.
  useEffect(() => {
    const owed = takeFederatedSecondStep();

    if (owed) {
      openSecond({ secondFactor: owed, isEmailProof: false });
    }
  }, []);

  const settle = useCallback(
    async (answer, { where, wrongKey = 'badCredential', isRegistered = false }) => {
      const read = readSignInAnswer(answer);
      const failures = {
        [SIGN_IN_OUTCOMES.badCredential]: { key: wrongKey, where },
        [SIGN_IN_OUTCOMES.badCode]: { key: 'badCode', where },
        [SIGN_IN_OUTCOMES.unreachable]: { key: 'unreachable', where: 'form' },
        [SIGN_IN_OUTCOMES.failed]: { key: 'failed', where: 'form' },
      };

      const registration = appRegistrationStepOf({ read, registersInApp, isRegistered, hostRoutesOnboarding });

      if (registration === APP_REGISTRATION_STEPS.register) {
        const registered = await standard()
          .registerApp({ identity: read.session.identity })
          .catch(() => null);

        // Registered, the answer is a sign-in like any other: it may still owe a second step.
        return settle(registered, { where, isRegistered: true });
      }

      if (registration === APP_REGISTRATION_STEPS.notRegistered) {
        setView(ACCESS_VIEWS.notRegistered);
        return read;
      }

      if (read.outcome === SIGN_IN_OUTCOMES.signedIn || read.outcome === SIGN_IN_OUTCOMES.onboarding) {
        onSignedIn(read.session);
        return read;
      }

      if (read.outcome === SIGN_IN_OUTCOMES.secondStep || read.outcome === SIGN_IN_OUTCOMES.emailProof) {
        await openSecond({ secondFactor: read.secondFactor, isEmailProof: read.outcome === SIGN_IN_OUTCOMES.emailProof });
        return read;
      }

      if (read.outcome === SIGN_IN_OUTCOMES.denied) {
        setView(ACCESS_VIEWS.denied);
        return read;
      }

      if (read.outcome === SIGN_IN_OUTCOMES.tooManyAttempts) {
        lock.start(read.retryAfterSeconds || 0);
        setError({ key: read.retryAfterSeconds ? 'tooManyAttempts' : 'tooManyAttemptsNoTime', where: 'form', tone: 'warn' });
        return read;
      }

      setError(failures[read.outcome] || failures[SIGN_IN_OUTCOMES.failed]);
      return read;
    },
    [onSignedIn, openSecond, lock, registersInApp, hostRoutesOnboarding, standard],
  );

  /** Sends the sign-in code to an address and moves to the view that takes it. */
  const sendCodeTo = useCallback(
    async (address) => {
      const answer = await standard().sendSignInCode({ email: address });

      if (!answer?.success || !answer.result?.challenge_id) {
        return settle(answer, { where: 'form' });
      }

      setChallengeId(answer.result.challenge_id);
      resend.start(RESEND_WAIT_SECONDS);
      setView(ACCESS_VIEWS.code);

      return answer;
    },
    [settle, standard, resend],
  );

  const identify = useCallback(
    (typed) => {
      const address = `${typed || ''}`.trim();

      if (!address) {
        setError({ key: 'emailRequired', where: 'email' });
        return null;
      }

      if (!isEmail(address)) {
        setError({ key: 'emailInvalid', where: 'email' });
        return null;
      }

      return run('identify', async () => {
        const read = knownOptions.current || (await readOptions({ queryselector: 'email-domain', search: domainOf(address) }));
        const next = read || readAuthOptions(null, { isPasskeySupported: isPasskeySupported() });

        setEmail(address);
        setOptions(next);

        // A product of quick accounts: the code goes out at once, and the other ways stay one link away.
        if (opensWithCode && next.methods.emailCode) {
          const sent = await sendCodeTo(address);

          if (sent?.success) {
            return;
          }
        }

        setView(methodsViewOf(next));
      });
    },
    [run, readOptions, opensWithCode, sendCodeTo],
  );

  // The password of a directory goes with the name of that directory: the service asks the directory
  // and nobody else. A directory that does not answer is not a wrong password.
  const signInWithDirectory = useCallback(
    ({ password, username }) => {
      const directory = options.directory;
      const user = `${username || ''}`.trim();

      if (directory.asksUsername && !user) {
        setError({ key: 'usernameRequired', where: 'username' });
        return null;
      }

      return run('password', async () => {
        const answer = await standard().signInStandard({
          email,
          password,
          provider_id: directory.id,
          ...(directory.asksUsername ? { username: user } : {}),
        });

        if (isDirectoryUnavailable(readSignInAnswer(answer))) {
          setError({ key: 'directoryUnreachable', where: 'form', tone: 'warn' });
          return null;
        }

        return settle(answer, { where: 'password', wrongKey: 'badDirectoryCredential' });
      });
    },
    [run, settle, standard, email, options],
  );

  const signInWithPassword = useCallback(
    (password, { username = '' } = {}) => {
      if (!password) {
        setError({ key: 'passwordRequired', where: 'password' });
        return null;
      }

      if (passwordSource === PASSWORD_SOURCES.directory) {
        return signInWithDirectory({ password, username });
      }

      return run('password', async () => settle(await standard().signInStandard({ email, password }), { where: 'password' }));
    },
    [run, settle, standard, email, passwordSource, signInWithDirectory],
  );

  const choosePasswordSource = useCallback((source) => {
    setError(null);
    setChosenSource(source);
  }, []);

  const askPasskey = useCallback(async () => {
    const started = await standard().startPasskeyAuthentication();

    if (!started?.success || !started.result?.options) {
      setError({
        key: readSignInAnswer(started).outcome === SIGN_IN_OUTCOMES.unreachable ? 'unreachable' : 'passkeyUnavailable',
        where: 'form',
      });
      return null;
    }

    const asked = await getPasskey(started.result.options);

    if (!asked.success) {
      setError({
        key: asked.reason === PASSKEY_ERRORS.cancelled ? 'passkeyCancelled' : 'passkeyUnavailable',
        where: 'form',
        tone: 'info',
      });
      return null;
    }

    return { ceremony_id: started.result.ceremony_id, response: asked.response };
  }, [standard]);

  const signInWithPasskey = useCallback(
    () =>
      run('passkey', async () => {
        const proof = await askPasskey();

        if (!proof) {
          return null;
        }

        return settle(await standard().signInWithPasskey(proof), { where: 'form', wrongKey: 'passkeyUnavailable' });
      }),
    [run, askPasskey, settle, standard],
  );

  const sendCode = useCallback(() => run('send-code', () => sendCodeTo(email)), [run, sendCodeTo, email]);

  // A code works once. It goes out when its last box is filled, and the person may still press "Verify" before the
  // product opens: the same code is not sent again (it would be refused as used), its answer is handed over again.
  const proveOnce = useCallback(
    (key, work) => {
      if (proof.current.key === key) {
        return proof.current.session ? onSignedIn(proof.current.session) : null;
      }

      proof.current = { key, session: null };

      return run('verify', async () => {
        let session = null;

        try {
          const read = await settle(await work(), { where: 'code', wrongKey: 'badCode' });
          const isIn = read?.outcome === SIGN_IN_OUTCOMES.signedIn || read?.outcome === SIGN_IN_OUTCOMES.onboarding;

          session = isIn ? read.session : null;

          return read;
        } finally {
          proof.current = session ? { key, session } : { key: '', session: null };
        }
      });
    },
    [run, settle, onSignedIn],
  );

  const verifyCode = useCallback(
    (code) => {
      if (`${code || ''}`.length !== CODE_LENGTH) {
        setError({ key: 'codeRequired', where: 'code' });
        return null;
      }

      return proveOnce(`${challengeId}:${code}`, () => standard().signInWithCode({ email, challenge_id: challengeId, code }));
    },
    [proveOnce, standard, email, challengeId],
  );

  const continueWithProvider = useCallback(
    (provider) =>
      run(`provider:${provider.id}`, async () => {
        if (onFederatedRedirect) {
          onFederatedRedirect({ provider, organization_id: options.organizationId, organization_slug: options.organizationSlug });
        }

        const bindingChallenge = await prepareFederatedBinding();
        const answer = await federated().authorize({
          provider_id: provider.id,
          login_hint: email || undefined,
          redirect_after_login: absoluteUrlOf(redirectUrl),
          binding_challenge: bindingChallenge || undefined,
        });

        if (!answer?.success || !answer.result?.redirect_url) {
          setError({ key: 'providerFailed', where: 'form' });
          return null;
        }

        markFederatedStart();
        window.location.assign(answer.result.redirect_url);

        return answer;
      }),
    [run, federated, email, redirectUrl, options, onFederatedRedirect],
  );

  const chooseSecondMethod = useCallback(
    (method) => {
      const entry = second.methods.find((candidate) => candidate.method === method);

      if (!entry) {
        return null;
      }

      setError(null);
      setSecond((current) => ({ ...current, method, challengeId: null }));

      if (method === SECOND_METHODS.approval) {
        return approval.request(second.ticket);
      }

      approval.reset();

      if (!isSentCode(method)) {
        return null;
      }

      return run('send-code', () => sendSecondCode({ ticket: second.ticket, entry }));
    },
    [second, run, sendSecondCode, approval.request, approval.reset],
  );

  const resendCode = useCallback(() => {
    if (view === ACCESS_VIEWS.code) {
      return sendCode();
    }

    const entry = second.methods.find((candidate) => candidate.method === second.method);

    if (!entry || !isSentCode(entry.method)) {
      return null;
    }

    return run('send-code', () => sendSecondCode({ ticket: second.ticket, entry }));
  }, [view, sendCode, second, run, sendSecondCode]);

  const verifySecond = useCallback(
    (typed) => {
      const proofs = {
        [SECOND_METHODS.authenticator]: () => ({ code: typed }),
        [SECOND_METHODS.emailCode]: () => ({ code: typed, challenge_id: second.challengeId }),
        [SECOND_METHODS.phoneCode]: () => ({ code: typed, challenge_id: second.challengeId }),
        [SECOND_METHODS.recoveryCode]: () => ({ code: `${typed || ''}`.trim() }),
        [SECOND_METHODS.password]: () => ({ password: typed }),
      };
      const required = {
        [SECOND_METHODS.recoveryCode]: { key: 'recoveryRequired', isMissing: !`${typed || ''}`.trim() },
        [SECOND_METHODS.password]: { key: 'passwordRequired', isMissing: !typed },
      };
      const rule = required[second.method] || { key: 'codeRequired', isMissing: `${typed || ''}`.length !== CODE_LENGTH };

      if (!proofs[second.method]) {
        return null;
      }

      if (rule.isMissing) {
        setError({ key: rule.key, where: 'code' });
        return null;
      }

      return proveOnce(`${second.ticket}:${second.method}:${typed}`, () =>
        standard().signInSecondFactor({ ticket: second.ticket, method: second.method, ...proofs[second.method]() }),
      );
    },
    [second, proveOnce, standard],
  );

  const confirmSecondPasskey = useCallback(
    () =>
      run('passkey', async () => {
        const proof = await askPasskey();

        if (!proof) {
          return null;
        }

        return settle(await standard().signInSecondFactor({ ticket: second.ticket, method: SECOND_METHODS.passkey, ...proof }), {
          where: 'form',
          wrongKey: 'passkeyUnavailable',
        });
      }),
    [run, askPasskey, settle, standard, second],
  );

  const backToMethods = useCallback(() => {
    approval.reset();
    setError(null);
    setView(methodsViewOf(options));
  }, [options, approval.reset]);

  const restart = useCallback(() => {
    approval.reset();
    setError(null);
    setChallengeId(null);
    setSecond({ ticket: null, methods: [], method: null, challengeId: null });
    setChosenSource(null);
    setView(ACCESS_VIEWS.identify);
  }, [approval.reset]);

  settleRef.current = settle;

  return {
    view,
    email,
    options,
    passwordSource,
    busy,
    isBusy: Boolean(busy),
    error,
    lock,
    resend,
    second,
    approval,
    clearError: useCallback(() => setError(null), []),
    actions: {
      identify,
      signInWithPassword,
      choosePasswordSource,
      signInWithPasskey,
      sendCode,
      verifyCode,
      resendCode,
      continueWithProvider,
      chooseSecondMethod,
      verifySecond,
      confirmSecondPasskey,
      requestApproval: () => approval.request(second.ticket),
      backToMethods,
      restart,
    },
  };
};

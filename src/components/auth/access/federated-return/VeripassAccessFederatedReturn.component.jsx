import React, { useEffect, useMemo, useRef, useState } from 'react';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import { AuthFederatedService } from '@services';
import { useAuth } from '@hooks/useAuth.hook';

import { RETURN_KINDS, readFederatedReturn, readLegacyReturnSession, secondMethodsOf } from '../shared/access-flow';
import { accessCopyOf } from '../shared/access.copy';
import { accessThemeOf } from '../shared/access-theme';
import {
  AccessHeading,
  AccessHint,
  AccessLink,
  AccessMark,
  AccessPrimaryButton,
  AccessSpinner,
  AccessStack,
  leaveTo,
} from '../shared/elements/VeripassAccessElements.component';
import { takeFederatedStart, takeFederatedBinding, keepFederatedSecondStep } from '../shared/federated-start';
import { VeripassAccessShell, hostLogoOf } from '../shared/shell/VeripassAccessShell.component';

const STATUSES = Object.freeze({ working: 'working', failed: 'failed', done: 'done' });

/**
 * Where the browser lands when it returns from an identity provider. It exchanges the one-use code
 * of the address for the result of the sign-in and hands it to the product. Nothing a provider, or
 * anybody else, wrote in the address is shown.
 *
 * @component
 * @param {Object} props
 * @param {Object} [props.ui] `logo`, `heroImage`, `theme`, `copy`, `signInUrl`.
 * @param {string} [props.locale='en']
 * @param {{ name?: string, logoSrc?: string, logoOnDarkSrc?: string }} [props.organization]
 * @param {string} [props.apiKey]
 * @param {string} [props.environment]
 * @param {string} [props.redirectUrl] Where the product goes once the person is in.
 * @param {string} [props.signInUrl] Where "try again" goes.
 * @param {boolean} [props.strict=false] Refuses a return this browser did not start. Off by default while hosts adopt the access screens.
 * @param {React.ReactNode} [props.loadingComponent] Replaces the waiting screen.
 * @param {function(string, Event): void} [props.onNavigate] Called with `sign-in` instead of following the link.
 * @param {function(string, Object): void} [props.onDecision] `allow`, `needs_organization_join` or `needs_app_registration`, with the result. The product then owns the routing.
 * @param {function(Object): void} [props.onSuccess]
 * @param {function(Error): void} [props.onError]
 */
export const VeripassAccessFederatedReturn = ({
  ui = null,
  locale = 'en',
  organization = null,
  apiKey = '',
  environment = undefined,
  redirectUrl = '',
  signInUrl = '',
  strict = false,
  loadingComponent = null,
  heroImage = null,
  onNavigate = null,
  onDecision = null,
  onSuccess = null,
  onError = null,
}) => {
  const authProvider = useAuth();
  const copy = useMemo(() => accessCopyOf({ locale, copy: ui?.copy }), [locale, ui?.copy]);
  const colors = useMemo(() => accessThemeOf(ui?.theme), [ui?.theme]);
  const [status, setStatus] = useState(STATUSES.working);
  const hasStarted = useRef(false);
  const headingRef = useRef(null);

  useEffect(() => {
    if (hasStarted.current) {
      return;
    }

    hasStarted.current = true;

    const fail = (reason) => {
      setStatus(STATUSES.failed);

      if (onError) {
        onError(new Error(reason));
      }
    };

    const finish = (result, decisionOfAddress, pathOfAddress) => {
      const decision = result.authorization?.decision || decisionOfAddress || (result.token ? 'allow' : 'unknown');

      authProvider.login({ user: result, redirectUrl: onDecision ? '' : pathOfAddress || redirectUrl });
      setStatus(STATUSES.done);

      if (onDecision) {
        onDecision(decision, result);
      }

      if (onSuccess) {
        onSuccess(result);
      }
    };

    const work = async () => {
      const read = readFederatedReturn(window.location.search);
      const wasStartedHere = takeFederatedStart();
      const bindingVerifier = takeFederatedBinding();

      if (read.kind === RETURN_KINDS.denied) {
        return fail('denied');
      }

      if (read.kind === RETURN_KINDS.empty) {
        return fail('empty');
      }

      if (!wasStartedHere && strict) {
        return fail('not-started-here');
      }

      if (!wasStartedHere) {
        console.warn('[veripass] A sign-in returned from a provider that this browser did not start. `strict` refuses it.');
      }

      if (read.kind === RETURN_KINDS.legacy) {
        const session = readLegacyReturnSession(read);

        return session ? finish(session, read.decision, read.redirect) : fail('unreadable');
      }

      const answer = await new AuthFederatedService({ apiKey, settings: { environment } }).exchange({
        code: read.code,
        binding_verifier: bindingVerifier || undefined,
      });

      if (!answer?.success || !answer.result) {
        return fail('exchange');
      }

      // The organization asks to verify and the provider asked one factor: the sign-in screen asks
      // for the second step with the ticket of this sign-in.
      if (answer.result.second_factor?.ticket) {
        keepFederatedSecondStep({
          ticket: answer.result.second_factor.ticket,
          methods: secondMethodsOf(answer.result.second_factor.methods),
        });
        setStatus(STATUSES.done);

        return onNavigate ? onNavigate('sign-in') : window.location.assign(ui?.signInUrl || signInUrl || '/');
      }

      return finish(answer.result, read.decision, read.redirect);
    };

    work().catch(() => fail('failed'));
  }, []);

  useEffect(() => {
    if (status === STATUSES.failed) {
      headingRef.current?.focus();
    }
  }, [status]);

  if (status === STATUSES.done) {
    return null;
  }

  if (status === STATUSES.working && loadingComponent) {
    return loadingComponent;
  }

  const finalSignInUrl = ui?.signInUrl || signInUrl || '#';

  return (
    <VeripassAccessShell
      heroImage={heroImage || ui?.heroImage}
      logo={hostLogoOf({ organization, ui })}
      theme={ui?.theme}
      locale={locale}
      copy={ui?.copy}
    >
      {status === STATUSES.working ? (
        <AccessStack gap={20}>
          <AccessSpinner label={copy.common.loading} colors={colors} />
          <AccessHeading title={copy.federatedReturn.title} lead={copy.federatedReturn.lead} colors={colors} />
        </AccessStack>
      ) : (
        <AccessStack gap={20}>
          <AccessMark tone="error" glyph={ErrorOutlineIcon} />
          <AccessHeading
            title={copy.federatedReturn.failedTitle}
            lead={copy.federatedReturn.failedLead}
            colors={colors}
            headingRef={headingRef}
          />
          <AccessPrimaryButton
            colors={colors}
            component="a"
            href={finalSignInUrl}
            onClick={leaveTo({ target: 'sign-in', onNavigate })}
          >
            {copy.federatedReturn.retry}
          </AccessPrimaryButton>
          <AccessHint colors={colors} align="center">
            <AccessLink colors={colors} href={finalSignInUrl} onClick={leaveTo({ target: 'sign-in', onNavigate })}>
              {copy.federatedReturn.otherWay}
            </AccessLink>
          </AccessHint>
        </AccessStack>
      )}
    </VeripassAccessShell>
  );
};

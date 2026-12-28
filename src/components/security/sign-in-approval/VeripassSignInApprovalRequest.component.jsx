import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Box, Dialog } from '@mui/material';
import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined';
import FingerprintOutlinedIcon from '@mui/icons-material/FingerprintOutlined';
import MailOutlineOutlinedIcon from '@mui/icons-material/MailOutlineOutlined';
import PasswordOutlinedIcon from '@mui/icons-material/PasswordOutlined';
import PhoneIphoneOutlinedIcon from '@mui/icons-material/PhoneIphoneOutlined';
import PhonelinkLockOutlinedIcon from '@mui/icons-material/PhonelinkLockOutlined';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import SmsOutlinedIcon from '@mui/icons-material/SmsOutlined';

import { SignInApprovalService } from '@services';
import { fill } from '@components/auth/access/shared/access.copy';
import { formatCountdown } from '@components/auth/access/shared/access-flow';
import { accessThemeOf, floatingPaperOf } from '@components/auth/access/shared/access-theme';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { VeripassSecurityProof } from '@components/security/account/proof/VeripassSecurityProof.component';
import { loadProofMethodsOf, useSecurityProof } from '@components/security/account/proof/useSecurityProof.hook';
import { PROOF_METHODS, countryOf } from '@components/security/account/shared/security-flow';
import { useSecurityLook } from '@components/security/account/shared/useSecurityBase.hook';
import { useSecurityServices } from '@components/security/account/shared/useSecurityServices.hook';
import { SecurityButton } from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { PeopleFacts } from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import { approvalProofOf, approveCopyOf, requestDeviceOf, requestFactsOf } from './sign-in-approval-flow';
import { signInApprovalCopyOf } from './sign-in-approval.copy';
import { APPROVAL_REQUEST_STATES, useSignInApprovalRequests } from './useSignInApprovalRequests.hook';

export { requestDeviceOf };

const TONES = {
  done: { background: 'var(--veripass-ui-done-bg, #ecfdf3)', foreground: 'var(--veripass-ui-done-fg, #067647)' },
  error: { background: 'var(--veripass-ui-error-bg, #fef3f2)', foreground: 'var(--veripass-ui-error-fg, #b42318)' },
  info: { background: 'var(--veripass-ui-info-bg, #eef2ff)', foreground: 'var(--veripass-ui-info-fg, #101c42)' },
  warn: { background: 'var(--veripass-ui-warn-bg, #fffaeb)', foreground: 'var(--veripass-ui-warn-fg, #b54708)' },
};

const PROOF_ICONS = Object.freeze({
  [PROOF_METHODS.passkey]: FingerprintOutlinedIcon,
  [PROOF_METHODS.authenticator]: PhonelinkLockOutlinedIcon,
  [PROOF_METHODS.emailCode]: MailOutlineOutlinedIcon,
  [PROOF_METHODS.phoneCode]: SmsOutlinedIcon,
  [PROOF_METHODS.password]: PasswordOutlinedIcon,
  [PROOF_METHODS.directory]: PasswordOutlinedIcon,
});

/**
 * The way approving will ask the person to prove it is them, read when a request opens: the button says it
 * and the proof asks exactly that one. `null` while it is read, or when it could not be.
 */
function useApprovalProof({ services, isEnabled }) {
  const [proof, setProof] = useState(null);

  useEffect(() => {
    if (!isEnabled) {
      return undefined;
    }

    let isCurrent = true;

    loadProofMethodsOf(services).then((read) => {
      if (isCurrent) {
        setProof(read.ok ? approvalProofOf(read.items) : null);
      }
    });

    return () => {
      isCurrent = false;
    };
  }, [services, isEnabled]);

  return proof;
}

const Mark = ({ icon: Icon, tone }) => (
  <Box
    component="span"
    aria-hidden="true"
    className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
    sx={{ width: 48, height: 48, borderRadius: '12px', backgroundColor: TONES[tone].background, color: TONES[tone].foreground }}
  >
    <Icon sx={{ fontSize: 24 }} />
  </Box>
);

const Title = ({ children, colors }) => (
  <Box
    component="h2"
    sx={{ margin: 0, fontSize: 20, lineHeight: '26px', fontWeight: 700, color: colors.ink, textAlign: 'center' }}
  >
    {children}
  </Box>
);

const Small = ({ children, colors, align = 'center' }) => (
  <Box component="p" sx={{ margin: 0, fontSize: 13, lineHeight: '18px', color: colors.soft, textAlign: align }}>
    {children}
  </Box>
);

const Result = ({ icon, tone, title, text, colors, children = null }) => (
  <Box
    className="veripass-d-flex veripass-flex-column veripass-align-items-center"
    sx={{ gap: '12px', padding: '28px', textAlign: 'center' }}
  >
    <Mark icon={icon} tone={tone} />
    <Title colors={colors}>{title}</Title>
    <Box component="p" sx={{ margin: 0, maxWidth: 290, fontSize: 14, lineHeight: '20px', color: colors.soft }}>
      {text}
    </Box>
    {children && (
      <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '8px', width: '100%' }}>
        {children}
      </Box>
    )}
  </Box>
);

/** The toast that tells of a request while veripass.me is open. It does not go away while the request lives. */
export const SignInApprovalToast = ({ request, copy, colors, onReview }) => (
  <Box
    role="alert"
    className="veripass veripass-d-flex veripass-align-items-center"
    sx={{
      position: 'fixed',
      left: 12,
      right: 12,
      top: 70,
      maxWidth: 520,
      marginInline: 'auto',
      gap: '10px',
      padding: '12px 14px',
      borderRadius: '12px',
      backgroundColor: colors.night || '#101c42',
      color: '#ffffff',
      fontSize: 14,
      lineHeight: '20px',
      boxShadow: '0 10px 28px rgba(16, 28, 66, 0.28)',
      zIndex: 1400,
    }}
  >
    <PhoneIphoneOutlinedIcon aria-hidden="true" sx={{ fontSize: 20 }} />
    <Box component="span" sx={{ flex: 1 }}>
      {request.requester?.user_agent ? fill(copy.toast, { device: requestDeviceOf(request, copy) }) : copy.toastUnknown}
    </Box>
    <Box
      component="button"
      type="button"
      onClick={onReview}
      sx={{
        border: 0,
        borderRadius: '8px',
        backgroundColor: '#ffffff',
        color: '#101c42',
        font: 'inherit',
        fontSize: 13.5,
        fontWeight: 700,
        padding: '8px 12px',
        cursor: 'pointer',
      }}
    >
      {copy.review}
    </Box>
  </Box>
);

/**
 * A sign-in request in veripass.me: where it comes from, three numbers (one is on the other screen),
 * approve with the proof its button names (`proof`, from `approvalProofOf`) or «It is not me», and what
 * happened after.
 */
export const SignInApprovalCard = ({
  flow,
  copy,
  colors,
  locale,
  proof = null,
  onShowSessions,
  onReviewSecurity,
  onChangePassword,
}) => {
  const request = flow.open;
  const device = requestDeviceOf(request, copy);
  const country = countryOf(request?.requester?.country, locale);
  const application = [request?.application_name, request?.organization_name].filter(Boolean).join(', ');
  const approval = approveCopyOf(copy, proof);
  const ProofIcon = PROOF_ICONS[proof?.method] || ShieldOutlinedIcon;
  const isSending = flow.state === APPROVAL_REQUEST_STATES.sending;
  const action = (label, onClick, kind = 'plain') =>
    onClick && (
      <SecurityButton key={label} kind={kind} colors={colors} onClick={onClick} sx={{ width: '100%' }}>
        {label}
      </SecurityButton>
    );

  const results = {
    [APPROVAL_REQUEST_STATES.approved]: () => (
      <Result
        icon={CheckCircleOutlineIcon}
        tone="done"
        title={copy.approvedTitle}
        text={fill(copy.approvedText, { device, application })}
        colors={colors}
      >
        {action(copy.showSessions, onShowSessions)}
      </Result>
    ),
    [APPROVAL_REQUEST_STATES.wrongNumber]: () => (
      <Result icon={BlockOutlinedIcon} tone="error" title={copy.wrongTitle} text={copy.wrongText} colors={colors}>
        {action(copy.reviewSecurity, onReviewSecurity)}
      </Result>
    ),
    [APPROVAL_REQUEST_STATES.denied]: () => (
      <Result
        icon={ShieldOutlinedIcon}
        tone="info"
        title={copy.deniedTitle}
        text={country ? fill(copy.deniedText, { device, country }) : fill(copy.deniedTextNoCountry, { device })}
        colors={colors}
      >
        {action(copy.changePassword, onChangePassword, 'main')}
        {action(copy.reviewSecurity, onReviewSecurity)}
      </Result>
    ),
    [APPROVAL_REQUEST_STATES.expired]: () => (
      <Result icon={ScheduleOutlinedIcon} tone="warn" title={copy.expiredTitle} text={copy.expiredText} colors={colors} />
    ),
    [APPROVAL_REQUEST_STATES.answered]: () => (
      <Result icon={CheckCircleOutlineIcon} tone="info" title={copy.answeredTitle} text={copy.answeredText} colors={colors} />
    ),
  };

  if (results[flow.state]) {
    return results[flow.state]();
  }

  const hasChosen = Boolean(flow.chosen);

  return (
    <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '16px', padding: '20px' }}>
      <Box className="veripass-d-flex veripass-flex-column veripass-align-items-center" sx={{ gap: '10px' }}>
        <Mark icon={PhoneIphoneOutlinedIcon} tone="info" />
        <Title colors={colors}>{copy.title}</Title>
      </Box>
      <PeopleFacts colors={colors} emptyText="" facts={requestFactsOf({ request, copy, locale })} />
      <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '10px' }}>
        <Small colors={colors}>{copy.tapNumber}</Small>
        <Box role="group" aria-label={copy.numbers} className="veripass-d-flex" sx={{ gap: '10px' }}>
          {(request.choices || []).map((value) => {
            const isOn = String(value) === flow.chosen;

            return (
              <Box
                key={value}
                component="button"
                type="button"
                aria-pressed={isOn}
                disabled={isSending}
                onClick={() => flow.choose(String(value))}
                sx={{
                  flex: 1,
                  height: 72,
                  borderRadius: '12px',
                  border: isOn ? 0 : `1px solid ${colors.line || colors.hair}`,
                  backgroundColor: isOn ? colors.accent : colors.surface,
                  color: isOn ? colors.accentForeground : colors.ink,
                  font: 'inherit',
                  fontSize: 30,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {value}
              </Box>
            );
          })}
        </Box>
      </Box>
      {flow.failure && <AccessNotice tone="error">{copy.failed}</AccessNotice>}
      {hasChosen ? (
        <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '8px' }}>
          <SecurityButton
            kind="main"
            colors={colors}
            isBusy={isSending}
            onClick={flow.approve}
            lead={<ProofIcon sx={{ fontSize: 20 }} />}
            sx={{ width: '100%' }}
          >
            {approval.label}
          </SecurityButton>
          <Small colors={colors}>{approval.hint}</Small>
        </Box>
      ) : (
        <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '6px' }}>
          <Box sx={{ height: 4, borderRadius: '2px', backgroundColor: colors.hair, overflow: 'hidden' }} aria-hidden="true">
            <Box
              sx={{ width: `${Math.round((flow.secondsLeft / 120) * 100)}%`, height: '100%', backgroundColor: colors.accent }}
            />
          </Box>
          <Small colors={colors}>{fill(copy.expiresIn, { time: formatCountdown(flow.secondsLeft) })}</Small>
        </Box>
      )}
      <SecurityButton colors={colors} onClick={flow.deny} disabled={isSending} sx={{ width: '100%' }}>
        {copy.notMe}
      </SecurityButton>
      {!hasChosen && <Small colors={colors}>{copy.notMeHint}</Small>}
    </Box>
  );
};

/**
 * Approving a sign-in from veripass.me. Mount it once in veripass.me: it reads the requests waiting,
 * listens to the stream of the person, shows a toast while one lives and opens it in a dialog of a
 * fixed size. Approving asks for a proof given for that request, by the way its button names (a passkey
 * this phone can use, else the authenticator app, a code or the password); denying asks for a recent one.
 *
 * @param {Object} [props.service] A stand-in of `SignInApprovalService` (tests, stories).
 * @param {string} [props.approvalId] A request to open on arrival, such as the one a tapped notification
 *   names (`approvalIdOf(notification)`). Each id opens once; a decided or expired one says so.
 * @param {Function} [props.onDismiss] The dialog closed, so the host can forget the id it passed.
 * @param {Function} [props.onShowSessions] «See my sessions» after approving.
 * @param {Function} [props.onReviewSecurity] «Review my security».
 * @param {Function} [props.onChangePassword] «Change my password» after denying.
 */
export const VeripassSignInApprovalRequest = ({
  ui = null,
  locale = 'en',
  apiKey = '',
  environment = undefined,
  services = null,
  service = null,
  isEnabled = true,
  approvalId = null,
  onDismiss = null,
  onShowSessions = null,
  onReviewSecurity = null,
  onChangePassword = null,
}) => {
  const copy = useMemo(() => signInApprovalCopyOf({ locale, copy: ui?.copy }), [locale, ui?.copy]);
  const colors = useMemo(() => accessThemeOf(ui?.theme), [ui?.theme]);
  const security = useSecurityLook({ ui: ui?.securityCopy ? { ...ui, copy: ui.securityCopy } : { theme: ui?.theme }, locale });
  const resolved = useSecurityServices({ services, apiKey, environment });
  const proof = useSecurityProof({ services: resolved });
  const approvalService = useMemo(
    () =>
      service ||
      services?.signInApprovalService ||
      new SignInApprovalService({ apiKey, settings: environment ? { environment } : {} }),
    [service, services, apiKey, environment],
  );
  const [openId, setOpenId] = useState(null);
  const approvalProof = useApprovalProof({ services: resolved, isEnabled: Boolean(openId) });
  const { guardWith } = proof;
  const approveGuard = useCallback((action) => guardWith(action, approvalProof), [guardWith, approvalProof]);
  const flow = useSignInApprovalRequests({ service: approvalService, guard: proof.guard, approveGuard, isEnabled, approvalId });

  useEffect(() => {
    setOpenId(flow.open?.id || null);
  }, [flow.open?.id]);
  const dismiss = () => {
    flow.dismiss();
    onDismiss?.();
  };
  const then = (handler) =>
    handler &&
    (() => {
      dismiss();
      handler();
    });

  return (
    <>
      {flow.latest && !flow.open && (
        <SignInApprovalToast
          request={flow.latest}
          copy={copy}
          colors={colors}
          onReview={() => flow.openRequest(flow.latest.id)}
        />
      )}
      <Dialog
        open={Boolean(flow.open)}
        onClose={dismiss}
        PaperProps={{
          className: 'veripass',
          'aria-label': copy.dialog,
          sx: {
            width: 'min(420px, 94vw)',
            minHeight: 560,
            borderRadius: '16px',
            margin: '12px',
            fontFamily: 'inherit',
            position: 'relative',
            ...floatingPaperOf(colors),
          },
        }}
      >
        <Box
          component="button"
          type="button"
          aria-label={copy.close}
          onClick={dismiss}
          sx={{
            position: 'absolute',
            top: 10,
            right: 10,
            border: 0,
            background: 'transparent',
            color: colors.soft,
            cursor: 'pointer',
            padding: '6px',
            borderRadius: '8px',
          }}
        >
          <CloseOutlinedIcon sx={{ fontSize: 20 }} />
        </Box>
        {flow.open && (
          <SignInApprovalCard
            flow={flow}
            copy={copy}
            colors={colors}
            locale={locale}
            proof={approvalProof}
            onShowSessions={then(onShowSessions)}
            onReviewSecurity={then(onReviewSecurity)}
            onChangePassword={then(onChangePassword)}
          />
        )}
      </Dialog>
      <VeripassSecurityProof proof={proof.dialog} copy={security.copy} colors={colors} />
    </>
  );
};

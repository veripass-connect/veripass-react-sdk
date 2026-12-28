import React, { useMemo, useRef } from 'react';
import { expect, fn, userEvent } from '@storybook/test';
import { VeripassSignInApprovalWait } from '@components/auth/access/sign-in/approval/VeripassSignInApprovalWait.component';
import { APPROVAL_WAIT_STATES } from '@components/auth/access/sign-in/approval/useSignInApprovalWait.hook';
import { accessCopyOf } from '@components/auth/access/shared/access.copy';
import { accessThemeOf } from '@components/auth/access/shared/access-theme';
import { VeripassSignInApprovalRequest } from '@components/security/sign-in-approval/VeripassSignInApprovalRequest.component';
import { SIGN_IN_APPROVAL_PHONE_EVENTS } from '@services';

import { pasteCode, securityDecorator } from '../security/account/security-story.helpers';
import { securityServicesOf } from '../security/account/security-service.fixture';
import { NARROW, WIDE, atWidth, click, dialogOf, pageOf, see } from './vault-story.helpers';

const RIGHT = 47;
const ok = (result) => ({ success: true, status: 200, result });
const proofNeeded = () => ({ success: false, status: 401, result: null, transport: { stepUp: { maxAgeSeconds: 300 } } });
const CHROME_ON_WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0';

/* The sign-in screen that waits */

const Wait = ({ status, locale = 'es', ...props }) => {
  const copy = useMemo(() => accessCopyOf({ locale }), [locale]);
  const colors = useMemo(() => accessThemeOf(), []);
  const headingRef = useRef(null);

  return (
    <div
      className="veripass"
      style={{
        maxWidth: 420,
        margin: '40px auto',
        padding: 24,
        background: 'var(--veripass-ui-bg-surface, #ffffff)',
        borderRadius: 16,
      }}
    >
      <VeripassSignInApprovalWait
        approval={{ status, number: String(RIGHT), secondsLeft: 112, total: 120 }}
        email="laura.gomez@acme.co"
        copy={copy}
        colors={colors}
        headingRef={headingRef}
        hasOtherMethods
        {...props}
      />
    </div>
  );
};

export default {
  title: 'Vault/SignInApproval',
  parameters: { layout: 'fullscreen', width: WIDE },
  decorators: [securityDecorator],
};

const waitStory = (status, check) => ({
  render: (args) => (
    <Wait status={status} onAgain={args.onAgain} onOtherMethod={args.onOtherMethod} onChangeEmail={args.onChangeEmail} />
  ),
  args: { onAgain: fn(), onOtherMethod: fn(), onChangeEmail: fn() },
  play: async ({ canvasElement, args }) => check(pageOf(canvasElement), args),
});

const waiting = waitStory(APPROVAL_WAIT_STATES.waiting, async (page, args) => {
  await see(page, 'Aprueba en tu celular');
  await expect(page.getByRole('img', { name: `Número ${RIGHT}` })).toBeVisible();
  await see(page, 'Esperando tu respuesta. Vence en 1:52');
  await userEvent.click(page.getByText('Usar otro método'));
  await expect(args.onOtherMethod).toHaveBeenCalled();
});
export const WaitScreen = atWidth(waiting, WIDE);
export const WaitScreenPhone = atWidth(waiting, NARROW);

const denied = waitStory(APPROVAL_WAIT_STATES.denied, async (page, args) => {
  await see(page, 'No se aprobó');
  await see(page, 'No entraste. Si fuiste tú, vuelve a pedir la aprobación o usa otro método.');
  await click(page, 'Pedir otra aprobación');
  await expect(args.onAgain).toHaveBeenCalled();
});
export const WaitDenied = atWidth(denied, WIDE);
export const WaitDeniedPhone = atWidth(denied, NARROW);

const expired = waitStory(APPROVAL_WAIT_STATES.expired, async (page) => {
  await see(page, 'La solicitud venció');
  await see(page, 'Pasaron 2 minutos sin respuesta en veripass.me.');
});
export const WaitExpired = atWidth(expired, WIDE);
export const WaitExpiredPhone = atWidth(expired, NARROW);

/* veripass.me: the request on the phone */

const requestOf = (seconds = 100, { country = 'CO', applicationName = 'Portal de Veripass' } = {}) => ({
  id: 'sap-0001',
  choices: [12, RIGHT, 85],
  expires_at: new Date(Date.now() + seconds * 1000).toISOString(),
  application_name: applicationName,
  organization_name: 'Acme S.A.S.',
  requester: { user_agent: CHROME_ON_WINDOWS, country },
});

/**
 * The approval service of veripass.me over one request, as the server answers: approving asks for a proof
 * given after the request arrived (`proofs.since`), and a wrong number cancels it.
 */
const phoneServiceOf = ({ seconds = 100, isLive = false, byId = null, request = {} } = {}, proofs) => ({
  get: async ({ queryselector, search } = {}) => {
    if (queryselector !== 'id') {
      return ok({ items: isLive || byId ? [] : [requestOf(seconds, request)] });
    }

    if (byId === 'missing' || search !== 'sap-0001') {
      return { success: false, status: 404, result: null };
    }

    return ok({ ...requestOf(seconds, request), status: { name: byId } });
  },
  watchRequests: ({ signal, onEvent }) =>
    new Promise((resolve) => {
      if (isLive) {
        setTimeout(() => onEvent({ name: SIGN_IN_APPROVAL_PHONE_EVENTS.requested, data: requestOf(seconds, request) }), 300);
      }

      signal.addEventListener('abort', () => resolve({ success: true }));
    }),
  decide: async ({ decision, number }) => {
    if (decision === 'deny') {
      return ok({ id: 'sap-0001', status: 'denied' });
    }

    if (!proofs.methods.length) {
      return proofNeeded();
    }

    return number === RIGHT ? ok({ id: 'sap-0001', status: 'approved' }) : { success: false, status: 400, result: null };
  },
});

/** The security services of the phone, recording each proof given while the request is open. */
const phoneSecurityOf = (account, proofs) => {
  const services = securityServicesOf({ account, isProofFresh: true });
  const { stepUp } = services.sessionService;

  services.sessionService.stepUp = async (params) => {
    const answer = await stepUp(params);

    if (answer?.success) {
      proofs.methods.push(params.method);
    }

    return answer;
  };

  return services;
};

const Phone = ({ scenario, account = 'full', proofs: shown = null, ...args }) => {
  const proofs = useMemo(() => shown || { methods: [] }, [shown]);
  const service = useMemo(() => phoneServiceOf(scenario, proofs), [scenario, proofs]);
  const services = useMemo(() => phoneSecurityOf(account, proofs), [account, proofs]);

  return (
    <div style={{ minHeight: 700 }}>
      <VeripassSignInApprovalRequest locale="es" service={service} services={services} {...args} />
    </div>
  );
};

const phoneStory = (scenario, check, { account = 'full' } = {}) => {
  const proofs = { methods: [] };

  return {
    render: (args) => <Phone scenario={scenario} account={account} proofs={proofs} {...args} />,
    args: { onShowSessions: fn(), onReviewSecurity: fn(), onChangePassword: fn() },
    play: async ({ canvasElement, args }) => {
      proofs.methods.length = 0;
      await check(pageOf(canvasElement), args, proofs);
    },
  };
};

const openRequest = async (page) => {
  await see(page, 'Alguien intenta entrar con tu cuenta desde Chrome en Windows.');
  await click(page, 'Revisar');

  return dialogOf(page, 'Solicitud de inicio de sesión');
};

const toast = phoneStory({ isLive: true }, async (page) => {
  await see(page, 'Alguien intenta entrar con tu cuenta desde Chrome en Windows.');
  await expect(page.getByRole('button', { name: 'Revisar' })).toBeVisible();
});
export const Toast = atWidth(toast, WIDE);
export const ToastPhone = atWidth(toast, NARROW);

const request = phoneStory({}, async (page) => {
  const dialog = await openRequest(page);

  await see(dialog, '¿Eres tú quien está entrando?');
  await see(dialog, 'Portal de Veripass, Acme S.A.S.');
  await see(dialog, 'Colombia');
  await expect(dialog.getAllByRole('button', { pressed: false }).length).toBe(3);
  await expect(dialog.queryByText(/\d+\.\d+\.\d+\.\d+/)).toBeNull();
});
export const Request = atWidth(request, WIDE);
export const RequestPhone = atWidth(request, NARROW);

const chosen = phoneStory({}, async (page) => {
  const dialog = await openRequest(page);

  await userEvent.click(dialog.getByRole('button', { name: String(RIGHT) }));
  await see(dialog, 'Confirma con tu huella, tu rostro o el PIN de este celular.');
  await expect(dialog.getByRole('button', { name: String(RIGHT) })).toHaveAttribute('aria-pressed', 'true');
});
export const Chosen = atWidth(chosen, WIDE);
export const ChosenPhone = atWidth(chosen, NARROW);

const approved = phoneStory({}, async (page, args, proofs) => {
  const dialog = await openRequest(page);

  await userEvent.click(dialog.getByRole('button', { name: String(RIGHT) }));
  await click(dialog, 'Aprobar con passkey');
  await see(dialog, 'Aprobado');
  await expect(proofs.methods).toEqual(['passkey']);
  await click(dialog, 'Ver mis sesiones');
  await expect(args.onShowSessions).toHaveBeenCalled();
});
export const Approved = atWidth(approved, WIDE);
export const ApprovedPhone = atWidth(approved, NARROW);

/* A person with no passkey: the button says the authenticator app, and that is what it asks */
const approvedWithAuthenticator = phoneStory(
  {},
  async (page, args, proofs) => {
    const dialog = await openRequest(page);

    await userEvent.click(dialog.getByRole('button', { name: String(RIGHT) }));
    await see(dialog, 'Confirma con el código de 6 dígitos de tu aplicación autenticadora.');
    await expect(dialog.queryByText('Aprobar con passkey')).toBeNull();
    await click(dialog, 'Aprobar con aplicación autenticadora');

    const proof = await dialogOf(page, 'Confirma que eres tú');

    await see(proof, 'Escribe el código de 6 dígitos de tu aplicación autenticadora.');
    await expect(proof.queryByText('Usar mi passkey')).toBeNull();
    await pasteCode(proof);
    await click(proof, 'Confirmar');
    await see(dialog, 'Aprobado');
    await expect(proofs.methods).toEqual(['authenticator']);
  },
  { account: 'requiredWithOne' },
);
export const ApprovedWithAuthenticator = atWidth(approvedWithAuthenticator, WIDE);
export const ApprovedWithAuthenticatorPhone = atWidth(approvedWithAuthenticator, NARROW);

/* The server did not know the country: the card leaves «Desde» out instead of showing it empty */
const withoutCountry = phoneStory({ request: { country: null } }, async (page) => {
  const dialog = await openRequest(page);

  await see(dialog, 'Dónde');
  await see(dialog, 'Portal de Veripass, Acme S.A.S.');
  await expect(dialog.queryByText('Desde')).toBeNull();
});
export const RequestWithoutCountry = atWidth(withoutCountry, WIDE);
export const RequestWithoutCountryPhone = atWidth(withoutCountry, NARROW);

/* The application has no display name in the registry: «Entrando a» names the organization only, never a slug */
const withoutProductName = phoneStory({ request: { applicationName: null } }, async (page) => {
  const dialog = await openRequest(page);

  await see(dialog, 'Entrando a');
  await see(dialog, 'Acme S.A.S.');
  await expect(dialog.queryByText(/webapp|Portal de Veripass/)).toBeNull();
});
export const RequestWithoutProductName = atWidth(withoutProductName, WIDE);
export const RequestWithoutProductNamePhone = atWidth(withoutProductName, NARROW);

const wrongNumber = phoneStory({}, async (page) => {
  const dialog = await openRequest(page);

  await userEvent.click(dialog.getByRole('button', { name: '12' }));
  await click(dialog, 'Aprobar con passkey');
  await see(dialog, 'Ese no era el número');
});
export const WrongNumber = atWidth(wrongNumber, WIDE);
export const WrongNumberPhone = atWidth(wrongNumber, NARROW);

const deniedOnPhone = phoneStory({}, async (page) => {
  const dialog = await openRequest(page);

  await click(dialog, 'No soy yo');
  await see(dialog, 'Nadie entró');
  await see(dialog, /Negaste el inicio de sesión desde Chrome en Windows, en Colombia/);
});
export const Denied = atWidth(deniedOnPhone, WIDE);
export const DeniedPhone = atWidth(deniedOnPhone, NARROW);

const expiredOnPhone = phoneStory({ seconds: 3 }, async (page) => {
  const dialog = await openRequest(page);

  await see(dialog, 'Esta solicitud venció');
});
export const Expired = atWidth(expiredOnPhone, WIDE);
export const ExpiredPhone = atWidth(expiredOnPhone, NARROW);

/* veripass.me opened from a notification: the request it names opens without the toast */

const fromNotification = (byId, check) => ({
  render: (args) => <Phone scenario={{ byId }} approvalId="sap-0001" {...args} />,
  args: { onDismiss: fn() },
  play: async ({ canvasElement, args }) => check(pageOf(canvasElement), args),
});

export const FromNotification = atWidth(
  fromNotification('pending', async (page, args) => {
    const dialog = await dialogOf(page, 'Solicitud de inicio de sesión');

    await see(dialog, '¿Eres tú quien está entrando?');
    await expect(dialog.getAllByRole('button', { pressed: false }).length).toBe(3);
    await click(dialog, 'Cerrar');
    await expect(args.onDismiss).toHaveBeenCalled();
  }),
  NARROW,
);

export const FromNotificationAnswered = atWidth(
  fromNotification('approved', async (page) => {
    const dialog = await dialogOf(page, 'Solicitud de inicio de sesión');

    await see(dialog, 'Ya se respondió');
  }),
  NARROW,
);

export const FromNotificationMissing = atWidth(
  fromNotification('missing', async (page) => {
    const dialog = await dialogOf(page, 'Solicitud de inicio de sesión');

    await see(dialog, 'Ya se respondió');
  }),
  NARROW,
);

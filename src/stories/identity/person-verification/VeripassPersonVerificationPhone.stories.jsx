import { expect, fn } from '@storybook/test';
import { VeripassPersonVerificationPhone } from '@components/identity/person-verification/handoff/VeripassPersonVerificationPhone.component';

import { LINK_TOKEN } from './person-verification-service.fixture';
import {
  NARROW,
  PHONE_VIEWPORT,
  accept,
  click,
  pageOf,
  poseOf,
  see,
  seeHeading,
  verificationDecorator,
  withVerification,
} from './person-verification-story.helpers';

/**
 * The page a person opens on their phone, as the boards `Telefono-ver-*` draw it. A host mounts it
 * on the route it hands as `continueUrl`; it reads the link from the fragment of the address. Here
 * the link comes as a prop, so the story does not touch the address of the page.
 */
export default {
  title: 'Identity/person-verification/VeripassPersonVerificationPhone',
  component: VeripassPersonVerificationPhone,
  parameters: { layout: 'fullscreen', width: NARROW, padding: 0, viewport: PHONE_VIEWPORT },
  args: { locale: 'es', token: LINK_TOKEN, holdMilliseconds: 200, onEvent: fn() },
  render: withVerification(VeripassPersonVerificationPhone),
  decorators: [verificationDecorator],
};

const FACE_CONSENT = /^Acepto que Veripass guarde una plantilla cifrada de mi rostro/;

/* Telefono-ver-continuar and Telefono-ver-estado */

export const Welcome = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await seeHeading(page, 'Continúa tu verificación');
    await see(page, 'Laura Rojas empezó en otro dispositivo');
    await see(page, 'Completos');
    await see(page, 'Leído');
    await see(page, 'Lo registras aquí');
    await see(page, /^Este enlace sirve solo para este paso y una sola vez/);
    await expect(await page.findByRole('button', { name: 'Registrar mi rostro' })).toBeEnabled();
  },
};

export const WelcomeInEnglish = {
  args: { locale: 'en' },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await seeHeading(page, 'Continue your verification');
  },
};

/* Telefono-ver-rostro */

export const Face = {
  args: { poseDetector: poseOf({ right: { progress: 0.4 } }) },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Registrar mi rostro');
    await seeHeading(page, 'Registra tu rostro');
    await see(page, 'Paso 3 de 4');
    await accept(page, FACE_CONSENT);
    await click(page, 'Empezar');
    await see(page, 'Gira hacia tu derecha');
  },
};

export const FaceEnrolled = {
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Registrar mi rostro');
    await accept(page, FACE_CONSENT);
    await click(page, 'Empezar');
    await seeHeading(page, 'Rostro registrado');
    await see(page, 'Vuelve al dispositivo donde empezaste. Esa pantalla sigue sola.');
    await expect(args.onEvent.mock.calls.map(([event]) => event.action)).toContain('person-verification::face-enrolled');
    await expect(JSON.stringify(args.onEvent.mock.calls)).not.toContain(LINK_TOKEN);
  },
};

export const FaceFailed = {
  parameters: { verification: { face: ['quality', 'passed'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Registrar mi rostro');
    await accept(page, FACE_CONSENT);
    await click(page, 'Empezar');
    await see(page, 'La imagen salió oscura o borrosa');
    await click(page, 'Intentar de nuevo');
    await seeHeading(page, 'Rostro registrado');
  },
};

export const FaceCameraBlocked = {
  parameters: { devices: { camera: 'denied' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Registrar mi rostro');
    await accept(page, FACE_CONSENT);
    await click(page, 'Empezar');
    await seeHeading(page, 'No tenemos permiso para usar la cámara');
    await expect(page.queryByRole('button', { name: 'Crear enlace' })).toBeNull();
  },
};

/* Telefono-ver-enlace-vencido */

export const LinkGone = {
  parameters: { verification: { phone: 'gone' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await seeHeading(page, 'Este enlace ya no sirve');
    await see(page, 'Venció o ya se usó');
    await see(page, 'Vuelve al dispositivo donde empezaste y crea un enlace nuevo.');
    await expect(page.queryByRole('button')).toBeNull();
  },
};

export const LinkThatIsNotOne = {
  args: { token: 'not-a-link' },
  play: async ({ canvasElement }) => {
    await seeHeading(pageOf(canvasElement), 'Este enlace ya no sirve');
  },
};

export const LinkCouldNotOpen = {
  parameters: { verification: { phone: 'failed' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await seeHeading(page, 'No pudimos abrir el enlace');
    await see(page, 'Revisa tu conexión y ábrelo de nuevo desde el código.');
    await expect(await page.findByRole('button', { name: 'Intentar de nuevo' })).toBeEnabled();
  },
};

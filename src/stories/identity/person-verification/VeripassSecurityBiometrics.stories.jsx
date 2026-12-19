import { expect, fn, waitFor } from '@storybook/test';
import { VeripassAccountSecurity } from '@components/security/account/VeripassAccountSecurity.component';
import { VeripassSecurityBiometrics } from '@components/security/account/biometrics/VeripassSecurityBiometrics.component';

import {
  SETTLE,
  accept,
  click,
  dialogOf,
  narrow,
  pageOf,
  pasteCode,
  see,
  seeHeading,
  verificationDecorator,
  withVerification,
} from './person-verification-story.helpers';

/** The group "Rostro y voz" of the security of an account, as the boards `Seg-rostro-voz` and `Seg-borrar-rostro` draw it. */
export default {
  title: 'Identity/person-verification/VeripassSecurityBiometrics',
  component: VeripassSecurityBiometrics,
  parameters: { layout: 'fullscreen', width: 760 },
  args: { locale: 'es', holdMilliseconds: 200, onChanged: fn() },
  render: withVerification(VeripassSecurityBiometrics),
  decorators: [verificationDecorator],
};

const ENROLLED = { stage: 'sent', enrolled: ['face', 'voice'] };

/* Seg-rostro-voz */

export const NothingEnrolled = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await seeHeading(page, 'Rostro y voz');
    await see(page, 'Sin registrar');
    await see(page, 'Sin registrar. Es una señal adicional, nunca la única');
    await expect(await page.findByRole('button', { name: 'Registrar tu rostro' })).toBeEnabled();
    await expect(await page.findByRole('button', { name: 'Registrar tu voz' })).toBeEnabled();
  },
};

export const Enrolled = {
  parameters: { verification: ENROLLED },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await see(page, 'Registrado el 18 de diciembre de 2026');
    await see(page, 'Registrada el 18 de diciembre de 2026');
    await click(page, 'Administrar: Rostro');
    await see(page, 'Plantilla cifrada de tu rostro');
    await see(page, 'Si la borras, tu cuenta deja de estar verificada hasta que la registres otra vez.');
    await expect(await page.findByRole('button', { name: 'Borrar la plantilla de tu rostro' })).toBeEnabled();
  },
};

export const EnrolledOnAPhone = {
  parameters: narrow({ verification: ENROLLED }),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Administrar: Voz');
    await see(page, 'Plantilla cifrada de tu voz');
  },
};

export const NotOfferedHere = {
  parameters: { verification: { isOffered: false } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await new Promise((resolve) => setTimeout(resolve, 600));
    await expect(page.queryByText('Rostro y voz')).toBeNull();
  },
};

export const ListCouldNotLoad = {
  parameters: { verification: { failing: ['enrolled'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await seeHeading(page, 'Rostro y voz');
    await see(page, 'No pudimos cargar esto. Inténtalo de nuevo.');
    await expect(page.getByRole('button', { name: 'Intentar de nuevo' })).toBeEnabled();
  },
};

/* Seg-borrar-rostro */

export const EraseFace = {
  parameters: { verification: { ...ENROLLED, isProofFresh: false } },
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Administrar: Rostro');
    await click(page, 'Borrar la plantilla de tu rostro');

    const erase = await dialogOf(page, 'Borrar tu rostro');

    await see(erase, /^Borramos la plantilla de inmediato y no se puede recuperar/);
    await see(erase, 'Te pedimos confirmar que eres tú antes de borrarla.');
    await click(erase, 'Borrar');

    const proof = await dialogOf(page, 'Confirma que eres tú');

    await click(proof, /^Aplicación autenticadora/);
    await pasteCode(proof);
    await click(proof, 'Confirmar');
    await see(page, 'Borramos la plantilla de tu rostro.');
    await see(page, 'Sin registrar');
    await waitFor(() => expect(args.onChanged).toHaveBeenCalledWith({ change: 'erased', modality: 'face' }), { timeout: SETTLE });
  },
};

export const EraseFailed = {
  parameters: { verification: { ...ENROLLED, failing: ['remove'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Administrar: Voz');
    await click(page, 'Borrar la plantilla de tu voz');

    const erase = await dialogOf(page, 'Borrar tu voz');

    await click(erase, 'Borrar');
    await see(erase, 'No pudimos borrarla. Inténtalo de nuevo en un momento.');
  },
};

/* Enrolling from the security of the account */

export const EnrollFace = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Registrar tu rostro');

    const dialog = await dialogOf(page, 'Registra tu rostro');

    await accept(dialog, /^Acepto que Veripass guarde una plantilla cifrada de mi rostro/);
    await click(dialog, 'Empezar');
    await seeHeading(dialog, 'Rostro registrado');
    await click(dialog, 'Continuar');
    await see(page, 'Registrado el 18 de diciembre de 2026');
  },
};

/** The row is read again once the face passed, before "Continuar": leaving with the cross keeps it current. */
export const EnrolledFaceRefreshesTheRowAtOnce = {
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Registrar tu rostro');

    const dialog = await dialogOf(page, 'Registra tu rostro');

    await accept(dialog, /^Acepto que Veripass guarde una plantilla cifrada de mi rostro/);
    await click(dialog, 'Empezar');
    await seeHeading(dialog, 'Rostro registrado');
    await waitFor(() => expect(args.onChanged).toHaveBeenCalledWith({ change: 'enrolled', modality: 'face' }), {
      timeout: SETTLE,
    });
    await see(page, 'Registrado el 18 de diciembre de 2026');
  },
};

export const EnrollVoice = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Registrar tu voz');

    const dialog = await dialogOf(page, 'Registra tu voz');

    await accept(dialog, /^Acepto que Veripass guarde una plantilla cifrada de mi voz/);
    await click(dialog, 'Empezar');
    await see(dialog, 'Frase 1 de 3');
  },
};

/* The group inside the whole panel */

export const InTheAccountPanel = {
  render: withVerification(VeripassAccountSecurity),
  parameters: { width: 1140, verification: ENROLLED },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await seeHeading(page, 'Rostro y voz');
    await see(page, 'Registrado el 18 de diciembre de 2026');
  },
};

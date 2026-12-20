import { expect, fn } from '@storybook/test';
import { VeripassVoiceEnrolment } from '@components/identity/person-verification/voice/VeripassVoiceEnrolment.component';

import { PHRASES } from './person-verification-service.fixture';
import {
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

/** Enrolling a voice, as the boards `Ver-voz-*` draw it. */
export default {
  title: 'Identity/person-verification/VeripassVoiceEnrolment',
  component: VeripassVoiceEnrolment,
  parameters: { layout: 'fullscreen' },
  args: { locale: 'es', isOpen: true, onClose: fn(), onEvent: fn() },
  render: withVerification(VeripassVoiceEnrolment),
  decorators: [verificationDecorator],
};

const VOICE_CONSENT = /^Acepto que Veripass guarde una plantilla cifrada de mi voz/;

const begin = async (canvasElement) => {
  const page = pageOf(canvasElement);
  const dialog = await dialogOf(page, 'Registra tu voz');

  await accept(dialog, VOICE_CONSENT);
  await click(dialog, 'Empezar');

  return { page, dialog };
};

const say = async (dialog) => {
  await click(dialog, /^Grabar/);
  await see(dialog, 'Te escuchamos');
  await click(dialog, 'Terminar');
};

export const Before = {
  play: async ({ canvasElement }) => {
    const dialog = await dialogOf(pageOf(canvasElement), 'Registra tu voz');

    await see(dialog, 'Vas a decir tres frases cortas en voz alta. Las frases cambian cada vez.');
    await see(dialog, 'Sin música ni otras personas hablando');

    const start = await dialog.findByRole('button', { name: 'Empezar' });

    await expect(start).toBeDisabled();
    await expect(start).toHaveAccessibleDescription('Acepta para continuar.');
  },
};

/* Ver-voz-frase */

export const Phrase = {
  play: async ({ canvasElement }) => {
    const { dialog } = await begin(canvasElement);

    await see(dialog, 'Frase 1 de 3');
    await see(dialog, PHRASES[0]);
    await see(dialog, 'Toca Grabar y di la frase');
    await expect(await dialog.findByRole('img', { name: 'Nivel de tu voz' })).toBeVisible();
    await expect(await dialog.findByRole('button', { name: 'Grabar' })).toBeEnabled();
  },
};

/* Ver-voz-grabando */

export const Recording = {
  play: async ({ canvasElement }) => {
    const { dialog } = await begin(canvasElement);

    await click(dialog, 'Grabar');
    await see(dialog, 'Te escuchamos');
    await expect(await dialog.findByRole('button', { name: 'Terminar' })).toBeEnabled();
  },
};

export const RecordingOnAPhone = {
  parameters: narrow(),
  play: async ({ canvasElement }) => {
    const { dialog } = await begin(canvasElement);

    await click(dialog, 'Grabar');
    await see(dialog, 'Te escuchamos');
  },
};

/* Ver-voz-lista */

export const Enrolled = {
  play: async ({ canvasElement, args }) => {
    const { dialog } = await begin(canvasElement);

    await say(dialog);
    await see(dialog, 'Frase 2 de 3');
    await see(dialog, PHRASES[1]);
    await say(dialog);
    await see(dialog, 'Frase 3 de 3');
    await say(dialog);
    await seeHeading(dialog, 'Voz registrada');
    await see(dialog, /^La usamos como una señal más cuando confirmas una acción delicada/);
    await expect(args.onEvent.mock.calls.map(([event]) => event.action)).toContain('person-verification::voice-enrolled');
    await click(dialog, 'Listo');
    await expect(args.onClose).toHaveBeenCalled();
  },
};

/* Ver-voz-fallo */

export const Failed = {
  parameters: { verification: { voice: ['replayed', 'passed'] } },
  play: async ({ canvasElement }) => {
    const { dialog } = await begin(canvasElement);

    await say(dialog);
    await say(dialog);
    await say(dialog);
    await see(dialog, 'Eso sonó como una grabación. Di la frase tú, en vivo');
    await see(dialog, 'Te quedan 2 intentos.');
    await see(dialog, 'Frase 1 de 3');
    await expect(await dialog.findByRole('button', { name: 'Grabar de nuevo' })).toBeEnabled();
  },
};

export const OutOfTries = {
  parameters: { verification: { voice: ['different_voices'] } },
  play: async ({ canvasElement }) => {
    const { dialog } = await begin(canvasElement);

    await say(dialog);
    await say(dialog);
    await say(dialog);
    await seeHeading(dialog, 'No pudimos registrar tu voz');
    await see(dialog, /^Se acabaron los intentos de esta vez/);
    // The button of the screen and the cross of the dialog: both leave.
    await expect(await dialog.findAllByRole('button', { name: 'Cerrar' })).toHaveLength(2);
  },
};

export const NothingHeard = {
  parameters: { devices: { microphone: 'silent' } },
  play: async ({ canvasElement }) => {
    const { dialog } = await begin(canvasElement);

    await say(dialog);
    await see(dialog, 'No escuchamos nada. Revisa que el micrófono esté encendido y graba de nuevo');
    await see(dialog, 'Frase 1 de 3');
    await expect(await dialog.findByRole('button', { name: 'Grabar de nuevo' })).toBeEnabled();
  },
};

export const WithoutAMicrophone = {
  parameters: { devices: { microphone: 'none' } },
  play: async ({ canvasElement }) => {
    const { dialog } = await begin(canvasElement);

    await seeHeading(dialog, 'Este dispositivo no tiene micrófono');
    await see(dialog, 'Para registrar tu voz necesitamos uno.');
  },
};

export const MicrophoneBlocked = {
  parameters: { devices: { microphone: 'denied' } },
  play: async ({ canvasElement }) => {
    const { dialog } = await begin(canvasElement);

    await seeHeading(dialog, 'No tenemos permiso para usar el micrófono');
    await see(dialog, 'En la barra de direcciones abre los permisos del sitio y elige Permitir');
    await expect(await dialog.findByRole('button', { name: 'Intentar de nuevo' })).toBeEnabled();
  },
};

export const NotOfferedHere = {
  parameters: { verification: { isOffered: false } },
  play: async ({ canvasElement }) => {
    const { dialog } = await begin(canvasElement);

    await see(dialog, 'El registro de la voz todavía no está disponible aquí.');
  },
};

export const AsksToConfirmItIsYou = {
  parameters: { verification: { isProofFresh: false } },
  play: async ({ canvasElement }) => {
    const { page, dialog } = await begin(canvasElement);
    const proof = await dialogOf(page, 'Confirma que eres tú');

    await click(proof, /^Aplicación autenticadora/);
    await pasteCode(proof);
    await click(proof, 'Confirmar');
    await see(dialog, 'Frase 1 de 3');
  },
};

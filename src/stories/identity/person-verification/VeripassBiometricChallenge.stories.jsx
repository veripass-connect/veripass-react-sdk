import { expect, fn, waitFor } from '@storybook/test';
import { VeripassBiometricChallenge } from '@components/identity/person-verification/challenge/VeripassBiometricChallenge.component';

import { PHRASES } from './person-verification-service.fixture';
import {
  SETTLE,
  click,
  dialogOf,
  narrow,
  pageOf,
  poseOf,
  see,
  verificationDecorator,
  withVerification,
} from './person-verification-story.helpers';

/** Confirming a delicate action with the face or the voice, as the boards `Ver-reto-*` draw it. */
export default {
  title: 'Identity/person-verification/VeripassBiometricChallenge',
  component: VeripassBiometricChallenge,
  parameters: { layout: 'fullscreen', verification: { enrolled: ['face', 'voice'] } },
  args: {
    locale: 'es',
    isOpen: true,
    reason: 'Vas a firmar el contrato de arrendamiento.',
    holdMilliseconds: 200,
    onPassed: fn(),
    onCancel: fn(),
    onUseOther: fn(),
    onSkip: fn(),
    onEvent: fn(),
  },
  render: withVerification(VeripassBiometricChallenge),
  decorators: [verificationDecorator],
};

const eventsOf = (args) => args.onEvent.mock.calls.map(([event]) => event.action);

/* Ver-reto-rostro */

export const Face = {
  args: { poseDetector: poseOf({ right: { progress: 0.4 } }) },
  play: async ({ canvasElement, args }) => {
    const dialog = await dialogOf(pageOf(canvasElement), 'Confirma con tu rostro');

    await see(dialog, 'Vas a firmar el contrato de arrendamiento.');
    await see(dialog, 'Gira hacia tu derecha');
    await click(dialog, 'Usar otro método');
    await expect(args.onUseOther).toHaveBeenCalled();
  },
};

export const FaceOnAPhone = {
  args: { poseDetector: poseOf({ right: { progress: 0.4 } }) },
  parameters: narrow({ verification: { enrolled: ['face', 'voice'] } }),
  play: async ({ canvasElement }) => {
    const dialog = await dialogOf(pageOf(canvasElement), 'Confirma con tu rostro');

    await see(dialog, 'Gira hacia tu derecha');
  },
};

export const FaceConfirmed = {
  play: async ({ canvasElement, args }) => {
    const dialog = await dialogOf(pageOf(canvasElement), 'Confirma con tu rostro');

    await see(dialog, 'Confirmado');
    await see(dialog, 'Eres tú');
    await waitFor(() => expect(args.onPassed).toHaveBeenCalledWith({ challengeId: 'challenge-1', modality: 'face' }), {
      timeout: SETTLE,
    });
    await expect(eventsOf(args)).toContain('person-verification::challenge-passed');
  },
};

export const FaceNotRecognized = {
  parameters: { verification: { enrolled: ['face'], face: ['no_match'] } },
  play: async ({ canvasElement, args }) => {
    const dialog = await dialogOf(pageOf(canvasElement), 'Confirma con tu rostro');

    await see(dialog, 'No pudimos confirmar que eres tú con tu rostro. Usa otro método.');
    await waitFor(() => expect(eventsOf(args)).toContain('person-verification::challenge-failed'), { timeout: SETTLE });
    await expect(args.onPassed).not.toHaveBeenCalled();
    await click(dialog, 'Cancelar');
    await expect(args.onCancel).toHaveBeenCalled();
  },
};

export const FaceNothingEnrolled = {
  parameters: { verification: { challenge: 'notOffered' } },
  play: async ({ canvasElement }) => {
    const dialog = await dialogOf(pageOf(canvasElement), 'Confirma con tu rostro');

    await see(dialog, 'No puedes confirmar con tu rostro aquí. Usa otro método.');
  },
};

export const FaceWithoutACamera = {
  parameters: { verification: { enrolled: ['face'] }, devices: { camera: 'none' } },
  play: async ({ canvasElement }) => {
    const dialog = await dialogOf(pageOf(canvasElement), 'Confirma con tu rostro');

    await see(dialog, 'Este dispositivo no tiene cámara');
    await expect(await dialog.findByRole('button', { name: 'Intentar de nuevo' })).toBeEnabled();
    await expect(await dialog.findByRole('button', { name: 'Usar otro método' })).toBeEnabled();
  },
};

/* Ver-reto-voz */

export const Voice = {
  args: { modality: 'voice' },
  play: async ({ canvasElement, args }) => {
    const dialog = await dialogOf(pageOf(canvasElement), 'Confirma con tu voz');

    await see(dialog, PHRASES[0]);
    await see(dialog, 'Te escuchamos');
    await expect(dialog.queryByText(/^Frase \d de \d$/)).toBeNull();
    await click(dialog, 'Terminar');
    await see(dialog, 'Confirmado');
    await waitFor(() => expect(args.onPassed).toHaveBeenCalledWith({ challengeId: 'challenge-1', modality: 'voice' }), {
      timeout: SETTLE,
    });
  },
};

export const VoiceNotRecognized = {
  args: { modality: 'voice' },
  parameters: { verification: { enrolled: ['voice'], voice: ['no_match', 'passed'] } },
  play: async ({ canvasElement, args }) => {
    const dialog = await dialogOf(pageOf(canvasElement), 'Confirma con tu voz');

    await click(dialog, 'Terminar');
    await see(dialog, 'No pudimos confirmar que es tu voz');
    await expect(await dialog.findByRole('button', { name: 'Grabar de nuevo' })).toBeEnabled();
    await click(dialog, 'Omitir');
    await expect(args.onSkip).toHaveBeenCalled();
  },
};

export const VoiceOnAPhone = {
  args: { modality: 'voice' },
  parameters: narrow({ verification: { enrolled: ['face', 'voice'] } }),
  play: async ({ canvasElement }) => {
    const dialog = await dialogOf(pageOf(canvasElement), 'Confirma con tu voz');

    await see(dialog, 'Te escuchamos');
  },
};

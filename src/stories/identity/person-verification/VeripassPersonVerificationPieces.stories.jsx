import React from 'react';
import { expect, fn, waitFor } from '@storybook/test';
import { VeripassPersonVerificationData } from '@components/identity/person-verification/data/VeripassPersonVerificationData.component';
import { VeripassPersonVerificationDocument } from '@components/identity/person-verification/document/VeripassPersonVerificationDocument.component';
import {
  FaceCaptureStage,
  VeripassFaceCapture,
} from '@components/identity/person-verification/face/VeripassFaceCapture.component';
import { FACE_PHASES } from '@components/identity/person-verification/face/useFaceCapture.hook';
import { VeripassPersonVerificationHandoff } from '@components/identity/person-verification/handoff/VeripassPersonVerificationHandoff.component';
import { VerificationRoot } from '@components/identity/person-verification/shared/elements/VeripassVerificationElements.component';
import { useVerificationLook } from '@components/identity/person-verification/shared/useVerificationBase.hook';
import { FACE_POSITIONS, ringMarksOf, waveBarsOf } from '@components/identity/person-verification/shared/verification-flow';
import { VoiceCaptureStage } from '@components/identity/person-verification/voice/VeripassVoiceEnrolment.component';
import { VOICE_PHASES, VOICE_TROUBLES } from '@components/identity/person-verification/voice/useVoiceCapture.hook';

import { CONTINUE_URL, LINK_TOKEN, PHRASES } from './person-verification-service.fixture';
import {
  SETTLE,
  accept,
  click,
  fileOf,
  narrow,
  pageOf,
  pick,
  see,
  seeHeading,
  typeInto,
  upload,
  verificationDecorator,
  withVerification,
} from './person-verification-story.helpers';

/** Each step mounted on its own, in the flow of a page of the host. */
export default {
  title: 'Identity/person-verification/Pieces',
  parameters: { layout: 'fullscreen', width: 640 },
  args: { locale: 'es', onEvent: fn() },
  decorators: [verificationDecorator],
};

export const DataAlone = {
  render: withVerification(VeripassPersonVerificationData),
  args: { onSaved: fn() },
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await seeHeading(page, 'Tus datos');
    await pick(page, page, 'País del documento', 'Estados Unidos');
    await pick(page, page, 'Tipo de documento', 'Pasaporte');
    await typeInto(await page.findByLabelText('Número de documento'), '123456789');
    await typeInto(page.getByLabelText('Fecha de nacimiento'), '12/04/1990');
    await typeInto(page.getByLabelText('Nombres'), 'Laura');
    await typeInto(page.getByLabelText('Apellidos'), 'Rojas Gómez');
    await click(page, 'Continuar');
    await waitFor(() => expect(args.onSaved).toHaveBeenCalled(), { timeout: SETTLE });
    await expect(page.queryByRole('dialog')).toBeNull();
  },
};

export const DataAloneOnAPhone = {
  render: withVerification(VeripassPersonVerificationData),
  parameters: narrow(),
  play: async ({ canvasElement }) => {
    await seeHeading(pageOf(canvasElement), 'Tus datos');
  },
};

export const DocumentAlone = {
  render: withVerification(VeripassPersonVerificationDocument),
  args: { onRead: fn() },
  parameters: { verification: { stage: 'data' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await seeHeading(page, 'Frente de tu cédula');
    await upload(page, 'Subir una imagen', fileOf());
    await click(page, 'Usar esta foto');
    await upload(page, 'Subir una imagen', fileOf({ name: 'cedula-reverso.jpg' }));
    await click(page, 'Usar esta foto');
    await accept(page, /^Acepto que Veripass lea mi documento/);
    await click(page, 'Continuar');
    await seeHeading(page, 'Documento leído');
  },
};

export const FaceAlone = {
  render: withVerification(VeripassFaceCapture),
  args: { holdMilliseconds: 200, onDone: fn() },
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await seeHeading(page, 'Registra tu rostro');
    await accept(page, /^Acepto que Veripass guarde una plantilla cifrada de mi rostro/);
    await click(page, 'Empezar');
    await seeHeading(page, 'Rostro registrado');
    await see(page, 'Tu rostro quedó registrado');
    await click(page, 'Continuar');
    await expect(args.onDone).toHaveBeenCalled();
  },
};

export const FaceAloneNotOfferedHere = {
  render: withVerification(VeripassFaceCapture),
  parameters: { verification: { isOffered: false } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await accept(page, /^Acepto que Veripass guarde una plantilla cifrada de mi rostro/);
    await click(page, 'Empezar');
    await see(page, 'El registro del rostro todavía no está disponible aquí.');
  },
};

export const HandoffAlone = {
  render: withVerification(VeripassPersonVerificationHandoff),
  args: { continueUrl: CONTINUE_URL, pollMilliseconds: 250, onContinue: fn() },
  parameters: { verification: { handoff: 'finishes' } },
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await see(page, 'Te damos un enlace para continuar ahí, en el paso del rostro');
    await click(page, 'Crear enlace');
    await seeHeading(page, 'Listo, seguimos aquí');
    await click(page, 'Continuar');
    await expect(args.onContinue).toHaveBeenCalled();
    await expect(JSON.stringify(args.onEvent.mock.calls)).not.toContain(LINK_TOKEN);
  },
};

/* The stages a host keeps when it draws its own screen, fed with the state its hook would answer. */

const FACE_STATE = Object.freeze({
  phase: FACE_PHASES.capturing,
  position: FACE_POSITIONS.center,
  marks: ringMarksOf({ now: FACE_POSITIONS.center, progress: 0.5 }),
  help: '',
  secondsLeft: 0,
  failure: { reason: '', attemptsLeft: 0 },
  hasVideo: false,
  videoRef: { current: null },
});
const VOICE_STATE = Object.freeze({
  phase: VOICE_PHASES.ready,
  phrase: PHRASES[0],
  phraseIndex: 0,
  phraseCount: PHRASES.length,
  bars: waveBarsOf([], 44),
  trouble: { kind: '', reason: '', attemptsLeft: 0 },
});

const Stage = ({ locale, render }) => {
  const { copy, colors } = useVerificationLook({ locale });

  return <VerificationRoot colors={colors}>{render({ copy, colors })}</VerificationRoot>;
};

export const FaceStage = {
  render: (args) => (
    <Stage
      locale={args.locale}
      render={(look) => <FaceCaptureStage state={{ ...FACE_STATE, help: 'dark', secondsLeft: 90 }} {...look} />}
    />
  ),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await see(page, 'Mira de frente a la cámara');
    await see(page, 'Hay poca luz');
    await see(page, 'Tienes 1:30 para terminar');
  },
};

export const FaceStageFailed = {
  render: (args) => (
    <Stage
      locale={args.locale}
      render={(look) => (
        <FaceCaptureStage
          state={{ ...FACE_STATE, phase: FACE_PHASES.failed, failure: { reason: 'unknown', attemptsLeft: 2 } }}
          {...look}
        />
      )}
    />
  ),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await see(page, 'No pudimos registrar tu rostro');
    await see(page, 'Te quedan 2 intentos.');
  },
};

export const VoiceStage = {
  render: (args) => (
    <Stage
      locale={args.locale}
      render={(look) => <VoiceCaptureStage state={{ ...VOICE_STATE, phase: VOICE_PHASES.recording }} {...look} />}
    />
  ),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await see(page, 'Frase 1 de 3');
    await see(page, PHRASES[0]);
    await see(page, 'Te escuchamos');
    await expect(await page.findByRole('img', { name: 'Nivel de tu voz' })).toBeVisible();
  },
};

export const VoiceStageTooLong = {
  render: (args) => (
    <Stage
      locale={args.locale}
      render={(look) => (
        <VoiceCaptureStage
          state={{ ...VOICE_STATE, trouble: { kind: VOICE_TROUBLES.tooLong, reason: '', attemptsLeft: 2 } }}
          {...look}
        />
      )}
    />
  ),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('alert')).toHaveTextContent('La grabación quedó muy larga. Di solo la frase');
    await see(page, 'Te quedan 2 intentos.');
  },
};

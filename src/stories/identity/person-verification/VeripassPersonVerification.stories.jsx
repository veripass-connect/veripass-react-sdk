import { expect, fn, userEvent, waitFor } from '@storybook/test';
import { VeripassPersonVerification } from '@components/identity/person-verification/VeripassPersonVerification.component';

import { CONTINUE_URL, LINK_TOKEN } from './person-verification-service.fixture';
import {
  SETTLE,
  accept,
  click,
  dialogOf,
  fileOf,
  narrow,
  pageOf,
  pasteCode,
  pick,
  poseOf,
  see,
  seeHeading,
  typeInto,
  upload,
  verificationDecorator,
  withVerification,
} from './person-verification-story.helpers';

/** The assistant, state by state, as the boards `Ver-inicio` to `Ver-resultado-*` draw it. */
export default {
  title: 'Identity/person-verification/VeripassPersonVerification',
  component: VeripassPersonVerification,
  parameters: { layout: 'fullscreen' },
  args: {
    locale: 'es',
    isOpen: true,
    continueUrl: CONTINUE_URL,
    holdMilliseconds: 200,
    pollMilliseconds: 250,
    onClose: fn(),
    onEvent: fn(),
    onFinished: fn(),
  },
  render: withVerification(VeripassPersonVerification),
  decorators: [verificationDecorator],
};

const DATA_CONSENT = /^Declaro que estos datos son míos/;
const DOCUMENT_CONSENT = /^Acepto que Veripass lea mi documento/;
const FACE_CONSENT = /^Acepto que Veripass guarde una plantilla cifrada de mi rostro/;
const FOREVER = 600000;

const eventsOf = (args) => args.onEvent.mock.calls.map(([event]) => event.action);

const openOn = async (canvasElement, title) => {
  const page = pageOf(canvasElement);
  const dialog = await dialogOf(page, title);

  return { page, dialog };
};

const fillData = async (dialog, page, { number = '1032456789', birthDate = '12/04/1990' } = {}) => {
  await pick(dialog, page, 'País del documento', 'Colombia');
  await pick(dialog, page, 'Tipo de documento', 'Cédula de ciudadanía');
  await typeInto(await dialog.findByLabelText('Número de documento'), number);
  await typeInto(dialog.getByLabelText('Fecha de nacimiento'), birthDate);
  await typeInto(dialog.getByLabelText('Nombres'), 'Laura');
  await typeInto(dialog.getByLabelText('Apellidos'), 'Rojas Gómez');
};

const photographBothSides = async (dialog) => {
  await upload(dialog, 'Subir una imagen', fileOf());
  await click(dialog, 'Usar esta foto');
  await seeHeading(dialog, 'Reverso de tu cédula');
  await upload(dialog, 'Subir una imagen', fileOf({ name: 'cedula-reverso.jpg' }));
  await click(dialog, 'Usar esta foto');
};

const startFace = async (dialog) => {
  await accept(dialog, FACE_CONSENT);
  await click(dialog, 'Empezar');
};

/* Ver-inicio */

export const Intro = {
  play: async ({ canvasElement, args }) => {
    const { dialog } = await openOn(canvasElement, 'Verifica tu identidad');

    await see(dialog, 'Toma unos tres minutos. Ten a la mano tu documento y usa un dispositivo con cámara.');
    await see(dialog, 'Nombre, fecha de nacimiento y número de documento');
    await see(dialog, 'Una foto de cada lado');
    await see(dialog, 'Giras la cabeza frente a la cámara');
    await see(dialog, /^Guardamos una plantilla cifrada de tu rostro, nunca las fotos/);
    await click(dialog, 'Ahora no');
    await expect(args.onClose).toHaveBeenCalled();
    await expect(eventsOf(args)).toContain('person-verification::closed');
  },
};

export const IntroInEnglish = {
  args: { locale: 'en' },
  play: async ({ canvasElement }) => {
    const { dialog } = await openOn(canvasElement, 'Verify your identity');

    await expect(await dialog.findByRole('button', { name: 'Start' })).toBeEnabled();
    await expect(await dialog.findByRole('button', { name: 'Not now' })).toBeEnabled();
  },
};

export const IntroOnAPhone = {
  parameters: narrow(),
  play: async ({ canvasElement }) => {
    const { dialog } = await openOn(canvasElement, 'Verifica tu identidad');

    await expect(await dialog.findByRole('button', { name: 'Empezar' })).toBeVisible();
  },
};

export const InThePage = {
  args: { isOpen: undefined },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await seeHeading(page, 'Verifica tu identidad');
    await expect(page.queryByRole('dialog')).toBeNull();
  },
};

export const CouldNotLoad = {
  parameters: { verification: { failing: ['mine'] } },
  play: async ({ canvasElement }) => {
    const { dialog } = await openOn(canvasElement, 'Verifica tu identidad');

    await see(dialog, 'No pudimos cargar esto. Revisa tu conexión e inténtalo de nuevo.');
    await expect(await dialog.findByRole('button', { name: 'Intentar de nuevo' })).toBeEnabled();
  },
};

/* Ver-datos */

export const Data = {
  play: async ({ canvasElement, args }) => {
    const { page, dialog } = await openOn(canvasElement, 'Verifica tu identidad');

    await click(dialog, 'Empezar');
    await seeHeading(dialog, 'Tus datos');
    await see(dialog, 'Elige primero el país');
    await expect(await dialog.findByRole('combobox', { name: 'Tipo de documento' })).toBeDisabled();
    await fillData(dialog, page);
    await expect(dialog.getByLabelText('Número de documento')).toHaveAttribute('placeholder', 'Entre 6 y 10 dígitos');
    await click(dialog, 'Continuar');
    await seeHeading(dialog, 'Frente de tu cédula');
    await expect(eventsOf(args)).toEqual(['person-verification::started', 'person-verification::data-saved']);
  },
};

export const DataOnAPhone = {
  parameters: narrow(),
  play: async ({ canvasElement }) => {
    const { dialog } = await openOn(canvasElement, 'Verifica tu identidad');

    await click(dialog, 'Empezar');
    await seeHeading(dialog, 'Tus datos');
    await expect(await dialog.findByRole('combobox', { name: 'País del documento' })).toBeVisible();
  },
};

/* Ver-datos-error */

export const DataErrors = {
  play: async ({ canvasElement }) => {
    const { page, dialog } = await openOn(canvasElement, 'Verifica tu identidad');

    await click(dialog, 'Empezar');
    await seeHeading(dialog, 'Tus datos');
    await click(dialog, 'Continuar');
    await see(dialog, 'Elige el país del documento.');
    await see(dialog, 'Elige el tipo de documento.');
    await see(dialog, 'Escribe el número del documento.');
    await see(dialog, 'Escribe tu fecha de nacimiento.');
    await see(dialog, 'Escribe tus nombres.');
    await see(dialog, 'Escribe tus apellidos.');

    await fillData(dialog, page, { number: '10.32', birthDate: '31/02/1990' });
    await click(dialog, 'Continuar');
    await see(dialog, 'El número de tu cédula tiene entre 6 y 10 dígitos, sin puntos ni letras.');
    await see(dialog, 'Escribe la fecha así: DD/MM/AAAA.');
    await seeHeading(dialog, 'Tus datos');
  },
};

export const DataUnderAge = {
  play: async ({ canvasElement }) => {
    const { page, dialog } = await openOn(canvasElement, 'Verifica tu identidad');

    await click(dialog, 'Empezar');
    await fillData(dialog, page, { birthDate: '01/06/2015' });
    await click(dialog, 'Continuar');
    await see(dialog, 'Para verificarte debes tener 18 años o más.');
  },
};

/* Ver-datos-en-uso */

export const DataAlreadyVerifiedElsewhere = {
  parameters: { verification: { data: 'taken' } },
  play: async ({ canvasElement }) => {
    const { page, dialog } = await openOn(canvasElement, 'Verifica tu identidad');

    await click(dialog, 'Empezar');
    await fillData(dialog, page);
    await click(dialog, 'Continuar');
    await see(dialog, /^Este documento ya está verificado en otra cuenta/);
    await seeHeading(dialog, 'Tus datos');
  },
};

/* Ver-documento-frente */

export const DocumentFront = {
  parameters: { verification: { stage: 'data' } },
  play: async ({ canvasElement }) => {
    const { dialog } = await openOn(canvasElement, 'Frente de tu cédula');

    await see(dialog, 'Completa, sin reflejos y sobre un fondo liso.');
    await expect(await dialog.findByRole('button', { name: 'Tomar foto' })).toBeEnabled();
    await expect(await dialog.findByRole('button', { name: 'Subir una imagen' })).toBeEnabled();

    const next = await dialog.findByRole('button', { name: 'Continuar' });

    await expect(next).toBeDisabled();
    await expect(next).toHaveAccessibleDescription('Toma la foto de cada lado y acepta la lectura para continuar.');
  },
};

export const DocumentFromTheCamera = {
  parameters: { verification: { stage: 'data' } },
  play: async ({ canvasElement }) => {
    const { dialog } = await openOn(canvasElement, 'Frente de tu cédula');

    await click(dialog, 'Tomar foto');
    await click(dialog, 'Capturar');
    await expect(await dialog.findByRole('button', { name: 'Usar esta foto' })).toBeEnabled();
    await expect(await dialog.findByRole('button', { name: 'Tomar otra' })).toBeEnabled();
  },
};

export const DocumentWithoutACamera = {
  parameters: { verification: { stage: 'data' }, devices: { camera: 'none' } },
  play: async ({ canvasElement }) => {
    const { dialog } = await openOn(canvasElement, 'Frente de tu cédula');

    await click(dialog, 'Tomar foto');
    await see(dialog, 'No pudimos usar la cámara. Sube una imagen.');
  },
};

/* Ver-documento-reverso */

export const DocumentBack = {
  parameters: { verification: { stage: 'data' } },
  play: async ({ canvasElement }) => {
    const { dialog } = await openOn(canvasElement, 'Frente de tu cédula');

    await upload(dialog, 'Subir una imagen', fileOf());
    await click(dialog, 'Usar esta foto');
    await seeHeading(dialog, 'Reverso de tu cédula');
    await see(dialog, 'El lado del código de barras.');
    await see(dialog, 'Frente');
  },
};

export const DocumentOnAPhone = {
  parameters: narrow({ verification: { stage: 'data' } }),
  play: async ({ canvasElement }) => {
    const { dialog } = await openOn(canvasElement, 'Frente de tu cédula');

    await expect(await dialog.findByRole('button', { name: 'Tomar foto' })).toBeVisible();
  },
};

/* The size limit, enforced before anything is sent */

export const DocumentFileTooHeavy = {
  parameters: { verification: { stage: 'data' } },
  play: async ({ canvasElement }) => {
    const { dialog } = await openOn(canvasElement, 'Frente de tu cédula');

    await upload(dialog, 'Subir una imagen', fileOf({ megabytes: 25 }));
    await see(dialog, 'Esa imagen pesa más de 20 MB. Sube una más liviana.');
    await expect(dialog.queryByRole('button', { name: 'Usar esta foto' })).toBeNull();
  },
};

export const DocumentFileIsNotAPicture = {
  parameters: { verification: { stage: 'data' } },
  play: async ({ canvasElement }) => {
    const { dialog } = await openOn(canvasElement, 'Frente de tu cédula');

    await upload(dialog, 'Subir una imagen', fileOf({ name: 'cedula.pdf', type: 'application/pdf' }), { isAnyKind: true });
    await see(dialog, 'Ese archivo no es una imagen. Sube una foto en JPG o PNG.');
  },
};

/* Ver-documento-leyendo */

export const DocumentReading = {
  parameters: { verification: { stage: 'data', hanging: ['document'] } },
  play: async ({ canvasElement }) => {
    const { dialog } = await openOn(canvasElement, 'Frente de tu cédula');

    await photographBothSides(dialog);
    await accept(dialog, DOCUMENT_CONSENT);
    await click(dialog, 'Continuar');
    await seeHeading(dialog, 'Leyendo tu documento');
    await see(dialog, 'Tarda unos segundos. No cierres esta ventana.');
    await expect(dialog.getByRole('button', { name: 'Continuar' })).toBeDisabled();
  },
};

/* Ver-documento-leido */

export const DocumentRead = {
  parameters: { verification: { stage: 'data' } },
  play: async ({ canvasElement, args }) => {
    const { dialog } = await openOn(canvasElement, 'Frente de tu cédula');

    await photographBothSides(dialog);
    await accept(dialog, DOCUMENT_CONSENT);
    await click(dialog, 'Continuar');
    await seeHeading(dialog, 'Documento leído');
    await see(dialog, 'Laura Rojas Gómez');
    await see(dialog, 'Termina en 6789');
    await see(dialog, '12 de abril de 1990');
    await see(dialog, 'No vence');
    await click(dialog, 'Continuar');
    await seeHeading(dialog, 'Registra tu rostro');
    await expect(eventsOf(args)).toContain('person-verification::document-read');
  },
};

/* Ver-documento-no-coincide */

export const DocumentDoesNotMatch = {
  parameters: { verification: { stage: 'data', document: 'mismatch' } },
  play: async ({ canvasElement }) => {
    const { dialog } = await openOn(canvasElement, 'Frente de tu cédula');

    await photographBothSides(dialog);
    await accept(dialog, DOCUMENT_CONSENT);
    await click(dialog, 'Continuar');
    await seeHeading(dialog, 'El documento no coincide');
    await see(dialog, 'Escribiste uno que termina en 6789 y el documento termina en 6798');
    await see(dialog, 'Coinciden');
    await click(dialog, 'Corregir mis datos');
    await seeHeading(dialog, 'Tus datos');
    await expect(await dialog.findByLabelText('Número de documento')).toHaveValue('1032456789');
  },
};

/* Ver-documento-no-leido */

export const DocumentNotRead = {
  parameters: { verification: { stage: 'data', document: 'unread' } },
  play: async ({ canvasElement }) => {
    const { dialog } = await openOn(canvasElement, 'Frente de tu cédula');

    await photographBothSides(dialog);
    await accept(dialog, DOCUMENT_CONSENT);
    await click(dialog, 'Continuar');
    await see(dialog, /^No pudimos leer el documento\. La foto salió borrosa o cortada/);
    await seeHeading(dialog, 'Frente de tu cédula');
  },
};

export const DocumentEngineDown = {
  parameters: { verification: { stage: 'data', document: 'engineDown' } },
  play: async ({ canvasElement }) => {
    const { dialog } = await openOn(canvasElement, 'Frente de tu cédula');

    await photographBothSides(dialog);
    await accept(dialog, DOCUMENT_CONSENT);
    await click(dialog, 'Continuar');
    await see(dialog, 'No pudimos leer el documento en este momento. Inténtalo de nuevo en unos minutos.');
  },
};

/* Ver-rostro-antes */

export const FaceBefore = {
  parameters: { verification: { stage: 'document' } },
  play: async ({ canvasElement }) => {
    const { dialog } = await openOn(canvasElement, 'Falta un paso');

    await click(dialog, 'Registrar mi rostro');
    await seeHeading(dialog, 'Registra tu rostro');
    await see(dialog, 'De frente a una ventana o a una lámpara, sin contraluz');
    await see(dialog, 'Sin gafas oscuras, gorra ni tapabocas');

    const start = await dialog.findByRole('button', { name: 'Empezar' });

    await expect(start).toBeDisabled();
    await expect(start).toHaveAccessibleDescription('Acepta para continuar.');
    await accept(dialog, FACE_CONSENT);
    await expect(start).toBeEnabled();
  },
};

const onFace = async (canvasElement) => {
  const { page, dialog } = await openOn(canvasElement, 'Falta un paso');

  await click(dialog, 'Registrar mi rostro');
  await seeHeading(dialog, 'Registra tu rostro');

  return { page, dialog };
};

/* Ver-rostro-frente */

export const FaceLookingStraight = {
  args: { holdMilliseconds: FOREVER },
  parameters: { verification: { stage: 'document' } },
  play: async ({ canvasElement }) => {
    const { dialog } = await onFace(canvasElement);

    await startFace(dialog);
    await see(dialog, 'Mira de frente a la cámara');
    await see(dialog, 'Pon tu cara dentro del óvalo');
    await see(dialog, /^Tienes [0-2]:\d\d para terminar$/);
    await expect(await dialog.findByRole('img', { name: 'Avance de los giros de tu cabeza' })).toBeVisible();
  },
};

/* Ver-rostro-giro */

export const FaceTurning = {
  args: { poseDetector: poseOf({ right: { progress: 0.4 } }) },
  parameters: { verification: { stage: 'document' } },
  play: async ({ canvasElement }) => {
    const { dialog } = await onFace(canvasElement);

    await startFace(dialog);
    await see(dialog, 'Gira hacia tu derecha');
    await see(dialog, 'Despacio, hasta que el anillo se llene');
  },
};

export const FaceOnAPhone = {
  args: { poseDetector: poseOf({ right: { progress: 0.4 } }) },
  parameters: narrow({ verification: { stage: 'document' } }),
  play: async ({ canvasElement }) => {
    const { dialog } = await onFace(canvasElement);

    await startFace(dialog);
    await see(dialog, 'Gira hacia tu derecha');
  },
};

/* Ver-rostro-ayudas */

export const FaceTooDark = {
  args: { holdMilliseconds: FOREVER },
  parameters: { verification: { stage: 'document' }, devices: { isDark: true } },
  play: async ({ canvasElement }) => {
    const { dialog } = await onFace(canvasElement);

    await startFace(dialog);
    await see(dialog, 'Hay poca luz');
  },
};

export const FaceTooFar = {
  args: { poseDetector: poseOf({ any: { progress: 0.2, isFar: true } }) },
  parameters: { verification: { stage: 'document' } },
  play: async ({ canvasElement }) => {
    const { dialog } = await onFace(canvasElement);

    await startFace(dialog);
    await see(dialog, 'Acércate un poco');
  },
};

export const FaceMoreThanOnePerson = {
  args: { poseDetector: poseOf({ any: { progress: 0.2, faces: 2 } }) },
  parameters: { verification: { stage: 'document' } },
  play: async ({ canvasElement }) => {
    const { dialog } = await onFace(canvasElement);

    await startFace(dialog);
    await see(dialog, 'Solo debe verse una persona');
  },
};

/* Ver-rostro-revisando */

export const FaceChecking = {
  parameters: { verification: { stage: 'document', hanging: ['face'] } },
  play: async ({ canvasElement }) => {
    const { dialog } = await onFace(canvasElement);

    await startFace(dialog);
    await see(dialog, 'Revisando');
    await expect(await dialog.findByRole('button', { name: 'Cancelar' })).toBeEnabled();
  },
};

/* Ver-rostro-listo */

export const FaceEnrolled = {
  parameters: { verification: { stage: 'document' } },
  play: async ({ canvasElement, args }) => {
    const { dialog } = await onFace(canvasElement);

    await startFace(dialog);
    await seeHeading(dialog, 'Rostro registrado');
    await see(dialog, 'Tu rostro coincide con la foto de tu documento');
    await expect(eventsOf(args)).toContain('person-verification::face-enrolled');
    await click(dialog, 'Continuar');
    await seeHeading(dialog, 'Revisa y envía');
  },
};

/* Ver-rostro-fallo */

export const FaceFailed = {
  parameters: { verification: { stage: 'document', face: ['not_live', 'passed'] } },
  play: async ({ canvasElement }) => {
    const { dialog } = await onFace(canvasElement);

    await startFace(dialog);
    await see(dialog, 'No pudimos confirmar que eres tú en persona');
    await see(dialog, 'Quita cualquier pantalla o foto de la imagen y busca mejor luz');
    await see(dialog, 'Te quedan 2 intentos.');
    await click(dialog, 'Intentar de nuevo');
    await seeHeading(dialog, 'Rostro registrado');
  },
};

/* Ver-rostro-sin-intentos */

export const FaceOutOfTries = {
  parameters: { verification: { stage: 'document', face: ['not_the_document'] } },
  play: async ({ canvasElement }) => {
    const { dialog } = await onFace(canvasElement);

    await startFace(dialog);
    await seeHeading(dialog, 'No pudimos registrar tu rostro');
    await see(dialog, 'Se acabaron los intentos de esta vez. Tus datos y tu documento quedaron guardados.');
    await see(dialog, /^Puedes volver a intentarlo más tarde desde la seguridad de tu cuenta/);
    await expect(await dialog.findByRole('button', { name: 'Salir' })).toBeEnabled();
    await expect(await dialog.findByRole('button', { name: 'Empezar de nuevo' })).toBeEnabled();
  },
};

export const FaceEngineDown = {
  parameters: { verification: { stage: 'document', face: ['down'] } },
  play: async ({ canvasElement }) => {
    const { dialog } = await onFace(canvasElement);

    await startFace(dialog);
    await see(dialog, 'No pudimos revisar tu rostro en este momento');
    await expect(await dialog.findByRole('button', { name: 'Intentar de nuevo' })).toBeEnabled();
  },
};

/* The proof that comes before a face is enrolled */

export const FaceAsksToConfirmItIsYou = {
  parameters: { verification: { stage: 'document', isProofFresh: false } },
  play: async ({ canvasElement }) => {
    const { page, dialog } = await onFace(canvasElement);

    await startFace(dialog);

    const proof = await dialogOf(page, 'Confirma que eres tú');

    await click(proof, /^Aplicación autenticadora/);
    await pasteCode(proof);
    await click(proof, 'Confirmar');
    await seeHeading(dialog, 'Rostro registrado');
  },
};

/* Ver-rostro-sin-camara */

export const FaceWithoutACamera = {
  parameters: { verification: { stage: 'document' }, devices: { camera: 'none' } },
  play: async ({ canvasElement }) => {
    const { dialog } = await onFace(canvasElement);

    await startFace(dialog);
    await seeHeading(dialog, 'Este dispositivo no tiene cámara');
    await see(dialog, 'Para registrar tu rostro necesitamos una. Lo que ya llenaste queda guardado.');
    await see(dialog, 'Te damos un enlace para continuar ahí, en el paso del rostro');
    await expect(await dialog.findByRole('button', { name: 'Crear enlace' })).toBeEnabled();
    await expect(await dialog.findByRole('button', { name: 'Buscar la cámara de nuevo' })).toBeEnabled();
  },
};

/* Ver-rostro-sin-permiso */

export const FaceCameraBlocked = {
  parameters: { verification: { stage: 'document' }, devices: { camera: 'denied' } },
  play: async ({ canvasElement }) => {
    const { dialog } = await onFace(canvasElement);

    await startFace(dialog);
    await seeHeading(dialog, 'No tenemos permiso para usar la cámara');
    await see(dialog, 'En la barra de direcciones abre los permisos del sitio y elige Permitir');
    await see(dialog, 'Si no puedes permitirla aquí, continúa con un enlace');
    await expect(await dialog.findByRole('button', { name: 'Intentar de nuevo' })).toBeEnabled();
  },
};

const onLink = async (canvasElement) => {
  const { page, dialog } = await onFace(canvasElement);

  await startFace(dialog);
  await click(dialog, 'Crear enlace');

  return { page, dialog };
};

/* Ver-telefono-enlace */

export const PhoneLink = {
  parameters: { verification: { stage: 'document', handoff: 'waits' }, devices: { camera: 'none' } },
  play: async ({ canvasElement, args }) => {
    const { dialog } = await onLink(canvasElement);

    await seeHeading(dialog, 'Sigue en tu teléfono');
    await expect(await dialog.findByRole('img', { name: 'Código para abrir el enlace en tu teléfono' })).toBeVisible();
    await see(dialog, `app.acme.co/verify/phone#${LINK_TOKEN}`);
    await see(dialog, /^Sirve una sola vez y vence en 15 minutos/);
    await see(dialog, 'Esperando a que lo abras');
    await expect(await dialog.findByRole('button', { name: 'Copiar' })).toBeEnabled();
    await expect(await dialog.findByRole('button', { name: 'Crear otro enlace' })).toBeEnabled();
    await expect(eventsOf(args)).toContain('person-verification::handoff-created');
    await expect(JSON.stringify(args.onEvent.mock.calls)).not.toContain(LINK_TOKEN);
  },
};

export const PhoneLinkOnAPhone = {
  parameters: narrow({ verification: { stage: 'document', handoff: 'waits' }, devices: { camera: 'none' } }),
  play: async ({ canvasElement }) => {
    const { dialog } = await onLink(canvasElement);

    await seeHeading(dialog, 'Sigue en tu teléfono');
  },
};

export const PhoneLinkWithoutAPage = {
  args: { continueUrl: '' },
  parameters: { verification: { stage: 'document' }, devices: { camera: 'none' } },
  play: async ({ canvasElement }) => {
    const { dialog } = await onLink(canvasElement);

    await see(dialog, 'Este producto todavía no tiene una página para continuar en un teléfono.');
    await seeHeading(dialog, 'Este dispositivo no tiene cámara');
  },
};

export const PhoneLinkExpired = {
  parameters: { verification: { stage: 'document', handoff: 'expires' }, devices: { camera: 'none' } },
  play: async ({ canvasElement }) => {
    const { dialog } = await onLink(canvasElement);

    await see(dialog, 'Ese enlace venció. Crea otro.');
    await expect(await dialog.findByRole('button', { name: 'Crear enlace' })).toBeEnabled();
  },
};

/* Ver-telefono-esperando */

export const PhoneWorking = {
  parameters: { verification: { stage: 'document', handoff: 'opens' }, devices: { camera: 'none' } },
  play: async ({ canvasElement }) => {
    const { dialog } = await onLink(canvasElement);

    await seeHeading(dialog, 'Continúa en tu teléfono');
    await see(dialog, 'Abriste el enlace en un iPhone. Esta pantalla sigue sola cuando termines.');
    await see(dialog, 'Registrando tu rostro en el teléfono');
    await click(dialog, 'Cancelar el enlace');
    await see(dialog, 'Cancelaste ese enlace. Crea otro cuando quieras.');
  },
};

/* Ver-telefono-termino */

export const PhoneFinished = {
  parameters: { verification: { stage: 'document', handoff: 'finishes' }, devices: { camera: 'none' } },
  play: async ({ canvasElement, args }) => {
    const { dialog } = await onLink(canvasElement);

    await seeHeading(dialog, 'Listo, seguimos aquí');
    await see(dialog, 'Registraste tu rostro en el teléfono y coincide con tu documento.');
    await see(dialog, 'Registrado desde un iPhone');
    await expect(eventsOf(args)).toContain('person-verification::handoff-finished');
    await click(dialog, 'Continuar');
    await seeHeading(dialog, 'Revisa y envía');
  },
};

/* Ver-enviar */

export const Send = {
  parameters: { verification: { stage: 'face' } },
  play: async ({ canvasElement, args }) => {
    const { dialog } = await openOn(canvasElement, 'Revisa y envía');

    await see(dialog, 'Laura Rojas Gómez, cédula que termina en 6789');
    await see(dialog, 'Leído, coincide con tus datos');
    await see(dialog, 'Registrado, coincide con el documento');

    const send = await dialog.findByRole('button', { name: 'Enviar' });

    await expect(send).toBeDisabled();
    await expect(send).toHaveAccessibleDescription('Declara que los datos son tuyos para enviarlos.');
    await accept(dialog, DATA_CONSENT);
    await userEvent.click(send);
    await seeHeading(dialog, 'Tu identidad quedó verificada');
    await waitFor(() => expect(args.onFinished).toHaveBeenCalledWith({ level: 'verified', isVerified: true }), {
      timeout: SETTLE,
    });
    await expect(eventsOf(args)).toContain('person-verification::submitted');
  },
};

export const SendFailed = {
  parameters: { verification: { stage: 'face', failing: ['submit'] } },
  play: async ({ canvasElement }) => {
    const { dialog } = await openOn(canvasElement, 'Revisa y envía');

    await accept(dialog, DATA_CONSENT);
    await click(dialog, 'Enviar');
    await see(dialog, 'No pudimos hacerlo. Inténtalo de nuevo en un momento.');
    await seeHeading(dialog, 'Revisa y envía');
  },
};

/* Ver-resultado-verificada */

export const ResultVerified = {
  parameters: { verification: { stage: 'sent' } },
  play: async ({ canvasElement, args }) => {
    const { dialog } = await openOn(canvasElement, 'Tu identidad quedó verificada');

    await see(dialog, 'Los productos que usan tu cuenta ya lo ven.');
    await see(dialog, 'Leído y vigente');
    await see(dialog, 'Coincide con el documento');
    await click(dialog, 'Listo');
    await expect(args.onClose).toHaveBeenCalled();
  },
};

/* Ver-resultado-identificada: where a document cannot be read or a face enrolled */

export const ResultIdentified = {
  parameters: { verification: { isOffered: false } },
  play: async ({ canvasElement, args }) => {
    const { page, dialog } = await openOn(canvasElement, 'Verifica tu identidad');

    await click(dialog, 'Empezar');
    await fillData(dialog, page);
    await click(dialog, 'Continuar');
    await seeHeading(dialog, 'Revisa y envía');
    await see(dialog, 'La lectura de documentos todavía no está disponible aquí');
    await see(dialog, 'El registro del rostro todavía no está disponible aquí');
    await accept(dialog, DATA_CONSENT);
    await click(dialog, 'Enviar');
    await seeHeading(dialog, 'Tu cuenta quedó identificada');
    await see(dialog, 'Guardamos tus datos. Falta leer tu documento y registrar tu rostro para quedar verificada.');
    await see(dialog, /^Cuando estén disponibles, este mismo asistente te lleva al paso que falta/);
    await expect(dialog.queryByText('Tu identidad quedó verificada')).toBeNull();
    await waitFor(() => expect(args.onFinished).toHaveBeenCalledWith({ level: 'basic', isVerified: false }), { timeout: SETTLE });
  },
};

export const ResultIdentifiedAlready = {
  parameters: { verification: { stage: 'sent', isOffered: false } },
  play: async ({ canvasElement }) => {
    const { dialog } = await openOn(canvasElement, 'Tu cuenta quedó identificada');

    await expect(await dialog.findByRole('button', { name: 'Listo' })).toBeEnabled();
    await expect(dialog.queryByRole('button', { name: 'Registrar mi rostro' })).toBeNull();
  },
};

export const ResultIdentifiedWhenTheDocumentCannotBeRead = {
  parameters: { verification: { stage: 'data', document: 'unavailable' } },
  play: async ({ canvasElement }) => {
    const { dialog } = await openOn(canvasElement, 'Frente de tu cédula');

    await photographBothSides(dialog);
    await accept(dialog, DOCUMENT_CONSENT);
    await click(dialog, 'Continuar');
    await seeHeading(dialog, 'Revisa y envía');
    await see(dialog, 'La lectura de documentos todavía no está disponible aquí');
  },
};

/* Ver-resultado-falta */

export const ResultOneStepLeft = {
  parameters: { verification: { stage: 'document' } },
  play: async ({ canvasElement, args }) => {
    const { dialog } = await openOn(canvasElement, 'Falta un paso');

    await see(dialog, 'Tu verificación quedó a medias. Puedes terminarla ahora o después.');
    await see(dialog, 'Sin registrar');
    await expect(await dialog.findByRole('button', { name: 'Registrar mi rostro' })).toBeEnabled();
    await click(dialog, 'Después');
    await expect(args.onClose).toHaveBeenCalled();
  },
};

export const ResultOnAPhone = {
  parameters: narrow({ verification: { stage: 'sent' } }),
  play: async ({ canvasElement }) => {
    const { dialog } = await openOn(canvasElement, 'Tu identidad quedó verificada');

    await expect(await dialog.findByRole('button', { name: 'Listo' })).toBeVisible();
  },
};

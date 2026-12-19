import { expect, fn, userEvent, waitFor, within } from '@storybook/test';
import { VeripassAccountSecurity } from '@components/security/account/VeripassAccountSecurity.component';
import { SECURITY_SECTIONS } from '@components/security/account/shared/security-flow';

import { NEW_KEY, WRONG_PASSWORD } from './security-service.fixture';
import { click, dialogOf, pageOf, pasteCode, securityDecorator, typeInto, withAccount } from './security-story.helpers';

export default {
  title: 'Security/account/VeripassAccountSecurity',
  component: VeripassAccountSecurity,
  parameters: { layout: 'fullscreen' },
  args: { locale: 'es', onChanged: fn(), onSignedOut: fn() },
  render: withAccount(VeripassAccountSecurity),
  decorators: [securityDecorator],
};

const fresh = (extra = {}) => ({ security: { isProofFresh: true, ...extra } });

/* The panel */

export const Panel = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Seguridad de tu cuenta' })).toBeVisible();
    await expect(await page.findByText('La cambiaste el 3 de diciembre de 2026')).toBeVisible();
    await expect(await page.findByText(/^2 passkeys\. Entras con tu huella/)).toBeVisible();
    await expect(await page.findByText('Activa con aplicación autenticadora')).toBeVisible();
    await expect(await page.findByText('Te quedan 8 de 10')).toBeVisible();
    await expect(await page.findByText('3 sesiones. Esta es Chrome en macOS')).toBeVisible();
    await expect(await page.findByText('2 navegadores donde ya entraste antes')).toBeVisible();
    await expect(await page.findByText('1 llave para tus herramientas')).toBeVisible();
    await expect(await page.findByText('2 aplicaciones actúan con tu cuenta')).toBeVisible();
    await expect(page.queryByRole('dialog')).toBeNull();
  },
};

export const PanelInEnglish = {
  args: { locale: 'en' },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Security of your account' })).toBeVisible();
    await expect(await page.findByText('You changed it on December 3, 2026')).toBeVisible();
    await expect(await page.findByText('You have 8 of 10 left')).toBeVisible();
    await expect(await page.findByText('3 sessions. This one is Chrome on macOS')).toBeVisible();
  },
};

export const OnlyPassword = {
  parameters: { security: { account: 'new' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText(/^Tu cuenta entra solo con contraseña/)).toBeVisible();
    await expect(await page.findByText('Ninguna todavía')).toBeVisible();
    await expect(await page.findByText('Desactivada')).toBeVisible();
    await expect(await page.findByRole('button', { name: 'Agregar passkey' })).toBeEnabled();
    await expect(await page.findByRole('button', { name: 'Activar' })).toBeEnabled();
    await expect(await page.findByText('Los recibes al activar la verificación en dos pasos')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Generar nuevos' })).toBeDisabled();
    await expect(await page.findByText('1 sesión. Esta es Chrome en macOS')).toBeVisible();
  },
};

export const RequiredByOrganization = {
  parameters: { security: { account: 'required' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText(/^Acme S\.A\.S\. exige verificación en dos pasos\. Mientras no tengas/)).toBeVisible();
    await expect(await page.findByText('Ninguna todavía. Con una passkey no necesitas el segundo paso')).toBeVisible();
    await expect(await page.findByText('Con código por correo, porque tu organización la exige')).toBeVisible();
    await expect(await page.findByRole('button', { name: 'Agregar un método' })).toBeEnabled();
    await expect(await page.findByText('Los recibes al activar un método propio')).toBeVisible();
    await expect(page.queryByText(/^Tu cuenta entra solo con contraseña/)).toBeNull();
  },
};

export const ManagedByProvider = {
  parameters: { security: { account: 'provider' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText(/^Entras con la cuenta de Microsoft Entra de Acme S\.A\.S\./)).toBeVisible();
    await expect(await page.findByText('Microsoft Entra de Acme S.A.S.')).toBeVisible();
    await expect(await page.findByRole('button', { name: 'Cambiar contraseña' })).toBeDisabled();
    await expect(page.queryByText('Passkeys')).toBeNull();
    await expect(page.queryByText('Verificación en dos pasos')).toBeNull();
    await expect(await page.findByText('Sesiones abiertas')).toBeVisible();
  },
};

export const OnAPhone = {
  parameters: { width: 375 },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('Cómo entras y dónde tienes sesión abierta.')).toBeVisible();
    await expect(page.getByText('Cómo entras, dónde tienes sesión abierta y qué herramientas usan tu cuenta.')).not.toBeVisible();
    await expect(await page.findByText('Te quedan 8 de 10')).toBeVisible();
    await expect(await page.findByText('2 passkeys')).toBeVisible();
    await expect(await page.findByText('3 sesiones')).toBeVisible();
    await expect(page.getByText('3 sesiones. Esta es Chrome en macOS')).not.toBeVisible();
    await expect(canvasElement.ownerDocument.documentElement.scrollWidth).toBeLessThanOrEqual(
      canvasElement.ownerDocument.documentElement.clientWidth,
    );
  },
};

export const AListFails = {
  args: { defaultOpen: SECURITY_SECTIONS.sessions },
  parameters: { security: { failing: ['sessions'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('No pudimos cargar esto. Inténtalo de nuevo.')).toBeVisible();
    await expect(await page.findByRole('button', { name: 'Intentar de nuevo' })).toBeEnabled();
    await expect(await page.findByText('Te quedan 8 de 10')).toBeVisible();
  },
};

/* Two steps */

export const TwoStepOpened = {
  args: { defaultOpen: SECURITY_SECTIONS.twoStep },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('Activa. Al entrar con contraseña te pedimos un segundo paso')).toBeVisible();
    await expect(await page.findByText('Google Authenticator. Agregada el 3 de diciembre de 2026')).toBeVisible();
    await expect(await page.findByText('la***@acme.co. Agregado el 10 de diciembre de 2026')).toBeVisible();
    await expect(await page.findByRole('button', { name: 'Agregar un método' })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Cerrar: Verificación en dos pasos' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  },
};

export const ChooseAMethod = {
  args: { defaultOpen: SECURITY_SECTIONS.twoStep },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Agregar un método');

    const dialog = await dialogOf(page, 'Agregar un segundo paso');

    await expect(dialog.getByText('Elige con qué quieres confirmar que eres tú al entrar.')).toBeVisible();
    await expect(dialog.getByRole('button', { name: /^Aplicación autenticadora/ })).toBeEnabled();
    await expect(dialog.getByRole('button', { name: /^Código por correo/ })).toBeDisabled();
    await expect(dialog.getByRole('button', { name: /^Código por mensaje de texto/ })).toBeEnabled();
    await expect(dialog.getByText(/^Recomendamos la aplicación autenticadora/)).toBeVisible();
  },
};

const startAuthenticator = async (canvasElement) => {
  const page = pageOf(canvasElement);

  await click(page, 'Activar');

  const proof = await dialogOf(page, 'Confirma que eres tú');

  await typeInto(await proof.findByLabelText('Contraseña'), 'a long passphrase');
  await click(proof, 'Confirmar');

  return { page, setup: await dialogOf(page, 'Configura tu aplicación autenticadora') };
};

export const TurnOnWithAuthenticator = {
  parameters: { security: { account: 'new' } },
  play: async ({ canvasElement, args }) => {
    const { page, setup } = await startAuthenticator(canvasElement);

    await expect(setup.getByText('Paso 1 de 3')).toBeVisible();
    await expect(setup.getByRole('img', { name: 'Código QR para tu aplicación autenticadora' })).toBeVisible();
    await expect(setup.getByLabelText('Clave de la aplicación autenticadora')).toHaveTextContent(
      'JBSW Y3DP EHPK 3PXP K4YT QMJS GE2D GNBV',
    );
    await expect(setup.getByRole('button', { name: 'Confirmar' })).toBeDisabled();
    await pasteCode(setup);
    await click(setup, 'Confirmar');

    const codes = await dialogOf(page, 'Guarda tus códigos de recuperación');

    await expect(codes.getByText('Paso 3 de 3')).toBeVisible();
    await expect(codes.getByRole('list', { name: 'Códigos de recuperación' }).children).toHaveLength(10);
    await expect(codes.queryByRole('button', { name: 'Cerrar' })).toBeNull();
    await expect(codes.getByRole('button', { name: 'Listo' })).toBeDisabled();
    await userEvent.click(codes.getByLabelText('Ya los guardé en un lugar seguro'));
    await click(codes, 'Listo');

    await waitFor(() => expect(page.queryByRole('dialog')).toBeNull());
    await expect(
      await page.findByText(/^La verificación en dos pasos quedó activa\. Te pediremos un código de tu aplicación/),
    ).toBeVisible();
    await expect(await page.findByText('Te quedan 10 de 10')).toBeVisible();
    await expect(await page.findByText('Activa con aplicación autenticadora')).toBeVisible();
    await expect(page.queryByText(/^Tu cuenta entra solo con contraseña/)).toBeNull();
    await expect(args.onChanged).toHaveBeenCalledWith({
      section: 'two_step',
      change: 'added',
      kind: 'authenticator',
      isFirst: true,
    });
  },
};

export const AuthenticatorCodeDoesNotMatch = {
  parameters: { security: { account: 'new' } },
  play: async ({ canvasElement }) => {
    const { setup } = await startAuthenticator(canvasElement);

    await pasteCode(setup, '000000');
    await click(setup, 'Confirmar');
    await expect(await setup.findByText('Ese código no coincide. Espera a que la aplicación muestre uno nuevo.')).toBeVisible();
    await expect(setup.getByText('Configura tu aplicación autenticadora')).toBeVisible();
  },
};

export const ProofIsWrong = {
  parameters: { security: { account: 'new' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Activar');

    const proof = await dialogOf(page, 'Confirma que eres tú');

    await typeInto(await proof.findByLabelText('Contraseña'), WRONG_PASSWORD);
    await click(proof, 'Confirmar');
    await expect(await proof.findByText('Esa contraseña no es correcta.')).toBeVisible();
    await click(proof, 'Cancelar');
    await waitFor(() => expect(page.queryByRole('dialog')).toBeNull());
    await expect(await page.findByText('Desactivada')).toBeVisible();
  },
};

export const AddACodeByTextMessage = {
  args: { defaultOpen: SECURITY_SECTIONS.twoStep },
  parameters: fresh(),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Agregar un método');
    await click(await dialogOf(page, 'Agregar un segundo paso'), /^Código por mensaje de texto/);

    const phone = await dialogOf(page, 'Confirma tu teléfono');

    await typeInto(await phone.findByLabelText('Número de teléfono, con código de país'), '+57 300 555 4821');
    await click(phone, 'Enviar el código');

    const lead = await page.findByText('Escribe el código de 6 dígitos que enviamos a *** *** 4821.');
    const sent = within(lead.closest('[role="dialog"]'));

    await waitFor(() => expect(lead).toBeVisible(), { timeout: 5000 });
    await pasteCode(sent);
    await click(sent, 'Confirmar');
    await waitFor(() => expect(page.queryByRole('dialog')).toBeNull());
    await expect(await page.findByText(/^\*\*\* \*\*\* 4821\. Agregado el/)).toBeVisible();
    await expect(await page.findByText('El método quedó agregado.')).toBeVisible();
  },
};

export const RemoveAMethod = {
  args: { defaultOpen: SECURITY_SECTIONS.twoStep },
  parameters: fresh(),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Quitar: Aplicación autenticadora');

    const dialog = await dialogOf(page, 'Quitar la aplicación autenticadora');

    await expect(
      dialog.getByText('Te queda el código por correo como segundo paso. Los códigos de recuperación siguen sirviendo.'),
    ).toBeVisible();
    await click(dialog, 'Quitar');
    await waitFor(() => expect(page.queryByText(/^Google Authenticator/)).toBeNull());
    await expect(await page.findByText('El método se quitó.')).toBeVisible();
  },
};

export const RemoveTheOnlyMethodRequired = {
  args: { defaultOpen: SECURITY_SECTIONS.twoStep },
  parameters: fresh({ account: 'requiredWithOne' }),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Quitar: Aplicación autenticadora');

    const dialog = await dialogOf(page, 'Quitar tu único segundo paso');

    await expect(dialog.getByText(/^Acme S\.A\.S\. exige verificación en dos pasos\. Si lo quitas/)).toBeVisible();
    await expect(dialog.getByText('Tus códigos de recuperación dejan de servir.')).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Cancelar' })).toBeEnabled();
  },
};

/* Recovery codes */

export const GenerateNewCodes = {
  parameters: fresh(),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Generar nuevos');
    await click(await dialogOf(page, 'Generar códigos nuevos'), 'Generar');

    const codes = await dialogOf(page, 'Tus códigos nuevos');

    await expect(codes.getByText(/^Los anteriores dejaron de servir/)).toBeVisible();
    await expect(codes.queryByText(/^Paso/)).toBeNull();
    await expect(codes.getByRole('button', { name: 'Copiar' })).toBeEnabled();
    await expect(codes.getByRole('button', { name: 'Descargar' })).toBeEnabled();
    await userEvent.click(codes.getByLabelText('Ya los guardé en un lugar seguro'));
    await click(codes, 'Listo');
    await expect(await page.findByText('Te quedan 10 de 10')).toBeVisible();
  },
};

/* Passkeys */

export const PasskeysOpened = {
  args: { defaultOpen: SECURITY_SECTIONS.passkeys },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('Entras con tu huella, tu rostro o el PIN del dispositivo, sin contraseña')).toBeVisible();
    await expect(await page.findByText('MacBook de Laura')).toBeVisible();
    await expect(await page.findByText(/^Creada el 3 de diciembre de 2026\. Usada /)).toBeVisible();
    await expect(await page.findByText('Creada el 11 de diciembre de 2026. Usada hace 4 días')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Agregar passkey' })).toBeEnabled();
  },
};

const nameAPasskey = async (canvasElement) => {
  const page = pageOf(canvasElement);

  await click(page, 'Agregar passkey');

  const dialog = await dialogOf(page, 'Agregar una passkey');

  await expect(dialog.getByText(/Veripass nunca recibe tu huella ni tu rostro\.$/)).toBeVisible();
  await typeInto(await dialog.findByLabelText('Nombre para reconocerla'), 'Portátil del trabajo');
  await click(dialog, 'Continuar');

  return page;
};

export const AddAPasskey = {
  args: { defaultOpen: SECURITY_SECTIONS.passkeys },
  parameters: fresh(),
  play: async ({ canvasElement }) => {
    const page = await nameAPasskey(canvasElement);

    await expect(await page.findByText('Portátil del trabajo')).toBeVisible();
    await expect(await page.findByText('La passkey quedó agregada. Ya puedes entrar con ella.')).toBeVisible();
    await waitFor(() => expect(page.queryByRole('dialog')).toBeNull());
  },
};

export const PasskeyWasNotCreated = {
  args: { defaultOpen: SECURITY_SECTIONS.passkeys },
  parameters: fresh({ passkeyResult: 'cancelled' }),
  play: async ({ canvasElement }) => {
    const page = await nameAPasskey(canvasElement);
    const dialog = await dialogOf(page, 'No se creó la passkey');

    await expect(dialog.getByText('Tu dispositivo canceló la operación o se agotó el tiempo. No se guardó nada.')).toBeVisible();
    await expect(dialog.getByText(/^Si este navegador no admite passkeys/)).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Intentar de nuevo' })).toBeEnabled();
    await expect(page.queryByText('Portátil del trabajo')).toBeNull();
  },
};

export const BrowserWithoutPasskeys = {
  parameters: { security: { account: 'new', passkeyResult: 'unsupported' } },
  play: async ({ canvasElement }) => {
    const button = await pageOf(canvasElement).findByRole('button', { name: 'Agregar passkey' });

    await expect(button).toBeDisabled();
    await expect(button).toHaveAttribute('title', 'Este navegador no admite passkeys');
  },
};

/* Password and "Confirm it is you" */

const typeNewPassword = async (canvasElement, password = 'una frase bien larga') => {
  const page = pageOf(canvasElement);

  await click(page, 'Cambiar: Contraseña');

  const dialog = await dialogOf(page, 'Cambiar la contraseña');

  await expect(dialog.getByText('Al guardarla se cierran tus sesiones en los demás dispositivos.')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Guardar contraseña' })).toBeDisabled();
  await typeInto(await dialog.findByLabelText('Contraseña nueva'), password);
  await typeInto(dialog.getByLabelText('Repite la contraseña'), password);
  await click(dialog, 'Guardar contraseña');

  return page;
};

export const ChangeThePassword = {
  play: async ({ canvasElement }) => {
    const page = await typeNewPassword(canvasElement);
    const proof = await dialogOf(page, 'Confirma que eres tú');

    await expect(proof.getByText('Antes de cambiar la seguridad de tu cuenta necesitamos comprobarlo de nuevo.')).toBeVisible();
    await expect(await proof.findByRole('button', { name: 'Usar mi passkey' })).toBeEnabled();
    await expect(proof.getByRole('button', { name: /^Código por correo.*la\*\*\*@acme\.co/ })).toBeEnabled();
    await expect(proof.getByRole('button', { name: /^Código de recuperación/ })).toBeEnabled();
    await click(proof, /^Aplicación autenticadora/);
    await expect(await proof.findByText('Escribe el código de 6 dígitos de tu aplicación autenticadora.')).toBeVisible();
    await expect(proof.getByRole('button', { name: 'Usar otro método' })).toBeEnabled();
    await pasteCode(proof);
    await click(proof, 'Confirmar');

    await waitFor(() => expect(page.queryByRole('dialog')).toBeNull());
    await expect(await page.findByText('Tu contraseña cambió. Cerramos tus sesiones en los demás dispositivos.')).toBeVisible();
    await expect(await page.findByText('1 sesión. Esta es Chrome en macOS')).toBeVisible();
  },
};

export const ProveWithAPasskey = {
  play: async ({ canvasElement }) => {
    const page = await typeNewPassword(canvasElement);

    await click(await dialogOf(page, 'Confirma que eres tú'), 'Usar mi passkey');
    await waitFor(() => expect(page.queryByRole('dialog')).toBeNull());
    await expect(await page.findByText('Tu contraseña cambió. Cerramos tus sesiones en los demás dispositivos.')).toBeVisible();
  },
};

export const PasswordIsRefused = {
  parameters: fresh(),
  play: async ({ canvasElement }) => {
    const page = await typeNewPassword(canvasElement, 'password');
    const dialog = await dialogOf(page, 'Cambiar la contraseña');

    await expect(await dialog.findByText('Esa contraseña no se puede usar. Elige una más larga o menos común.')).toBeVisible();
  },
};

/* Sessions and devices */

export const SessionsOpened = {
  args: { defaultOpen: SECURITY_SECTIONS.sessions },
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('Colombia. Activa ahora')).toBeVisible();
    await expect(await page.findByText('Esta sesión')).toBeVisible();
    await expect(await page.findByText('Colombia. Último uso hace 2 horas')).toBeVisible();
    await expect(await page.findByText('Colombia. Último uso el 1 de diciembre de 2026')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cerrar la sesión de Chrome en macOS' })).toBeDisabled();
    await click(page, 'Cerrar la sesión de Safari en iPhone');
    await waitFor(() => expect(page.queryByText('Safari en iPhone')).toBeNull());
    await expect(await page.findByText('Esa sesión se cerró.')).toBeVisible();
    await expect(args.onSignedOut).not.toHaveBeenCalled();
  },
};

export const CloseEverySession = {
  args: { defaultOpen: SECURITY_SECTIONS.sessions },
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Cerrar todas las sesiones');

    const dialog = await dialogOf(page, 'Cerrar todas las sesiones');

    await expect(
      dialog.getByText('Se cierran las 3 sesiones, también esta. Tendrás que entrar de nuevo en cada dispositivo.'),
    ).toBeVisible();
    await click(dialog, 'Cerrar todas');
    await waitFor(() => expect(args.onSignedOut).toHaveBeenCalledTimes(1));
  },
};

export const DevicesOpened = {
  args: { defaultOpen: SECURITY_SECTIONS.devices },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('Este navegador')).toBeVisible();
    await expect(await page.findByText(/^Recordado desde el 3 de diciembre de 2026\. Visto /)).toBeVisible();
    await expect(await page.findByText(/^Un navegador recordado no abre tu cuenta\./)).toBeVisible();
    await click(page, 'Olvidar Safari en iPhone');
    await waitFor(() => expect(page.queryByText(/^Recordado desde el 11 de diciembre/)).toBeNull());
  },
};

/* Personal keys */

export const KeysOpened = {
  args: { defaultOpen: SECURITY_SECTIONS.personalKeys },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('Scripts de conciliación')).toBeVisible();
    await expect(await page.findByText('vpk_…7f2a. Acme S.A.S. Vence el 18 de marzo de 2027. Usada ayer')).toBeVisible();
    await expect(await page.findByText(/^Una llave personal actúa como tú/)).toBeVisible();
  },
};

export const CreateAKey = {
  args: { defaultOpen: SECURITY_SECTIONS.personalKeys },
  parameters: fresh(),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Crear una llave');

    const dialog = await dialogOf(page, 'Crear una llave personal');

    await expect(dialog.getByRole('button', { name: 'Crear llave' })).toBeDisabled();
    await typeInto(await dialog.findByLabelText('Nombre'), 'Reportes semanales');
    await waitFor(() => expect(dialog.getByRole('combobox', { name: 'Organización' })).toHaveValue('Acme S.A.S.'));
    await expect(dialog.getByRole('combobox', { name: 'Vence en' })).toHaveValue('90 días');
    await expect(dialog.getByText('Como máximo un año.')).toBeVisible();
    await userEvent.click(dialog.getByRole('combobox', { name: 'Permisos' }));
    await userEvent.click(await page.findByRole('option', { name: 'Leer miembros' }));
    await expect(await dialog.findByLabelText('Quitar Leer miembros')).toBeVisible();
    await click(dialog, 'Crear llave');

    const created = await dialogOf(page, 'Copia tu llave ahora');

    await expect(created.getByLabelText('Llave personal')).toHaveTextContent(NEW_KEY);
    await expect(created.getByText(/^Quien tenga esta llave actúa como tú en Acme S\.A\.S\./)).toBeVisible();
    await expect(created.queryByRole('button', { name: 'Cerrar' })).toBeNull();
    await click(created, 'Listo');
    await expect(await page.findByText('Reportes semanales')).toBeVisible();
  },
};

/* A person who signs in with the password of a directory proves it again with that same password. */

const askForAKey = async (canvasElement) => {
  const page = pageOf(canvasElement);

  await click(page, 'Crear una llave');

  const dialog = await dialogOf(page, 'Crear una llave personal');

  await typeInto(await dialog.findByLabelText('Nombre'), 'Reportes semanales');
  await userEvent.click(dialog.getByRole('combobox', { name: 'Permisos' }));
  await userEvent.click(await page.findByRole('option', { name: 'Leer miembros' }));
  await click(dialog, 'Crear llave');

  return { page, proof: await dialogOf(page, 'Confirma que eres tú') };
};

export const ProofWithTheDirectoryPassword = {
  args: { defaultOpen: SECURITY_SECTIONS.personalKeys },
  parameters: { security: { account: 'directory' } },
  play: async ({ canvasElement }) => {
    const { page, proof } = await askForAKey(canvasElement);
    const field = await proof.findByLabelText('Contraseña del directorio');

    await expect(proof.getByText('Antes de cambiar la seguridad de tu cuenta necesitamos comprobarlo de nuevo.')).toBeVisible();
    await expect(proof.getByText('La misma con la que entras a tu equipo de trabajo. Veripass no la guarda.')).toBeVisible();
    await expect(proof.getByRole('button', { name: 'Usar otro método' })).toBeVisible();
    await typeInto(field, WRONG_PASSWORD);
    await click(proof, 'Confirmar');
    await expect(await proof.findByText('Esa contraseña no es correcta.')).toBeVisible();
    await userEvent.clear(field);
    await typeInto(field, 'the passphrase of the office');
    await click(proof, 'Confirmar');
    await dialogOf(page, 'Copia tu llave ahora');
  },
};

export const ProofWithACodeWhenThereIsNoPassword = {
  args: { defaultOpen: SECURITY_SECTIONS.personalKeys },
  parameters: { security: { account: 'noPassword' } },
  play: async ({ canvasElement }) => {
    const { page, proof } = await askForAKey(canvasElement);

    await expect(page.getByText('Tu cuenta no tiene contraseña')).toBeVisible();
    await expect(page.queryByText(/^Tu cuenta entra solo con contraseña/)).toBeNull();
    await expect(proof.queryByLabelText('Contraseña')).toBeNull();
    await userEvent.click(await proof.findByRole('button', { name: /Código por correo/ }));
    await expect(await proof.findByText(/l\*\*\*@acme\.co/)).toBeVisible();
    await pasteCode(proof);
    await click(proof, 'Confirmar');
    await dialogOf(page, 'Copia tu llave ahora');
  },
};

export const ProofWhenTheDirectoryIsOff = {
  args: { defaultOpen: SECURITY_SECTIONS.personalKeys },
  parameters: { security: { account: 'directoryOff' } },
  play: async ({ canvasElement }) => {
    const { proof } = await askForAKey(canvasElement);

    await expect(await proof.findByText(/^Ahora no hay forma de confirmar que eres tú/)).toBeVisible();
    await expect(proof.queryByLabelText('Contraseña del directorio')).toBeNull();
    await expect(proof.queryByLabelText('Contraseña')).toBeNull();
  },
};

export const RevokeAKey = {
  args: { defaultOpen: SECURITY_SECTIONS.personalKeys },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Revocar Scripts de conciliación');

    const dialog = await dialogOf(page, 'Revocar «Scripts de conciliación»');

    await expect(
      dialog.getByText('Deja de funcionar de inmediato. Las herramientas que la usan pierden el acceso.'),
    ).toBeVisible();
    await click(dialog, 'Revocar');
    await waitFor(() => expect(page.queryByText('Scripts de conciliación')).toBeNull());
  },
};

/* Connected applications */

export const ApplicationsOpened = {
  args: { defaultOpen: SECURITY_SECTIONS.connectedApps },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('Claude')).toBeVisible();
    await expect(await page.findByText('En Acme S.A.S.')).toBeVisible();
    await expect(await page.findByText('Puede ver tu perfil, leer flujos de trabajo y ejecutar flujos de trabajo')).toBeVisible();
    await expect(await page.findByText('Conectada el 12 de diciembre de 2026')).toBeVisible();
    await expect(await page.findByText('En tu cuenta personal')).toBeVisible();
  },
};

export const NoApplications = {
  args: { defaultOpen: SECURITY_SECTIONS.connectedApps },
  parameters: { security: { account: 'new' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(
      await page.findByText('Ninguna aplicación usa tu cuenta. Cuando permitas una, aparece aquí y la puedes desconectar.'),
    ).toBeVisible();
  },
};

export const DisconnectAnApplication = {
  args: { defaultOpen: SECURITY_SECTIONS.connectedApps },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Desconectar Claude');

    const dialog = await dialogOf(page, 'Desconectar Claude');

    await expect(
      dialog.getByText('Pierde el acceso a Acme S.A.S. de inmediato. Para volver a usarla tendrás que permitirla otra vez.'),
    ).toBeVisible();
    await click(dialog, 'Desconectar');
    await waitFor(() => expect(page.queryByText('En Acme S.A.S.')).toBeNull());
    await expect(await page.findByText('Veripass para navegador')).toBeVisible();
  },
};

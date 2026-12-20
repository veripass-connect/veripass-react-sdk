import { expect, fn, userEvent, waitFor } from '@storybook/test';
import { VeripassVault } from '@components/vault/personal/VeripassVault.component';

import { securityDecorator } from '../security/account/security-story.helpers';
import {
  NARROW,
  SETTLE,
  WIDE,
  atWidth,
  buttonOf,
  click,
  dialogOf,
  pageOf,
  see,
  tab,
  typeInto,
  unlock,
  unlockWithPasskey,
  vaultLoader,
  withVault,
} from './vault-story.helpers';

/**
 * The personal vault, one story per approved board: 394 to 419 at the width of the phone, 420 to 425
 * on the desktop. The fixture is the one of the boards: 24 items, 3 to review, 3 codes.
 */
export default {
  title: 'Vault/VeripassVault',
  component: VeripassVault,
  parameters: { layout: 'fullscreen', width: NARROW, vault: { personal: 'locked' } },
  args: { locale: 'es', onEvent: fn(), person: { email: 'laura.gomez@acme.co', name: 'Laura' } },
  loaders: [vaultLoader],
  render: withVault(VeripassVault),
  decorators: [securityDecorator],
};

const STRONG_PHRASE = 'tejado violeta lento brújula';
const RECOVERY_KEY = /^[A-Z0-9]{4}(-[A-Z0-9]{4}){5}$/;

/** The kit downloads a file: the stories keep it in memory, so nothing lands on the disk. */
const withoutDownloads = async (action) => {
  const original = HTMLAnchorElement.prototype.click;

  HTMLAnchorElement.prototype.click = function keepInMemory() {
    return this.download ? undefined : original.call(this);
  };

  try {
    await action();
  } finally {
    HTMLAnchorElement.prototype.click = original;
  }
};

const toPhrase = async (page) => {
  await click(page, 'Crear mi bóveda');
  await see(page, 'Crea la frase que abre tu bóveda');
};

const toKit = async (page) => {
  await toPhrase(page);
  await typeInto(page, 'Frase maestra', STRONG_PHRASE);
  await typeInto(page, 'Repite la frase', STRONG_PHRASE);
  await click(page, 'Continuar');
  await see(page, 'Guarda tu kit de recuperación');
};

const toKitDownloaded = async (page) => {
  await toKit(page);
  await withoutDownloads(() => click(page, 'Descargar el kit'));
  await see(page, /Descargaste el kit el/);
};

const toConfirm = async (page) => {
  await toKitDownloaded(page);
  await click(page, 'Continuar');
  await see(page, 'Comprueba que guardaste el kit');
};

const openList = async (page) => {
  await unlockWithPasskey(page);
  await see(page, 'Banco Andino, empresas');
};

const openEntry = async (page, name) => {
  await openList(page);
  await userEvent.click(await see(page, name));
};

/* -----------------------------------------------------
 * 394 to 403: before it exists, creating it and opening it
 * ----------------------------------------------------- */

export const B394Intro = {
  name: '394 Antes de crearla',
  parameters: { vault: { personal: 'none' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await see(page, 'Contraseñas y notas seguras');
    await see(page, 'Cifrada en tu dispositivo');
    await buttonOf(page, 'Crear mi bóveda');
  },
};

export const B395Phrase = {
  name: '395 Crear, frase maestra',
  parameters: { vault: { personal: 'none' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await toPhrase(page);
    await see(page, 'Paso 1 de 3. Tu frase maestra');
    await typeInto(page, 'Frase maestra', STRONG_PHRASE);
    await see(page, 'Fuerte');
  },
};

export const B396WeakPhrase = {
  name: '396 Crear, frase débil',
  parameters: { vault: { personal: 'none' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await toPhrase(page);
    await typeInto(page, 'Frase maestra', 'acme2026');
    await see(page, 'Débil');
    await see(page, 'Se adivina rápido');
  },
};

export const B397Kit = {
  name: '397 Crear, kit de recuperación',
  parameters: { vault: { personal: 'none' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await toKit(page);
    await see(page, 'Paso 2 de 3. Tu kit de recuperación');
  },
};

export const B398KitDownloaded = {
  name: '398 Crear, kit descargado',
  parameters: { vault: { personal: 'none' } },
  play: async ({ canvasElement }) => {
    await toKitDownloaded(pageOf(canvasElement));
  },
};

export const B399Confirm = {
  name: '399 Crear, confirmar el kit',
  parameters: { vault: { personal: 'none' } },
  play: async ({ canvasElement }) => {
    await toConfirm(pageOf(canvasElement));
  },
};

export const B400Creating = {
  name: '400 Creando las llaves',
  parameters: { vault: { personal: 'none', isSlowCreate: true } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await toKitDownloaded(page);

    const key = (await page.findAllByText(RECOVERY_KEY, {}, { timeout: SETTLE }))[0].textContent.trim();

    await click(page, 'Continuar');
    await see(page, 'Comprueba que guardaste el kit');
    await typeInto(page, 'Último grupo', key.split('-').pop());
    await userEvent.click((await page.findAllByRole('checkbox', {}, { timeout: SETTLE }))[0]);
    await click(page, 'Crear la bóveda');
    await see(page, 'Creando tus llaves en este dispositivo');
  },
};

const locked = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await see(page, 'Tu bóveda está bloqueada');
    await see(page, '24 elementos. Se abre en este dispositivo.');
    await buttonOf(page, 'Abrir con passkey');
  },
};
export const B401Locked = { name: '401 Bloqueada', ...locked };

export const B402WrongPhrase = {
  name: '402 Frase incorrecta',
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await unlock(page, 'not the phrase');
    await see(page, 'La frase no abre la bóveda. Revisa mayúsculas y espacios.');
  },
};

export const B403Recover = {
  name: '403 Abrir con el kit',
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Usar mi kit de recuperación');
    await see(page, 'Abre tu bóveda con el kit');
  },
};

/* -----------------------------------------------------
 * 404 to 419: the open vault on the phone
 * ----------------------------------------------------- */

export const B404List = {
  name: '404 Lista',
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await openList(page);
    await see(page, 'Todo 24');
    await see(page, '3 contraseñas débiles o repetidas.');
    await see(page, '24 elementos. Se bloquea tras 15 minutos sin uso.');
    await expect(args.onEvent).toHaveBeenCalledWith('vault.unlocked', expect.anything());
  },
};

export const B405Codes = {
  name: '405 Códigos de 6 dígitos',
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await openList(page);
    await tab(page, 'Códigos 3');
    await see(page, 'Consola de la nube');
    await see(page, 'Tocar un código lo copia. El siguiente aparece cuando el anillo se vacía.');
  },
};

export const B406Item = {
  name: '406 Elemento abierto',
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await openEntry(page, 'Banco Andino, empresas');
    await see(page, 'Token físico en el cajón de tesorería');
    await see(page, 'Cambiada el 2 de diciembre de 2026. Creada el 4 de mayo de 2026.');
  },
};

const toEdit = async (page) => {
  await openEntry(page, 'Banco Andino, empresas');
  await click(page, 'Editar');

  return dialogOf(page, 'Editar elemento');
};

export const B407Edit = {
  name: '407 Editar, datos',
  play: async ({ canvasElement }) => {
    const dialog = await toEdit(pageOf(canvasElement));
    const label = canvasElement.ownerDocument.querySelector('label[for="veripass-vault-edit-password"]');

    await see(dialog, 'Sitios donde se rellena');
    await buttonOf(dialog, 'Generar una contraseña');
    await expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth);
  },
};

export const B408EditCode = {
  name: '408 Editar, código de 6 dígitos',
  play: async ({ canvasElement }) => {
    const dialog = await toEdit(pageOf(canvasElement));

    await tab(dialog, 'Código de 6 dígitos');
    await see(dialog, /Agrega la semilla que te da el sitio/);
  },
};

export const B409Generator = {
  name: '409 Generador de contraseñas',
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const dialog = await toEdit(page);

    await click(dialog, 'Generar una contraseña');
    await dialogOf(page, 'Generar una contraseña');
  },
};

export const B410Note = {
  name: '410 Nota segura',
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await openEntry(page, 'Wifi de la oficina');
    await buttonOf(page, 'Mostrar todo');
    await see(page, 'Cambiada el 11 de noviembre de 2026.');
  },
};

export const B411Report = {
  name: '411 Débiles o repetidas',
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await openList(page);
    await click(page, 'Revisarlas');
    await see(page, 'Contraseñas para cambiar');
    await see(page, /15 contraseñas están bien/);
  },
};

const toImport = async (page, isWide = false) => {
  await openList(page);

  if (isWide) {
    await click(page, 'Importar');
  } else {
    await click(page, 'Agregar');
    await userEvent.click(await page.findByRole('menuitem', { name: 'Importar de otro gestor' }, { timeout: SETTLE }));
  }

  return dialogOf(page, 'Importar a tu bóveda');
};

const uploadInto = async (dialog, { source, name, text, type }) => {
  await userEvent.click(await see(dialog, source));

  const input = dialog.getByLabelText('Elige el archivo exportado', { selector: 'input' });

  await userEvent.upload(input, new File([text], name, { type }));
};

const BITWARDEN_EXPORT = JSON.stringify({
  encrypted: false,
  items: [
    {
      type: 1,
      name: 'Portal de proveedores',
      login: { uris: [{ uri: 'https://proveedores.acme.co' }], username: 'laura.gomez', password: 'Vb6#pT9!xQ2mK4wz' },
    },
    {
      type: 1,
      name: 'Correo de Acme',
      login: { uris: [{ uri: 'https://mail.acme.co' }], username: 'laura.gomez@acme.co', password: 'Acme-Nomina-2026!' },
    },
    { type: 1, name: 'Intranet antigua', login: { uris: [], username: 'lgomez', password: 'Ir4$wN7@zK1tP8qv' } },
    { type: 2, name: 'Clave del archivador', notes: 'Combinación: 4-18-27', secureNote: { type: 0 } },
  ],
});

export const B412ImportChoose = {
  name: '412 Importar, origen',
  play: async ({ canvasElement }) => {
    const dialog = await toImport(pageOf(canvasElement));

    await see(dialog, 'Paso 1 de 2. Origen y archivo');
    await see(dialog, 'Bitwarden');
  },
};

export const B413ImportReview = {
  name: '413 Importar, revisar',
  play: async ({ canvasElement }) => {
    const dialog = await toImport(pageOf(canvasElement));

    await uploadInto(dialog, {
      source: 'Bitwarden',
      name: 'bitwarden_export_20261219.json',
      text: BITWARDEN_EXPORT,
      type: 'application/json',
    });
    await see(dialog, /Leímos bitwarden_export_20261219\.json/);
    await click(dialog, 'Continuar');
    await see(dialog, 'Paso 2 de 2. Revisar');
  },
};

export const B414ImportFailed = {
  name: '414 Importar, archivo que no corresponde',
  play: async ({ canvasElement }) => {
    const dialog = await toImport(pageOf(canvasElement));

    await uploadInto(dialog, {
      source: 'LastPass',
      name: 'lastpass_export.csv',
      text: 'title,login,secret\nBanco,laura,x\n',
      type: 'text/csv',
    });
    await see(dialog, /no tiene las columnas de LastPass/);
  },
};

export const B415Empty = {
  name: '415 Vacía',
  parameters: { vault: { personal: 'empty' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await unlockWithPasskey(page);
    await see(page, 'Tu bóveda está vacía');
    await buttonOf(page, 'Importar');
  },
};

export const B416Loading = {
  name: '416 Cargando',
  parameters: { vault: { personal: 'slow' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await unlockWithPasskey(page);
    await see(page, 'Descifrando en este dispositivo…');
  },
};

export const B417Failed = {
  name: '417 No se pudo cargar',
  parameters: { vault: { personal: 'failed' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await see(page, 'No pudimos traer tu bóveda');
    await buttonOf(page, 'Reintentar');
  },
};

export const B418Autolocked = {
  name: '418 Se bloqueó sola',
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const realNow = Date.now;

    await openList(page);
    Date.now = () => realNow() + 16 * 60000;
    await new Promise((resolve) => setTimeout(resolve, 2500));
    Date.now = realNow;
    await see(page, 'Se bloqueó tras 15 minutos sin uso. Puedes cambiar el tiempo en los ajustes de la bóveda.');
  },
};

const settings = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await openList(page);
    await click(page, 'Ajustes de la bóveda');
    await see(page, 'Cómo se abre');
    await see(page, 'Activo en este celular');
  },
};
export const B419Settings = { name: '419 Ajustes', ...settings };

/* -----------------------------------------------------
 * 420 to 425: the desktop
 * ----------------------------------------------------- */

export const B420Desk = atWidth(
  {
    name: '420 Escritorio, lista y elemento',
    play: async ({ canvasElement }) => {
      const page = pageOf(canvasElement);

      await openList(page);
      await buttonOf(page, 'Importar');
      await see(page, 'Token físico en el cajón de tesorería');
    },
  },
  WIDE,
);

export const B421DeskCreate = atWidth(
  {
    name: '421 Escritorio, crear',
    parameters: { vault: { personal: 'none' } },
    play: async ({ canvasElement }) => {
      await toPhrase(pageOf(canvasElement));
    },
  },
  WIDE,
);

export const B422DeskLocked = atWidth({ name: '422 Escritorio, bloqueada', ...locked }, WIDE);

export const B423DeskEdit = atWidth(
  {
    name: '423 Escritorio, editar',
    play: async ({ canvasElement }) => {
      const page = pageOf(canvasElement);

      await openList(page);
      await click(page, 'Editar');
      await dialogOf(page, 'Editar elemento');
    },
  },
  WIDE,
);

export const B424DeskReport = atWidth({ ...B411Report, name: '424 Escritorio, débiles o repetidas' }, WIDE);

export const B425DeskImport = atWidth(
  {
    name: '425 Escritorio, importar',
    play: async ({ canvasElement }) => {
      await toImport(pageOf(canvasElement), true);
    },
  },
  WIDE,
);

export const DeskSettings = atWidth({ name: 'Escritorio, ajustes', ...settings }, WIDE);

/* What the boards do not draw */

export const Unsupported = {
  name: 'Navegador sin soporte',
  parameters: { vault: { personal: 'unsupported' } },
  play: async ({ canvasElement }) => {
    await see(pageOf(canvasElement), 'Este navegador no puede abrir la bóveda');
  },
};

export const WithoutPasskey = {
  name: 'Sin passkey en este dispositivo',
  parameters: { vault: { personal: 'locked', passkey: false } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await unlock(page);
    await see(page, 'Banco Andino, empresas');
    await waitFor(() => expect(page.queryAllByRole('button', { name: 'Abrir con passkey' })).toHaveLength(0));
  },
};

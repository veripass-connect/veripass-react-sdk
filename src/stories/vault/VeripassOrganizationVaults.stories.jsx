import { expect, fn, userEvent, waitFor, within } from '@storybook/test';
import { VeripassOrganizationVaults } from '@components/vault/organization/VeripassOrganizationVaults.component';

import { securityDecorator } from '../security/account/security-story.helpers';
import { ME, ORGANIZATION } from './vault-service.fixture';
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
  unlockWithPasskey,
  vaultLoader,
  withVault,
} from './vault-story.helpers';

/**
 * The vaults of the organization in the portal, one story per approved board (437 to 449). The
 * fixture is the one of the boards: Acme S.A.S., 86 people, five vaults; the record opens
 * «Proveedores de pago», where Laura Rojas manages and Camila Gómez waits for her key.
 */
export default {
  title: 'Vault/VeripassOrganizationVaults',
  component: VeripassOrganizationVaults,
  parameters: { layout: 'fullscreen', width: WIDE, vault: { personal: 'locked', organization: 'member' } },
  args: { locale: 'es', onEvent: fn(), organizationId: ORGANIZATION, organizationName: 'Acme S.A.S.', userId: ME },
  loaders: [vaultLoader],
  render: withVault(VeripassOrganizationVaults),
  decorators: [securityDecorator],
};

const SHARED = 'Proveedores de pago';

const openVault = async (page, name) => {
  const row = (await page.findByText(name, {}, { timeout: SETTLE })).closest('[role="row"]');

  await userEvent.click(within(row).getByRole('button', { name: 'Abrir' }));

  return dialogOf(page, name);
};

/** Opens the shared vault with the passkey of the person, so its items are decrypted here. */
const openShared = async (page) => {
  const dialog = await openVault(page, SHARED);

  await unlockWithPasskey(dialog);
  await see(dialog, 'Pasarela Pagos Ya');

  return dialog;
};

const rowOf = async (dialog, name) => (await dialog.findByText(name, {}, { timeout: SETTLE })).closest('li');

const toRemoveDiego = async (page) => {
  const dialog = await openShared(page);

  await tab(dialog, 'Acceso');
  await userEvent.click(within(await rowOf(dialog, 'Diego Mora')).getByRole('button', { name: 'Quitar' }));

  return { dialog, remove: await dialogOf(page, 'Quitar a Diego Mora') };
};

const list = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await see(page, 'Bóvedas de la organización');
    await see(page, 'Equipo Finanzas, 12 personas');
    await see(page, 'Finanzas y 2 personas');
    await see(page, 'Toda la organización, 86 personas');
    await see(page, '5 bóvedas');
  },
};
export const B437List = {
  name: '437 Lista',
  play: async (context) => {
    await list.play(context);
    await see(pageOf(context.canvasElement), '42 elementos');
  },
};
export const B437ListPhone = atWidth({ name: '437 Lista, celular', ...list }, NARROW);

export const B438Empty = {
  name: '438 Sin bóvedas',
  parameters: { vault: { personal: 'locked', organization: 'empty' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await see(page, 'Todavía no hay bóvedas');
    await waitFor(() => expect(page.getAllByRole('button', { name: 'Crear bóveda' })).toHaveLength(1));
  },
};

export const B439Failed = {
  name: '439 No se pudo cargar',
  parameters: { vault: { personal: 'locked', organization: 'failed' } },
  play: async ({ canvasElement }) => {
    await see(pageOf(canvasElement), 'No pudimos traer las bóvedas');
  },
};

export const B440Create = {
  name: '440 Crear bóveda',
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Crear bóveda');

    const dialog = await dialogOf(page, 'Crear bóveda');

    await typeInto(dialog, 'Nombre', 'Tesorería');
    await see(dialog, 'Para qué es');
    await see(dialog, 'Qué pueden hacer');
    await see(dialog, /Quien todavía no tiene bóveda en veripass\.me la recibe al crearla\./);
  },
};

export const B441Items = {
  name: '441 Elementos',
  play: async ({ canvasElement }) => {
    const dialog = await openShared(pageOf(canvasElement));

    await see(dialog, '9 elementos');
    await see(dialog, 'PY');
    await see(dialog, 'DI');
    await buttonOf(dialog, 'Compartir un elemento');
    await see(dialog, /Los ves porque eres miembro/);
  },
};

export const B442NotMember = {
  name: '442 No es miembro',
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const dialog = await openVault(page, 'Finanzas');

    await see(dialog, 'No eres miembro de esta bóveda');
    await click(dialog, 'Ir a Acceso');
    await see(dialog, 'Agregar un equipo o una persona');
  },
};

export const B443Access = {
  name: '443 Acceso',
  play: async ({ canvasElement }) => {
    const dialog = await openShared(pageOf(canvasElement));

    await tab(dialog, 'Acceso');
    await see(dialog, 'Equipo, 12 personas');
    await see(dialog, 'Esperando su llave');
    await see(dialog, 'camila.gomez@acme.co, por Finanzas');
    await see(dialog, /Quien entra al equipo Finanzas recibe la llave/);
  },
};

export const B444Share = {
  name: '444 Compartir un elemento',
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const dialog = await openShared(page);

    await click(dialog, 'Compartir un elemento');
    await dialogOf(page, 'Compartir un elemento con un equipo');
  },
};

export const B445Remove = {
  name: '445 Quitar a alguien',
  play: async ({ canvasElement }) => {
    const { remove } = await toRemoveDiego(pageOf(canvasElement));

    await see(remove, /vuelve a cifrar los 9 elementos/);
    await see(remove, /Después te mostramos qué contraseñas usó en los últimos 90 días/);
  },
};

export const B446Rotating = {
  name: '446 Cambiando la llave',
  parameters: { vault: { personal: 'locked', organization: 'member', isSlowRotation: true } },
  play: async ({ canvasElement }) => {
    const { dialog, remove } = await toRemoveDiego(pageOf(canvasElement));

    await click(remove, 'Quitar y cambiar la llave');
    await see(dialog, 'Cambiando la llave de la bóveda');
    await see(dialog, /Cifrando de nuevo/);
  },
};

export const B447Rotated = {
  name: '447 Llave cambiada',
  play: async ({ canvasElement, args }) => {
    const { dialog, remove } = await toRemoveDiego(pageOf(canvasElement));

    await click(remove, 'Quitar y cambiar la llave');
    await see(dialog, /Diego Mora ya no tiene acceso\. La bóveda tiene llave nueva/);
    await see(dialog, 'Contraseñas que Diego usó en los últimos 90 días');
    await see(dialog, /Copió la contraseña el 16 de diciembre de 2026/);
    await see(dialog, /La rellenó el 9 de diciembre de 2026/);
    await expect(args.onEvent).toHaveBeenCalledWith('vault.rotated', expect.objectContaining({ key_version: 2 }));
  },
};

export const B448Activity = {
  name: '448 Actividad',
  parameters: { vault: { personal: 'locked', organization: 'member', isAfterRemoval: true } },
  play: async ({ canvasElement }) => {
    const dialog = await openShared(pageOf(canvasElement));

    await tab(dialog, 'Actividad');
    await see(dialog, 'Quitó a Diego Mora y cambió la llave');
    await see(dialog, 'Rellenó en un sitio');
    await see(dialog, 'Mostró el código de 6 dígitos');
    await see(dialog, 'Extensión en Edge, Colombia');
    await see(dialog, /Nunca registra contraseñas/);

    const added = (await see(dialog, 'Agregó un elemento')).closest('[role="row"]');

    await expect(within(added).getByText('Portal de la DIAN')).toBeVisible();
    await expect(within(added).queryByText('Sin elemento')).toBeNull();
  },
};

export const B449Data = {
  name: '449 Datos',
  parameters: { vault: { personal: 'locked', organization: 'member', isAfterRemoval: true } },
  play: async ({ canvasElement }) => {
    const dialog = await openVault(pageOf(canvasElement), SHARED);

    await tab(dialog, 'Datos');
    await see(dialog, 'Accesos a los portales de los bancos y pasarelas');
    await see(dialog, /por Laura Rojas/);
    await see(dialog, /Cambiada hoy/);
    await buttonOf(dialog, 'Eliminar la bóveda');
  },
};

/* What the boards leave to the founder: the change of key when someone left the team */

export const DepartedManager = {
  name: 'Salió del equipo, quien administra abre',
  parameters: { vault: { personal: 'locked', organization: 'member', hasDeparted: true } },
  play: async ({ canvasElement }) => {
    const dialog = await openVault(pageOf(canvasElement), SHARED);

    await unlockWithPasskey(dialog);
    await see(dialog, /Sara Peña ya no tiene acceso\. La bóveda tiene llave nueva/);
  },
};

export const DepartedMember = {
  name: 'Salió del equipo, quien no administra abre',
  parameters: { vault: { personal: 'locked', organization: 'member', hasDeparted: true, viewer: 'editor' } },
  play: async ({ canvasElement }) => {
    const dialog = await openShared(pageOf(canvasElement));

    await tab(dialog, 'Acceso');
    await see(dialog, /La llave cambia cuando quien administra la bóveda la abra\./);
  },
};

export const UseOnly = {
  name: 'Solo usar: elementos de lectura',
  parameters: { vault: { personal: 'locked', organization: 'member', viewer: 'user' } },
  play: async ({ canvasElement }) => {
    const dialog = await openShared(pageOf(canvasElement));

    await userEvent.click(await see(dialog, 'Portal de la DIAN'));
    await see(dialog, 'Contraseña. En la bóveda Proveedores de pago');
    await expect(await buttonOf(dialog, 'Editar')).toHaveAttribute('title', 'Con «Usar» puedes ver y copiar, no cambiar.');
  },
};

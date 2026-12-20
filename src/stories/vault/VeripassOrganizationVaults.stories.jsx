import { expect, fn, userEvent, within } from '@storybook/test';
import { VeripassOrganizationVaults } from '@components/vault/organization/VeripassOrganizationVaults.component';

import { securityDecorator } from '../security/account/security-story.helpers';
import { ME, ORGANIZATION } from './vault-service.fixture';
import {
  NARROW,
  SETTLE,
  WIDE,
  atWidth,
  click,
  dialogOf,
  pageOf,
  see,
  unlock,
  vaultLoader,
  withVault,
} from './vault-story.helpers';

export default {
  title: 'Vault/VeripassOrganizationVaults',
  component: VeripassOrganizationVaults,
  parameters: { layout: 'fullscreen', width: WIDE, vault: { personal: 'locked', organization: 'member' } },
  args: { locale: 'es', onEvent: fn(), organizationId: ORGANIZATION, organizationName: 'Acme S.A.S.', userId: ME },
  loaders: [vaultLoader],
  render: withVault(VeripassOrganizationVaults),
  decorators: [securityDecorator],
};

const openVault = async (page, name) => {
  const row = (await page.findByText(name, {}, { timeout: SETTLE })).closest('[role="row"]');

  await userEvent.click(within(row).getByRole('button', { name: 'Abrir' }));

  return dialogOf(page, name);
};

const list = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await see(page, 'Bóvedas de la organización');
    await see(page, 'Equipo Finanzas, 3 personas');
    await see(page, 'Legal');
  },
};
export const List = atWidth(list, WIDE);
export const ListPhone = atWidth(list, NARROW);

const empty = {
  parameters: { vault: { personal: 'locked', organization: 'none' } },
  play: async ({ canvasElement }) => {
    await see(pageOf(canvasElement), 'Todavía no hay bóvedas');
  },
};
export const Empty = atWidth(empty, WIDE);
export const EmptyPhone = atWidth(empty, NARROW);

const failed = {
  parameters: { vault: { personal: 'locked', organization: 'failed' } },
  play: async ({ canvasElement }) => {
    await see(pageOf(canvasElement), 'No pudimos traer las bóvedas');
  },
};
export const Failed = atWidth(failed, WIDE);
export const FailedPhone = atWidth(failed, NARROW);

const create = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Crear bóveda');

    const dialog = await dialogOf(page, 'Crear bóveda');

    await userEvent.type(dialog.getByLabelText('Nombre'), 'Tesorería');
    await see(dialog, /Tu dispositivo crea la llave de la bóveda/);
  },
};
export const Create = atWidth(create, WIDE);
export const CreatePhone = atWidth(create, NARROW);

const adminNotMember = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const dialog = await openVault(page, 'Legal');

    await see(dialog, 'No eres miembro de esta bóveda');
  },
};
export const AdminNotMember = atWidth(adminNotMember, WIDE);
export const AdminNotMemberPhone = atWidth(adminNotMember, NARROW);

const items = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const dialog = await openVault(page, 'Finanzas');

    await unlock(dialog);
    await see(dialog, 'Portal del banco (empresa)');
    await see(dialog, 'Facturación electrónica');
  },
};
export const Items = atWidth(items, WIDE);
export const ItemsPhone = atWidth(items, NARROW);

const activity = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const dialog = await openVault(page, 'Finanzas');

    await userEvent.click(dialog.getByRole('tab', { name: 'Actividad' }));
    await see(dialog, /Nunca registra contraseñas/);
    await expect(dialog.getAllByText('Creó la bóveda').length).toBeGreaterThan(0);
  },
};
export const Activity = atWidth(activity, WIDE);
export const ActivityPhone = atWidth(activity, NARROW);

const removeAndRotate = {
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);
    const dialog = await openVault(page, 'Finanzas');

    await unlock(dialog);
    await see(dialog, 'Portal del banco (empresa)');
    await userEvent.click(dialog.getByRole('tab', { name: 'Acceso' }));

    const row = (await dialog.findByText('Diego Ramírez', {}, { timeout: SETTLE })).closest('[role="row"]');

    await userEvent.click(within(row).getByRole('button', { name: 'Quitar' }));

    const remove = await dialogOf(page, 'Quitar a Diego Ramírez');

    await click(remove, 'Quitar y cambiar la llave');
    await see(page, /Diego Ramírez ya no tiene acceso\. La bóveda tiene llave nueva/);
    await expect(args.onEvent).toHaveBeenCalledWith('vault.rotated', expect.objectContaining({ key_version: 2 }));
  },
};
export const RemoveAndRotate = atWidth(removeAndRotate, WIDE);
export const RemoveAndRotatePhone = atWidth(removeAndRotate, NARROW);

const data = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const dialog = await openVault(page, 'Finanzas');

    await userEvent.click(dialog.getByRole('tab', { name: 'Datos' }));
    await see(dialog, 'Nunca cambiada');
  },
};
export const Data = atWidth(data, WIDE);
export const DataPhone = atWidth(data, NARROW);

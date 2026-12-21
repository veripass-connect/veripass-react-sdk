import React, { useMemo } from 'react';
import { expect, fn, userEvent, waitFor } from '@storybook/test';
import {
  VeripassApplicationPermissions,
  VeripassOrganizationRoles,
} from '@components/security/roles/VeripassOrganizationRoles.component';

import { securityServicesOf } from '../account/security-service.fixture';
import { click, dialogOf, pageOf, securityDecorator, typeInto } from '../account/security-story.helpers';
import { ORGANIZATION_ID, ORGANIZATION_NAME, RETAIL_ID, organizationRolesServicesOf } from './organization-roles.fixture';

/** Mounts the panel over the organization of the story (`parameters.roles`). */
const Mounted = (args, { parameters }) => {
  const services = useMemo(
    () => ({
      ...securityServicesOf({ isProofFresh: parameters.roles?.isProofFresh !== false }),
      ...organizationRolesServicesOf(parameters.roles),
    }),
    [parameters.roles],
  );

  return <VeripassOrganizationRoles {...args} services={services} />;
};

const VIEWPORTS = {
  phone375: { name: '375 px', styles: { width: '375px', height: '780px' } },
  desktop1140: { name: '1140 px', styles: { width: '1140px', height: '860px' } },
};

const SETTLE = { timeout: 5000 };

export default {
  title: 'Security/roles/VeripassOrganizationRoles',
  component: VeripassOrganizationRoles,
  parameters: { layout: 'fullscreen', viewport: { viewports: VIEWPORTS, defaultViewport: 'desktop1140' } },
  args: { locale: 'es', organizationId: ORGANIZATION_ID, organizationName: ORGANIZATION_NAME, onChanged: fn(), onGiveRole: fn() },
  render: Mounted,
  decorators: [securityDecorator],
};

/* Board 460: the two layers */

export const Panel = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Roles y permisos' })).toBeVisible();
    await expect(await page.findByRole('heading', { name: 'Roles de Veripass' })).toBeVisible();
    await expect(await page.findByRole('heading', { name: 'Roles de tus aplicaciones' })).toBeVisible();
    await expect(await page.findByText('1 persona administra Acme Colombia solo por el rol de una aplicación')).toBeVisible();
    await expect(await page.findByText('Miembros, equipos, aplicaciones, roles y ajustes. No puede borrarla')).toBeVisible();
    await expect(await page.findByRole('button', { name: 'Ver los 6 roles' })).toBeVisible();
    await expect(await page.findByRole('heading', { name: 'Mi Retail' })).toBeVisible();
    await expect(await page.findByText('3 permisos propios')).toBeVisible();
    await expect(await page.findByText('Registrar ventas, Aprobar devoluciones')).toBeVisible();
    // The portal is Veripass itself: it is never one of the applications.
    await expect(page.queryByRole('heading', { name: 'Veripass' })).toBeNull();
  },
};

export const PanelInEnglish = {
  args: { locale: 'en' },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Roles of Veripass' })).toBeVisible();
    await expect(
      await page.findByText('1 person administers Acme Colombia only through the role of an application'),
    ).toBeVisible();
  },
};

/* Board 461: a role of Veripass */

export const VeripassRole = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Ver: Administrador');
    const dialog = await dialogOf(page, 'Administrador');

    await expect(await dialog.findByText(/No se cambia ni se borra/)).toBeVisible();
    await expect(await dialog.findByRole('heading', { name: 'Miembros' })).toBeVisible();
    await expect(await dialog.findByText('Ver miembros, Administrar miembros')).toBeVisible();
    await userEvent.click(await dialog.findByRole('tab', { name: 'Personas (1)' }));
    await expect(await dialog.findByText('Laura Gómez')).toBeVisible();
  },
};

/* Board 462: who administers through a product */

export const ReviewGivesVeripassAdministrator = {
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Revisar');
    const dialog = await dialogOf(page, 'Quién administra Acme Colombia por una aplicación');

    await expect(await dialog.findByText('Diego Rojas')).toBeVisible();
    await expect(await dialog.findByText('Solo administra Mi Retail')).toBeVisible();
    await click(dialog, 'Darle Administrador de Veripass');
    await waitFor(() => expect(args.onChanged).toHaveBeenCalledWith(expect.objectContaining({ change: 'given' })), SETTLE);
    await expect(await dialog.findByText('Nadie administra la organización solo por una aplicación.')).toBeVisible();
  },
};

export const ReviewKeepsTheProduct = {
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Revisar');
    const dialog = await dialogOf(page, 'Quién administra Acme Colombia por una aplicación');

    await click(dialog, 'Dejar solo Mi Retail');
    await waitFor(() => expect(args.onChanged).toHaveBeenCalledWith(expect.objectContaining({ change: 'kept' })), SETTLE);
    await expect(await page.findByText('Ahora Diego Rojas solo administra Mi Retail.')).toBeInTheDocument();
  },
};

/* Board 463: who may only read */

export const ReadOnly = {
  parameters: { roles: { allowed: ['roles.read'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('Puedes verlos, no cambiarlos.')).toBeVisible();
    await expect(page.queryByRole('button', { name: 'Nuevo rol: Mi Retail' })).toBeNull();
    await expect(page.queryByRole('button', { name: 'Revisar' })).toBeNull();
    await expect(await page.findByRole('button', { name: 'Ver: Cajero' })).toBeVisible();
  },
};

export const Forbidden = {
  parameters: { roles: { allowed: [] } },
  play: async ({ canvasElement }) => {
    await expect(await pageOf(canvasElement).findByText('Tu rol en esta organización no te deja ver sus roles.')).toBeVisible();
  },
};

export const FailedToLoad = {
  parameters: { roles: { failing: ['roles'] } },
  play: async ({ canvasElement }) => {
    await expect(await pageOf(canvasElement).findByText('No pudimos cargar los roles')).toBeVisible();
  },
};

/* Boards 464 to 467: the permissions of an application */

export const ApplicationPermissions = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Permisos: Mi Retail');
    const dialog = await dialogOf(page, 'Permisos de Mi Retail');

    await expect(await dialog.findByText('sales.create')).toBeVisible();
    await expect(await dialog.findByText('2 roles')).toBeVisible();
    await expect(await dialog.findByText(/Ninguna otra aplicación los recibe/)).toBeVisible();
  },
};

export const NewPermission = {
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Permisos: Mi Retail');
    const list = await dialogOf(page, 'Permisos de Mi Retail');

    await click(list, 'Nuevo permiso');
    const dialog = await dialogOf(page, 'Nuevo permiso');

    await typeInto(await dialog.findByLabelText('Nombre'), 'Aprobar facturas');
    await expect(await dialog.findByLabelText('Identificador')).toHaveValue('facturas.aprobar');
    await click(dialog, 'Crear');
    await waitFor(
      () => expect(args.onChanged).toHaveBeenCalledWith(expect.objectContaining({ change: 'permissionCreated' })),
      SETTLE,
    );
  },
};

export const ReservedPermission = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Permisos: Mi Retail');
    await click(await dialogOf(page, 'Permisos de Mi Retail'), 'Nuevo permiso');
    const dialog = await dialogOf(page, 'Nuevo permiso');

    await typeInto(await dialog.findByLabelText('Nombre'), 'Proveedores');
    await typeInto(await dialog.findByLabelText('Identificador'), 'vendors.manage');
    await click(dialog, 'Crear');
    await expect(await dialog.findByText('Es un permiso de Veripass. Elige otro, por ejemplo vendors.manage.')).toBeVisible();
  },
};

export const EmptyPermissions = {
  parameters: { roles: { state: 'empty' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Permisos: Mi Retail');
    const dialog = await dialogOf(page, 'Permisos de Mi Retail');

    await expect(await dialog.findByText('Mi Retail aún no tiene permisos propios')).toBeVisible();
  },
};

/* Boards 468 and 469: a role of an application */

export const ApplicationRole = {
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Abrir: Cajero');
    const dialog = await dialogOf(page, 'Cajero');

    await userEvent.click(await dialog.findByRole('tab', { name: 'Permisos (1)' }));
    await expect(await dialog.findByText(/Solo se eligen permisos de Mi Retail/)).toBeVisible();
    await expect(
      await dialog.findByText(/En la sesión y en el token de quien tiene el rol: sales.create, para Acme Colombia/),
    ).toBeVisible();
    await click(dialog, 'Guardar');
    await waitFor(() => expect(args.onChanged).toHaveBeenCalledWith(expect.objectContaining({ change: 'roleSaved' })), SETTLE);
  },
};

export const DeleteApplicationRole = {
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Abrir: Cajero');
    await click(await dialogOf(page, 'Cajero'), 'Borrar rol');
    const confirm = await dialogOf(page, 'Borrar Cajero');

    await expect(await confirm.findByText(/2 personas pierden estos permisos en Mi Retail/)).toBeVisible();
    await click(confirm, 'Borrar');
    await waitFor(() => expect(args.onChanged).toHaveBeenCalledWith(expect.objectContaining({ change: 'roleDeleted' })), SETTLE);
  },
};

/* Board 471: the phone */

export const Phone = {
  parameters: { viewport: { defaultViewport: 'phone375' }, width: 375 },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('1 persona administra por una aplicación')).toBeVisible();
    await expect(await page.findByRole('heading', { name: 'Roles de Veripass' })).toBeVisible();
  },
};

/* The Roles tab of one application, and its Permissions tab */

export const RolesOfOneApplication = {
  args: { applicationId: RETAIL_ID, hasHeading: false },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Mi Retail' })).toBeVisible();
    await expect(page.queryByRole('heading', { name: 'Roles de Veripass' })).toBeNull();
  },
};

const MountedPermissions = (args, { parameters }) => {
  const services = useMemo(
    () => ({ ...securityServicesOf({}), ...organizationRolesServicesOf(parameters.roles) }),
    [parameters.roles],
  );

  return <VeripassApplicationPermissions {...args} services={services} />;
};

export const PermissionsTab = {
  args: { applicationId: RETAIL_ID },
  render: MountedPermissions,
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Permisos de Mi Retail' })).toBeVisible();
    await expect(await page.findByRole('button', { name: 'Nuevo permiso' })).toBeVisible();
  },
};

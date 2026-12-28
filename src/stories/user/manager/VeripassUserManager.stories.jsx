import React from 'react';
import { expect, fn, userEvent, waitFor, within } from '@storybook/test';
import VeripassUserManager from '@components/user/user-management/manager/VeripassUserManager.component';
import { NAVIGATION_TARGETS, USER_EVENTS } from '@components/user/user-management/manager/user-manager-flow';

import { ACME, DIEGO_ID, LAURA_ID, LAURA_VIEWER } from '../people-service.fixture';
import {
  DESKTOP,
  PHONE,
  SETTLE,
  cardOf,
  click,
  dialogOf,
  pageOf,
  pasteCode,
  peopleDecorator,
  pick,
  typeInto,
  withPeople,
} from '../people-story.helpers';

export default {
  title: 'User/Manager/VeripassUserManager',
  component: VeripassUserManager,
  parameters: { layout: 'fullscreen', width: DESKTOP },
  args: { locale: 'es', userId: LAURA_ID, viewer: LAURA_VIEWER, organization: ACME, onNavigate: fn(), onEvent: fn() },
  render: withPeople(VeripassUserManager),
  decorators: [peopleDecorator],
};

const at = (section) => ({ path: `/account#${section}` });
const OTHER = { userId: DIEGO_ID };
const OUTSIDER = { userId: 'user-carlos' };
const NOT_ADMIN = { viewer: { ids: ['user-someone'], isAdmin: false } };
const sectionOf = (page, name) => page.findByRole('main', { name }, { timeout: SETTLE });
/** An entry of a list by a text in it. */
const itemOf = async (page, text) => within((await page.findByText(text, {}, { timeout: SETTLE })).closest('li'));
const reasonOf = async (button, reason) => {
  await expect(button).toHaveAttribute('aria-disabled', 'true');
  await expect(button).toHaveAttribute('title', reason);
};

/* The shell */

export const Overview = {
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Laura Rojas', level: 2 }, { timeout: SETTLE })).toBeVisible();
    await expect(page.getByText('laura.rojas@acme.co')).toBeVisible();
    await expect(page.getByText('Verificada')).toBeVisible();
    await expect(
      within(page.getByRole('navigation', { name: 'Secciones de la cuenta' })).getByRole('link', { name: 'Resumen' }),
    ).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('link', { name: 'Mi Veripass, se abre en otra pestaña' })).toHaveTextContent('Mi Veripass');
    await expect(page.getByRole('link', { name: 'Mi Veripass, se abre en otra pestaña' })).toHaveAttribute(
      'href',
      'https://me.veripass.com.co/laura.rojas',
    );
    await expect(within(page.getByRole('group', { name: 'Confianza' })).getAllByRole('link')).toHaveLength(3);
    await expect(page.getByRole('img', { name: 'Verificación: 3 de 3 pasos listos' })).toBeInTheDocument();

    const where = await cardOf(page, 'Dónde trabajas');

    await expect(await where.findByText('Acme S.A.S.')).toBeVisible();
    await expect(where.getByText('Administrador y Tesorera')).toBeVisible();
    await expect(await where.findByText('Equipos: Finanzas y Operaciones')).toBeVisible();
    await expect(where.getByText('Y 2 organizaciones más.')).toBeVisible();
    await expect(await page.findByText('Verificación en dos pasos activa. 2 passkeys.')).toBeVisible();
    await expect(await page.findByText('1 documento espera tu firma.')).toBeVisible();
    await expect((await itemOf(page, 'Cambió de organización a Acme S.A.S.')).getByText(/^Hoy, /)).toBeVisible();
    await expect(page.queryByRole('heading', { name: /para proteger tu cuenta$/ })).toBeNull();

    const host = await cardOf(page, 'En este producto');

    await userEvent.click(host.getByRole('button', { name: 'Dispositivos' }));
    await expect(args.onNavigate).toHaveBeenCalledWith(NAVIGATION_TARGETS.devices, LAURA_ID);
    await userEvent.click(page.getByRole('link', { name: 'Ver Contratos' }));
    await expect(await sectionOf(page, 'Contratos')).toBeVisible();
  },
};

export const OverviewWithoutHostPages = {
  args: { onNavigate: null },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('Equipos: Finanzas y Operaciones', {}, { timeout: SETTLE })).toBeVisible();
    await expect(page.queryByRole('region', { name: 'En este producto' })).toBeNull();
  },
};

export const OverviewOfAnotherPerson = {
  args: OTHER,
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Diego Mora', level: 2 }, { timeout: SETTLE })).toBeVisible();
    await expect(page.getByText('Identificada, sin verificar')).toBeVisible();
    await expect(await (await cardOf(page, 'Dónde trabaja')).findByText('Miembro')).toBeVisible();
    await expect(page.queryByRole('link', { name: /^Mi Veripass/ })).toBeNull();
    await expect(await page.findByText('La administra Diego desde su propia cuenta.')).toBeVisible();
    await expect(await page.findByText('Solo los ve su dueño.')).toBeVisible();
  },
};

export const OverviewWithStepsToTake = {
  parameters: { people: { isVerified: false, security: { account: 'new' } } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(
      await page.findByRole('heading', { name: 'Dos pasos para proteger tu cuenta' }, { timeout: SETTLE }),
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Termina de verificar tu identidad' })).toBeVisible();
    await expect(page.queryByRole('region', { name: 'Seguridad' })).toBeNull();
    await click(page, 'Activar');
    await expect(await sectionOf(page, 'Seguridad')).toBeVisible();
  },
};

export const OverviewWithoutPermissionForTeamsAndActivity = {
  parameters: { people: { refusing: ['teams', 'activity'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('Administrador y Tesorera', {}, { timeout: SETTLE })).toBeVisible();
    await expect(await page.findByText('1 documento espera tu firma.')).toBeVisible();
    await waitFor(() => expect(page.queryByRole('region', { name: 'Lo último en tu cuenta' })).toBeNull());
    await expect(page.queryByText(/permiso/)).toBeNull();
    await expect(page.queryByText(/^Equipos/)).toBeNull();
  },
};

/** The host gives the panel its own look: `ui.card`. */
export const WithTheLookOfTheHost = {
  args: {
    ui: {
      card: {
        elevation: 4,
        borderRadius: 24,
        backgroundColor: '#fffdf8',
        borderColor: 'transparent',
        menuBackgroundColor: '#f6f1e7',
        selectedBackgroundColor: '#e9dfcb',
        color: '#2b2418',
        secondaryColor: '#6b5f4c',
      },
    },
  },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const heading = await page.findByRole('heading', { name: 'Laura Rojas', level: 2 }, { timeout: SETTLE });
    const panel = getComputedStyle(heading.closest('header').parentElement);

    await expect(panel.borderRadius).toBe('24px');
    await expect(panel.backgroundColor).toBe('rgb(255, 253, 248)');
    await expect(panel.boxShadow).not.toBe('none');
    await expect(getComputedStyle(heading).color).toBe('rgb(43, 36, 24)');
  },
};

export const InEnglish = {
  args: { locale: 'en' },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('main', { name: 'Overview' }, { timeout: SETTLE })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Sections of the account' })).toBeVisible();
    await expect(page.getByText('Verified')).toBeVisible();
  },
};

export const Loading = {
  parameters: { people: { pending: ['account'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('Cargando la cuenta')).toBeInTheDocument();
    await expect(page.queryByRole('navigation')).toBeNull();
  },
};

export const Failed = {
  parameters: { people: { failing: ['account'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('No pudimos traer la cuenta. Revisa tu conexión e inténtalo de nuevo.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Reintentar' })).toBeEnabled();
  },
};

export const CannotSeeTheAccount = {
  args: OTHER,
  parameters: { people: { refusing: ['account'] } },
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'No puedes ver esta cuenta' })).toBeVisible();
    await expect(page.getByText('No existe o no hace parte de una organización que administres.')).toBeVisible();
    await click(page, 'Volver a la lista');
    await expect(args.onNavigate).toHaveBeenCalledWith(NAVIGATION_TARGETS.users, DIEGO_ID);
  },
};

export const AccountThatDoesNotExist = {
  args: { userId: 'user-nobody' },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'No puedes ver esta cuenta' })).toBeVisible();
  },
};

/* Profile */

export const Profile = {
  parameters: at('profile'),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const name = await cardOf(page, 'Nombre');

    await expect(page.getByText('Cómo te ven en los productos y cómo te avisamos.')).toBeVisible();
    await expect(name.getByText('Laura Marcela')).toBeVisible();
    await expect(name.getByText('Rojas Pineda')).toBeVisible();
    await expect(name.getByText('laura.rojas')).toBeVisible();

    const contact = await cardOf(page, 'Contacto');

    await expect(contact.getByText('laura.rojas@acme.co')).toBeVisible();
    await expect(contact.getByText('+57 300 555 0142')).toBeVisible();
    await expect(contact.getByRole('button', { name: 'Editar Contacto' })).toBeEnabled();
  },
};

export const ProfileEditing = {
  parameters: at('profile'),
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);
    const name = await cardOf(page, 'Nombre');

    await click(name, 'Editar Nombre');
    await expect(await name.findByLabelText('Nombres')).toHaveValue('Laura Marcela');
    await reasonOf(
      (await cardOf(page, 'Contacto')).getByRole('button', { name: 'Editar Contacto' }),
      'Termina primero lo que estás editando',
    );
    await reasonOf(name.getByRole('button', { name: 'Guardar' }), 'No hay cambios por guardar');
    await userEvent.clear(name.getByLabelText('Nombre visible'));
    await typeInto(name.getByLabelText('Nombre visible'), 'Laura M. Rojas');
    await click(name, 'Guardar');
    await expect(await page.findByRole('heading', { name: 'Laura M. Rojas', level: 2 }, { timeout: SETTLE })).toBeVisible();
    await expect(name.queryByLabelText('Nombres')).toBeNull();
    await expect(args.onEvent).toHaveBeenCalledWith(
      expect.objectContaining({ action: USER_EVENTS.updated, namespace: 'veripass' }),
    );
  },
};

export const ProfileCancel = {
  parameters: at('profile'),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const contact = await cardOf(page, 'Contacto');

    await click(contact, 'Editar Contacto');
    await expect(await contact.findByLabelText('Correo principal')).toBeDisabled();
    await expect(contact.getByText('El correo con el que se entra no se cambia aquí.')).toBeVisible();
    await userEvent.clear(contact.getByLabelText('Teléfono'));
    await typeInto(contact.getByLabelText('Teléfono'), '+57 301 000 0000');
    await click(contact, 'Cancelar');
    await expect(await contact.findByText('+57 300 555 0142')).toBeVisible();
  },
};

export const ProfileSaveRefused = {
  parameters: { ...at('profile'), people: { refusing: ['saveAccount'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const name = await cardOf(page, 'Nombre');

    await click(name, 'Editar Nombre');
    await typeInto(await name.findByLabelText('Usuario'), '.co');
    await click(name, 'Guardar');
    await expect(await name.findByText('No tienes permiso para cambiar esto.')).toBeVisible();
    await expect(name.getByLabelText('Usuario')).toHaveValue('laura.rojas.co');
  },
};

export const ProfileOfAnotherPersonWithoutPermission = {
  args: { ...OTHER, ...NOT_ADMIN },
  parameters: at('profile'),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const name = await cardOf(page, 'Nombre');

    await expect(page.getByText('Cómo se ve esta persona en los productos y cómo se le avisa.')).toBeVisible();
    await reasonOf(name.getByRole('button', { name: 'Editar Nombre' }), 'Solo Diego puede cambiar esto, desde su propia cuenta');
  },
};

/* Identity */

export const Identity = {
  parameters: at('identity'),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const documents = await cardOf(page, 'Documentos de identidad');

    await expect(documents.getByText('Cédula de ciudadanía')).toBeVisible();
    await expect(documents.getByText('Colombia. Termina en 6789')).toBeVisible();
    await expect(documents.getByText('Verificado')).toBeVisible();
    await expect(documents.queryByText('1020456789')).toBeNull();
    await reasonOf(
      documents.getByRole('button', { name: 'Agregar documento' }),
      'La cuenta guarda un solo documento. Se cambia verificándose de nuevo',
    );
    await expect((await cardOf(page, 'Contacto')).getByText('laura@rojas.co')).toBeVisible();
  },
};

export const IdentityManageAList = {
  parameters: at('identity'),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const contact = await cardOf(page, 'Contacto');

    await click(contact, 'Administrar Correos');
    await reasonOf(contact.getByRole('button', { name: 'Agregar' }), 'Escribe primero qué agregar');
    await typeInto(await contact.findByLabelText('Agregar a Correos'), 'laura.personal@correo.co');
    await click(contact, 'Agregar');
    await expect(
      await contact.findByRole('button', { name: 'Quitar laura.personal@correo.co' }, { timeout: SETTLE }),
    ).toBeVisible();
    await click(contact, 'Quitar laura@rojas.co');
    await waitFor(() => expect(contact.queryByText('laura@rojas.co')).toBeNull(), { timeout: SETTLE });
  },
};

/* Information */

export const Information = {
  parameters: at('information'),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const personal = await cardOf(page, 'Datos personales');

    await expect(personal.getByText('14 de marzo de 1994')).toBeVisible();
    await expect(personal.getByText('Femenino')).toBeVisible();

    const address = await cardOf(page, 'Dirección');

    await expect(address.getByText('Bogotá D.C.')).toBeVisible();
    await expect(address.getByText('Carrera 37a # 25b-74')).toBeVisible();
    await expect(address.getByText('Oficina 1308')).toBeVisible();
  },
};

export const InformationEditing = {
  parameters: at('information'),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const address = await cardOf(page, 'Dirección');

    await click(address, 'Editar Dirección');
    await expect(await address.findByRole('combobox', { name: 'País' })).toHaveValue('Colombia');
    await userEvent.clear(address.getByLabelText('Ciudad'));
    await typeInto(address.getByLabelText('Ciudad'), 'Medellín');
    await pick(address, 'País', 'México');
    await click(address, 'Guardar');
    await expect(await address.findByText('Medellín', {}, { timeout: SETTLE })).toBeVisible();
    await expect(address.getByText('México')).toBeVisible();
  },
};

/* Organizations and roles */

const openAcme = async (canvasElement) => {
  const page = pageOf(canvasElement);
  const access = await cardOf(page, 'Organizaciones y roles');

  await click(access, 'Administrar Acme S.A.S.');
  await access.findByText(/^Toda la organización\. Desde el 3 de diciembre de 2026/, {}, { timeout: SETTLE });

  return { page, access };
};

export const Access = {
  parameters: at('access-map'),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const access = await cardOf(page, 'Organizaciones y roles');

    await expect(page.getByText('Qué puedes hacer en cada organización y por qué.')).toBeVisible();
    await expect(await access.findByText('2 roles en 1 aplicación')).toBeVisible();
    await expect(access.getByText('Miembro')).toBeVisible();
    await expect(access.getByText('Auditor')).toBeVisible();
    await reasonOf(page.getByRole('button', { name: 'Agregar a una organización' }), 'Ya hace parte de todas tus organizaciones');
  },
};

export const AccessOfOneOrganization = {
  parameters: at('access-map'),
  play: async ({ canvasElement }) => {
    const { access } = await openAcme(canvasElement);

    await expect(access.getByText('Administrador')).toBeVisible();
    await expect(access.getByText('Tesorera')).toBeVisible();
    await expect(access.getByText(/^Aplicación Pagos, proyecto Operación\. Desde el 10 de diciembre de 2026/)).toBeVisible();
    await expect(access.getByText('Equipos: Finanzas, Operaciones.')).toBeVisible();
    await expect(access.getByRole('button', { name: 'Agregar un rol' })).toBeEnabled();
    await expect(access.getByRole('button', { name: 'Aplicar un perfil de acceso' })).toBeEnabled();
    await expect(access.getByRole('button', { name: 'Cerrar Acme S.A.S.' })).toHaveAttribute('aria-expanded', 'true');
  },
};

export const AccessRolesThatComeThroughTeams = {
  parameters: at('access-map'),
  play: async ({ canvasElement, args }) => {
    const { page, access } = await openAcme(canvasElement);

    await expect(await access.findByText('4 roles: 2 propios y 2 por sus equipos')).toBeVisible();
    await expect(access.getByText('Aplicación Pagos, proyecto Operación. Por el equipo Finanzas')).toBeVisible();
    await expect(access.getByText('Toda la organización. Por los equipos Finanzas y Operaciones')).toBeVisible();
    await expect(access.getByText(/^Un rol que llega por un equipo se quita/)).toBeVisible();
    await click(access, 'Abrir el equipo Finanzas');
    await expect(args.onNavigate).toHaveBeenCalledWith(NAVIGATION_TARGETS.teams, LAURA_ID, {
      organizationId: ACME.id,
      teamId: 'team-finance',
    });
    await click(access, 'Abrir un equipo que da el rol Colaborador');
    await userEvent.click(await page.findByRole('menuitem', { name: 'Operaciones' }));
    await expect(args.onNavigate).toHaveBeenCalledWith(NAVIGATION_TARGETS.teams, LAURA_ID, {
      organizationId: ACME.id,
      teamId: 'team-operations',
    });
  },
};

export const AccessRolesThroughTeamsWithoutHostPages = {
  args: { onNavigate: null },
  parameters: at('access-map'),
  play: async ({ canvasElement }) => {
    const { access } = await openAcme(canvasElement);

    await reasonOf(
      await access.findByRole('button', { name: 'Abrir el equipo Finanzas' }),
      'Los equipos se abren desde la administración de la organización',
    );
  },
};

export const AccessWhatARoleAllows = {
  parameters: at('access-map'),
  play: async ({ canvasElement }) => {
    const { page, access } = await openAcme(canvasElement);

    await click(access, 'Ver qué permite el rol Administrador');

    const dialog = await dialogOf(page, 'Qué permite el rol Administrador');

    await expect(dialog.getByText('En Acme S.A.S., en toda la organización.')).toBeVisible();
    await expect(
      await dialog.findByText(
        'Ver miembros, Administrar miembros, Ver equipos, Administrar equipos, Ver roles, Administrar roles, Ver el registro de auditoría.',
      ),
    ).toBeVisible();
    await expect(dialog.getByText(/^Los permisos vienen del rol/)).toBeVisible();
    await userEvent.click(dialog.getAllByRole('button', { name: 'Cerrar' })[1]);
    await waitFor(() => expect(page.queryByRole('dialog')).toBeNull(), { timeout: SETTLE });
  },
};

export const AccessWhatACustomRoleAllows = {
  parameters: at('access-map'),
  play: async ({ canvasElement }) => {
    const { page, access } = await openAcme(canvasElement);

    await click(access, 'Ver qué permite el rol Tesorera');

    const dialog = await dialogOf(page, 'Qué permite el rol Tesorera');

    await expect(dialog.getByText('En Acme S.A.S., en la aplicación Pagos.')).toBeVisible();
    await expect(await dialog.findByText('See payments, Approve payments.')).toBeVisible();
  },
};

export const AccessAddARole = {
  parameters: at('access-map'),
  play: async ({ canvasElement }) => {
    const { page, access } = await openAcme(canvasElement);

    await click(access, 'Agregar un rol');

    const dialog = await dialogOf(page, 'Agregar un rol');

    await expect(dialog.getByText('A Laura Rojas en Acme S.A.S.')).toBeVisible();
    await click(dialog, 'Agregar');
    await expect(await dialog.findByText('Elige la aplicación.')).toBeVisible();
    await pick(dialog, 'Aplicación', 'Contabilidad');
    await expect(dialog.getByRole('combobox', { name: 'Proyecto' })).toHaveValue('Administración');
    await pick(dialog, 'Rol', 'Lectora');
    await click(dialog, 'Agregar');
    await waitFor(() => expect(page.queryByRole('dialog')).toBeNull(), { timeout: SETTLE });
    await expect(await access.findByText('Lectora', {}, { timeout: SETTLE })).toBeVisible();
    await expect(access.getByText('5 roles: 3 propios y 2 por sus equipos')).toBeVisible();
  },
};

export const AccessApplyAProfile = {
  parameters: at('access-map'),
  play: async ({ canvasElement }) => {
    const { page, access } = await openAcme(canvasElement);

    await click(access, 'Aplicar un perfil de acceso');

    const dialog = await dialogOf(page, 'Aplicar un perfil de acceso');

    await expect(dialog.getByText('Un perfil agrupa varios roles. Se asignan todos de una vez.')).toBeVisible();
    await pick(dialog, 'Perfil de acceso', 'Analista de tesorería');

    const roles = within(await dialog.findByRole('list', { name: 'Roles del perfil' }));

    await expect(roles.getByText('Tesorera')).toBeVisible();
    await expect(roles.getByText('Aplicación Pagos, proyecto Operación')).toBeVisible();
    await expect(roles.getByText('Lectora')).toBeVisible();
    await click(dialog, 'Aplicar');
    await waitFor(() => expect(page.queryByRole('dialog')).toBeNull(), { timeout: SETTLE });
    await expect(await access.findByText('6 roles: 4 propios y 2 por sus equipos', {}, { timeout: SETTLE })).toBeVisible();
  },
};

export const AccessRemoveARole = {
  parameters: at('access-map'),
  play: async ({ canvasElement }) => {
    const { page, access } = await openAcme(canvasElement);

    await click(access, 'Quitar el rol Tesorera');

    const confirm = await dialogOf(page, 'Quitar el rol Tesorera');

    await expect(confirm.getByText('Laura Rojas pierde en Acme S.A.S. lo que este rol le permitía.')).toBeVisible();
    await click(confirm, 'Quitar');
    await waitFor(() => expect(access.queryByText('Tesorera')).toBeNull(), { timeout: SETTLE });
  },
};

export const AccessAddToAnOrganization = {
  args: OUTSIDER,
  parameters: at('access-map'),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const access = await cardOf(page, 'Organizaciones y roles');

    await expect(await access.findByText('No hace parte de ninguna organización.')).toBeVisible();
    await click(page, 'Agregar a una organización');

    const dialog = await dialogOf(page, 'Agregar a una organización');

    await expect(await dialog.findByRole('combobox', { name: 'Organización' })).toHaveValue('Acme S.A.S.');
    await click(dialog, 'Agregar');
    await waitFor(() => expect(page.queryByRole('dialog')).toBeNull(), { timeout: SETTLE });
    await expect(await access.findByRole('button', { name: 'Administrar Acme S.A.S.' }, { timeout: SETTLE })).toBeVisible();
  },
};

export const AccessWithoutPermissionToManage = {
  args: { canManageAccess: false },
  parameters: at('access-map'),
  play: async ({ canvasElement }) => {
    const { access } = await openAcme(canvasElement);

    await reasonOf(access.getByRole('button', { name: 'Agregar un rol' }), 'Necesitas el permiso de administrar miembros');
    await reasonOf(
      access.getByRole('button', { name: 'Quitar el rol Tesorera' }),
      'Necesitas el permiso de administrar miembros',
    );
  },
};

export const AccessRefused = {
  args: OTHER,
  parameters: { ...at('access-map'), people: { refusing: ['access'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(
      await page.findByText('No tienes permiso para ver sus organizaciones y roles.', {}, { timeout: SETTLE }),
    ).toBeVisible();
  },
};

/* Security */

export const SecurityOfTheOwnAccount = {
  parameters: at('security'),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Cómo entras' }, { timeout: SETTLE })).toBeVisible();
    await expect(await page.findByText('La cambiaste el 3 de diciembre de 2026')).toBeVisible();
    await expect(await page.findByText('Activa con aplicación autenticadora')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Dónde tienes sesión' })).toBeVisible();
  },
};

export const SecurityOfAnotherPerson = {
  args: OTHER,
  parameters: at('security'),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const security = await cardOf(page, 'Cómo entra');

    await expect(page.getByText(/^La seguridad de una cuenta la cambia solo su dueño/)).toBeVisible();
    await reasonOf(
      security.getByRole('button', { name: 'Administrar: Verificación en dos pasos' }),
      'Lo administra Diego desde su propia cuenta',
    );
    await reasonOf(security.getByRole('button', { name: 'Administrar: Passkeys' }), 'Lo administra Diego desde su propia cuenta');
    await expect(security.getByText('Lo que está apagado lo administra Diego desde su propia cuenta.')).toBeVisible();
    await click(security, 'Enviar enlace');
    await expect(await page.findByText('Enviamos el enlace a diego.mora@acme.co.', {}, { timeout: SETTLE })).toBeVisible();
  },
};

export const SecurityOpenSessionsOfAnotherPerson = {
  args: OTHER,
  parameters: at('security'),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const where = await cardOf(page, 'Dónde tiene sesión');

    await expect(await where.findByText('3 sesiones. La más reciente, activa ahora', {}, { timeout: SETTLE })).toBeVisible();
    await click(where, 'Ver: Sesiones abiertas en Acme S.A.S.');

    const dialog = await dialogOf(page, 'Sesiones de Diego Mora');

    await click(dialog, 'Cerrar la sesión en Firefox en Linux');
    await expect(await dialog.findByText(/^Esa sesión se cerró/)).toBeVisible();
    await waitFor(() => expect(where.getByText('2 sesiones. La más reciente, activa ahora')).toBeVisible(), { timeout: SETTLE });
  },
};

export const SecurityOpenSessionsCouldNotLoad = {
  args: OTHER,
  parameters: { ...at('security'), people: { failing: ['memberSessions'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const where = await cardOf(page, 'Dónde tiene sesión');

    await expect(await where.findByText('No pudimos cargar esto. Inténtalo de nuevo.', {}, { timeout: SETTLE })).toBeVisible();
  },
};

export const SecurityResetLinkFails = {
  args: OTHER,
  parameters: { ...at('security'), people: { failing: ['resetLink'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const security = await cardOf(page, 'Cómo entra');

    await click(security, 'Enviar enlace');
    await expect(await page.findByText('No pudimos hacerlo. Inténtalo de nuevo.', {}, { timeout: SETTLE })).toBeVisible();
    await expect(security.getByRole('button', { name: 'Enviar enlace' })).toBeEnabled();
  },
};

/* Verification */

/** On the own account: the real state, read from the verification service, and the way into the assistant. */
export const Verification = {
  parameters: at('biometrics'),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Identidad verificada' }, { timeout: SETTLE })).toBeVisible();
    await expect(await page.findByText('Comprobada el 18 de diciembre de 2026')).toBeVisible();
    await expect(page.getByText('Leído y vigente')).toBeVisible();
    await expect(page.getByText('Coincide con el documento')).toBeVisible();
    await userEvent.click(page.getByRole('button', { name: 'Ver el detalle' }));
    // `dialogOf` waits for the dialog to finish fading in.
    await dialogOf(page, 'Tu identidad quedó verificada');
  },
};

export const VerificationOfTheOwnAccountHalfway = {
  parameters: { ...at('biometrics'), people: { verification: { stage: 'document', level: 'basic' } } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Sin verificar' }, { timeout: SETTLE })).toBeVisible();
    await userEvent.click(page.getByRole('button', { name: 'Continuar la verificación' }));
    await dialogOf(page, 'Falta un paso');
  },
};

export const VerificationOfAnIdentifiedPerson = {
  args: OTHER,
  parameters: at('biometrics'),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const verification = await cardOf(page, 'Verificación');

    await expect(verification.getByRole('heading', { name: 'Identificada, sin verificar' })).toBeVisible();
    await expect(verification.getByText('Tenemos su documento, pero todavía no lo comprobamos.')).toBeVisible();
    await expect(verification.getByText('Registrado, sin comprobar')).toBeVisible();
    await expect(verification.getAllByText('Pendiente')).toHaveLength(2);
  },
};

export const VerificationFromTheHost = {
  args: {
    renderVerification: ({ account, isOwn, level }) => (
      <section aria-label="Estado de la verificación">
        {`${account.profile.display_name}: ${level}${isOwn ? ', cuenta propia' : ''}`}
      </section>
    ),
  },
  parameters: at('biometrics'),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('Laura Rojas: verified, cuenta propia', {}, { timeout: SETTLE })).toBeVisible();
    await expect(page.queryByRole('list', { name: 'Pasos de la verificación' })).toBeNull();
  },
};

/* Contracts */

export const Contracts = {
  parameters: at('contracts'),
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);
    const pending = await itemOf(page, 'Contrato de servicios 2027.pdf');

    await expect(pending.getByText('Acme S.A.S., 18 dic 2026')).toBeVisible();
    await expect(pending.getByText('Espera tu firma')).toBeVisible();
    await expect((await itemOf(page, 'Otrosí 2.pdf')).getByText('Firmado')).toBeVisible();
    await click(pending, 'Firmar Contrato de servicios 2027.pdf');
    await expect(args.onNavigate).toHaveBeenCalledWith(NAVIGATION_TARGETS.contractSign, LAURA_ID, {
      contractId: 'contract-services',
    });
  },
};

export const ContractsWithoutASigningPage = {
  args: { onNavigate: null },
  parameters: at('contracts'),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const pending = await itemOf(page, 'Contrato de servicios 2027.pdf');

    await reasonOf(
      pending.getByRole('button', { name: 'Firmar Contrato de servicios 2027.pdf' }),
      'Este producto no tiene una página para firmar',
    );
  },
};

export const ContractsEmpty = {
  parameters: { ...at('contracts'), people: { hasContracts: false } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('No tienes contratos.', {}, { timeout: SETTLE })).toBeVisible();
  },
};

export const ContractsOfAnotherPerson = {
  args: OTHER,
  parameters: at('contracts'),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(
      await page.findByText('Los contratos de una cuenta solo los ve su dueño.', {}, { timeout: SETTLE }),
    ).toBeVisible();
    await expect(page.queryByRole('table')).toBeNull();
  },
};

/* Sensitive information */

const confirmIdentity = async (page) => {
  const proof = await dialogOf(page, 'Confirma que eres tú');

  await click(proof, /^Aplicación autenticadora/);
  await pasteCode(proof);
  await click(proof, 'Confirmar');
};

export const Sensitive = {
  parameters: at('sensitive-information'),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const section = within(await sectionOf(page, 'Información sensible'));

    await expect(section.getByText(/^Estos datos están ocultos/)).toBeVisible();
    await expect(section.getAllByRole('button', { name: /^Mostrar / })).toHaveLength(8);
    await expect(section.getByText('6 datos, ocultos')).toBeVisible();
    await expect(section.getByText('5 datos, ocultos')).toBeVisible();
    await expect(section.getByText('2 datos, ocultos')).toBeVisible();
    await expect(section.queryByText('Soltera')).toBeNull();
  },
};

export const SensitiveGroupShown = {
  parameters: at('sensitive-information'),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const section = within(await sectionOf(page, 'Información sensible'));

    await click(section, 'Mostrar Origen y familia');
    await confirmIdentity(page);
    await expect(await section.findByText('Soltera', {}, { timeout: SETTLE })).toBeVisible();
    await expect(section.getByText(/^Confirmaste que eres tú hace un momento/)).toBeVisible();
    await expect(section.getByText('6 datos')).toBeVisible();
    await expect(section.getByText('1 perro')).toBeVisible();
    await expect(section.getByText('Sin registrar')).toBeVisible();
    await click(section, 'Mostrar Salud');
    await expect(await section.findByText('Ninguna')).toBeVisible();
    await expect(page.queryByRole('dialog')).toBeNull();
    await click(section, 'Ocultar Origen y familia');
    await waitFor(() => expect(section.queryByText('Soltera')).toBeNull());
  },
};

export const SensitiveProofCancelled = {
  parameters: at('sensitive-information'),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const section = within(await sectionOf(page, 'Información sensible'));

    await click(section, 'Mostrar Salud');

    const proof = await dialogOf(page, 'Confirma que eres tú');

    await click(proof, 'Cerrar');
    await waitFor(() => expect(page.queryByRole('dialog')).toBeNull(), { timeout: SETTLE });
    await expect(section.getAllByText('4 datos, ocultos')).toHaveLength(3);
  },
};

export const SensitiveEditing = {
  parameters: at('sensitive-information'),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const section = within(await sectionOf(page, 'Información sensible'));

    await click(section, 'Mostrar Salud');
    await confirmIdentity(page);
    await click(section, 'Editar Salud');
    await expect(await section.findByLabelText('Discapacidad')).toHaveValue('Ninguna');
    await reasonOf(section.getByRole('button', { name: 'Ocultar Salud' }), 'Termina primero lo que estás editando');
    await typeInto(section.getByLabelText('Condiciones médicas'), 'Asma');
    await click(section, 'Guardar');
    await expect(await section.findByText('Asma', {}, { timeout: SETTLE })).toBeVisible();
    await expect(section.queryByLabelText('Discapacidad')).toBeNull();
  },
};

export const SensitiveHiddenAgainAfterLeaving = {
  parameters: at('sensitive-information'),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const section = within(await sectionOf(page, 'Información sensible'));

    await click(section, 'Mostrar Origen y familia');
    await confirmIdentity(page);
    await expect(await section.findByText('Soltera', {}, { timeout: SETTLE })).toBeVisible();
    await waitFor(() => expect(page.queryByRole('dialog')).toBeNull(), { timeout: SETTLE });
    await userEvent.click(
      within(page.getByRole('navigation', { name: 'Secciones de la cuenta' })).getByRole('link', { name: 'Perfil' }),
    );
    await sectionOf(page, 'Perfil');
    await userEvent.click(
      within(page.getByRole('navigation', { name: 'Secciones de la cuenta' })).getByRole('link', {
        name: 'Información sensible',
      }),
    );

    const again = within(await sectionOf(page, 'Información sensible'));

    await expect(again.getByText(/^Estos datos están ocultos/)).toBeVisible();
    await expect(again.queryByText('Soltera')).toBeNull();
  },
};

export const SensitiveOfAnotherPerson = {
  args: OTHER,
  parameters: at('sensitive-information'),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const section = within(await sectionOf(page, 'Información sensible'));

    await expect(section.getByText('La información sensible de una cuenta solo la ve su dueño.')).toBeVisible();
    await reasonOf(section.getByRole('button', { name: 'Mostrar Salud' }), 'Solo su dueño puede ver estos datos');
  },
};

/* Activity */

export const Activity = {
  parameters: at('logs'),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const first = await itemOf(page, 'Entró con passkey');

    await expect(first.getByText('Chrome en macOS, Colombia')).toBeVisible();
    await expect(first.getByText(/^Hoy, \d{1,2}:\d{2}$/)).toBeVisible();
    await expect((await itemOf(page, 'Registró su rostro')).getByText('Safari en iPhone, Colombia')).toBeVisible();
    await expect((await itemOf(page, 'Cambió su contraseña')).getByText('3 dic 2026, 8:27')).toBeVisible();
    await expect((await cardOf(page, 'Actividad de la cuenta')).getAllByRole('listitem')).toHaveLength(10);
    await click(page, 'Ver más');
    await waitFor(() => expect(page.getAllByRole('listitem')).toHaveLength(14));
    await expect(page.queryByRole('button', { name: 'Ver más' })).toBeNull();
  },
};

export const ActivityRefused = {
  args: { ...OTHER, ...NOT_ADMIN },
  parameters: { ...at('logs'), people: { refusing: ['activity'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('No puedes ver esto', {}, { timeout: SETTLE })).toBeVisible();
    await expect(page.getByText(/^Para ver la actividad de una cuenta necesitas el permiso/)).toBeVisible();
    await expect(page.queryByRole('table')).toBeNull();
  },
};

export const ActivityEmpty = {
  parameters: { ...at('logs'), people: { hasActivity: false } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('Todavía no hay actividad en esta cuenta.', {}, { timeout: SETTLE })).toBeVisible();
  },
};

/* Metadata */

export const Metadata = {
  parameters: at('metadata'),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const shown = await cardOf(page, 'Públicos');

    await expect(shown.getByText('Los ve cualquier producto que lea esta cuenta.')).toBeVisible();
    await expect(shown.getByText('zona_horaria')).toBeVisible();
    await expect(shown.getByText('America/Bogota')).toBeVisible();

    const reserved = await cardOf(page, 'Privados');

    await expect(reserved.getByText('00417')).toBeVisible();
    await expect(reserved.getByText('{"nomina":true}')).toBeVisible();

    const unchecked = await cardOf(page, 'Sin validar');

    await expect(unchecked.getByText('Todavía no hay datos.')).toBeVisible();
    await expect(unchecked.getByRole('button', { name: 'Agregar a Sin validar' })).toBeEnabled();
  },
};

export const MetadataEditing = {
  parameters: at('metadata'),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const shown = await cardOf(page, 'Públicos');

    await click(shown, 'Editar Públicos');
    await expect(shown.getByText(/^El valor se guarda como lo escribes/)).toBeVisible();
    await reasonOf(
      (await cardOf(page, 'Privados')).getByRole('button', { name: 'Editar Privados' }),
      'Termina primero lo que estás editando',
    );
    await click(shown, 'Agregar dato');

    const names = await shown.findAllByLabelText('Nombre');
    const values = shown.getAllByLabelText('Valor');

    await expect(names).toHaveLength(3);
    await typeInto(names[2], 'limite_diario');
    await typeInto(values[2], '2500');
    await click(shown, 'Quitar zona_horaria');
    await click(shown, 'Guardar');
    await expect(await shown.findByText('limite_diario', {}, { timeout: SETTLE })).toBeVisible();
    await expect(shown.getByText('2500')).toBeVisible();
    await expect(shown.queryByText('zona_horaria')).toBeNull();
    await expect(shown.queryByLabelText('Nombre')).toBeNull();
  },
};

export const MetadataRepeatedName = {
  parameters: at('metadata'),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const shown = await cardOf(page, 'Públicos');

    await click(shown, 'Editar Públicos');
    await click(shown, 'Agregar dato');
    await typeInto((await shown.findAllByLabelText('Nombre'))[2], 'plan');
    await typeInto(shown.getAllByLabelText('Valor')[2], 'otro');
    await click(shown, 'Guardar');
    await expect((await shown.findAllByText('Ya hay un dato con ese nombre.')).length).toBeGreaterThan(0);
  },
};

export const MetadataKeepsWhatRowsCannotExpress = {
  parameters: at('metadata'),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const reserved = await cardOf(page, 'Privados');

    await click(reserved, 'Editar Privados');
    await expect(await reserved.findByText('Este dato tiene una forma que aquí no se edita. Se guarda como está.')).toBeVisible();
    await userEvent.clear(reserved.getAllByLabelText('Valor')[0]);
    await typeInto(reserved.getAllByLabelText('Valor')[0], 'FIN-300');
    await click(reserved, 'Guardar');
    await expect(await reserved.findByText('FIN-300', {}, { timeout: SETTLE })).toBeVisible();
    await expect(reserved.getByText('00417')).toBeVisible();
    await expect(reserved.getByText('{"nomina":true}')).toBeVisible();
  },
};

/* Preferences */

export const Preferences = {
  parameters: at('settings'),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const notices = await cardOf(page, 'Avisos');

    await expect(await page.findByRole('combobox', { name: 'Idioma de la cuenta' })).toHaveValue('Español');
    await expect(notices.getByText('Los avisos de seguridad siempre llegan.')).toBeVisible();
    await expect(notices.getByRole('switch', { name: 'Novedades del producto' })).not.toBeChecked();
    await expect(notices.getByRole('switch', { name: 'Avisos de actividad' })).toBeChecked();
    await userEvent.click(notices.getByRole('switch', { name: 'Novedades del producto' }));
    await waitFor(() => expect(notices.getByRole('switch', { name: 'Novedades del producto' })).toBeChecked(), {
      timeout: SETTLE,
    });
    await pick(page, 'Idioma de la cuenta', 'Inglés');
    await waitFor(() => expect(page.getByRole('combobox', { name: 'Idioma de la cuenta' })).toHaveValue('Inglés'), {
      timeout: SETTLE,
    });
  },
};

/* On a phone */

export const Phone = {
  parameters: { ...at('profile'), width: PHONE },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('combobox', { name: 'Sección', hidden: true }, { timeout: SETTLE })).toHaveValue('Perfil');
    await expect((await cardOf(page, 'Nombre')).getByText('Laura Marcela')).toBeVisible();
    await pick(page, 'Sección', 'Metadatos', { hidden: true });
    await expect(await sectionOf(page, 'Metadatos')).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Sección', hidden: true })).toHaveValue('Metadatos');
  },
};

export const PhoneAccess = {
  parameters: { ...at('access-map'), width: PHONE },
  play: async ({ canvasElement }) => {
    const { access } = await openAcme(canvasElement);

    await expect(access.getByText('Equipos: Finanzas, Operaciones.')).toBeVisible();
  },
};

export const PhoneSecurityOfAnotherPerson = {
  args: OTHER,
  parameters: { ...at('security'), width: PHONE },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect((await cardOf(page, 'Cómo entra')).getByRole('button', { name: 'Enviar enlace' })).toBeEnabled();
  },
};

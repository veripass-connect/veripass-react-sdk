import { expect, fn, userEvent, waitFor, within } from '@storybook/test';
import { VeripassTeamManagementList } from '@components/team/team-management/list/VeripassTeamManagementList';
import { TEAM_EVENTS } from '@components/team/shared/team-flow';

import { ACME } from '../../../user/people-service.fixture';
import {
  DESKTOP,
  PHONE,
  SETTLE,
  click,
  dialogOf,
  pageOf,
  peopleDecorator,
  pick,
  rowOf,
  typeInto,
  withPeople,
} from '../../../user/people-story.helpers';

export default {
  title: 'Team/VeripassTeamManagementList',
  component: VeripassTeamManagementList,
  parameters: { layout: 'fullscreen', width: DESKTOP },
  args: { locale: 'es', organization: ACME, onEvent: fn() },
  render: withPeople(VeripassTeamManagementList),
  decorators: [peopleDecorator],
};

/* The list */

export const List = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Equipos' })).toBeVisible();
    await expect((await page.findAllByText(/^Grupos de personas de Acme S\.A\.S\./)).length).toBeGreaterThan(0);
    await expect(await page.findByText('4 equipos')).toBeVisible();

    const finance = await rowOf(page, 'Finanzas');

    await expect(finance.getByText('Tesorería, cuentas por pagar y cierre mensual.')).toBeVisible();
    await expect(finance.getAllByText('6 personas').length).toBeGreaterThan(0);
    await expect(finance.getAllByText('Laura Rojas').length).toBeGreaterThan(0);
    await expect(finance.getByRole('button', { name: 'Abrir Finanzas' })).toBeEnabled();
    await expect(await finance.findByText('2 roles')).toBeVisible();
    await expect((await rowOf(page, 'Operaciones')).getByText('1 rol')).toBeVisible();

    const product = await rowOf(page, 'Producto');

    await expect(product.getByText('Sin acceso')).toBeVisible();

    await expect(product.getByText('Sin descripción')).toBeVisible();
    await expect(product.getAllByText('Sin miembros').length).toBeGreaterThan(0);
    await expect(product.getAllByText('Sin líder').length).toBeGreaterThan(0);
    await expect(page.queryByRole('dialog')).toBeNull();
  },
};

export const ListInEnglish = {
  args: { locale: 'en' },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Teams' })).toBeVisible();
    await expect(await page.findByText('4 teams')).toBeVisible();
    await expect((await page.findAllByRole('button', { name: 'Create a team' }))[0]).toBeEnabled();
  },
};

export const Search = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await rowOf(page, 'Finanzas');
    await typeInto(page.getByRole('textbox', { name: 'Buscar equipo' }), 'oper');
    await expect(await page.findByText('1 de 4 equipos')).toBeVisible();
    await expect(page.queryByText('Finanzas')).toBeNull();
    await userEvent.clear(page.getByRole('textbox', { name: 'Buscar equipo' }));
    await typeInto(page.getByRole('textbox', { name: 'Buscar equipo' }), 'zzz');
    await expect(await page.findByText('Ningún equipo coincide con "zzz".')).toBeVisible();
  },
};

export const Empty = {
  parameters: { people: { teams: 'empty' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('Todavía no hay equipos')).toBeVisible();
    await expect(page.getByText(/^Crea el primero y agrega a las personas que trabajan juntas/)).toBeVisible();
    await expect(page.queryByRole('table')).toBeNull();
    await expect(page.getAllByRole('button', { name: 'Crear equipo' })[0]).toBeEnabled();
  },
};

export const Loading = {
  parameters: { people: { pending: ['teams'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('table', { name: 'Cargando equipos' })).toHaveAttribute('aria-busy', 'true');
    await expect(page.getAllByRole('button', { name: 'Crear equipo' })[0]).toHaveAttribute('title', 'Cargando equipos');
  },
};

export const Failed = {
  parameters: { people: { failing: ['teams'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('No pudimos traer los equipos. Revisa tu conexión e inténtalo de nuevo.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Reintentar' })).toBeEnabled();
  },
};

export const Refused = {
  parameters: { people: { refusing: ['teams'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('No tienes permiso para ver los equipos de esta organización.')).toBeVisible();
  },
};

export const ReadOnly = {
  args: { readOnly: true },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText(/^Puedes ver los equipos\. Para crearlos o cambiarlos/)).toBeVisible();

    const create = page.getAllByRole('button', { name: 'Crear equipo' })[0];

    await expect(create).toHaveAttribute('aria-disabled', 'true');
    await expect(create).toHaveAttribute('title', 'Necesitas el permiso de administrar equipos');
    await expect((await rowOf(page, 'Finanzas')).getByRole('button', { name: 'Ver Finanzas' })).toBeEnabled();
  },
};

/* Create a team */

export const CreateDialog = {
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await rowOf(page, 'Finanzas');
    await click(page, 'Crear equipo');

    const dialog = await dialogOf(page, 'Crear equipo');

    await expect(dialog.getByText('Queda en Acme S.A.S.')).toBeVisible();
    await click(dialog, 'Crear equipo');
    await expect(await dialog.findByText('Escribe el nombre del equipo.')).toBeVisible();
    await typeInto(dialog.getByLabelText('Nombre'), 'Talento humano');
    await expect(dialog.getByLabelText('Identificador')).toHaveValue('talento-humano');
    await typeInto(dialog.getByLabelText('Descripción'), 'Selección y nómina');
    await pick(dialog, 'Primeros miembros', 'Sofía Henao');
    await expect(await dialog.findByRole('button', { name: 'Quitar Sofía Henao' })).toBeVisible();
    await click(dialog, 'Crear equipo');

    await waitFor(() => expect(page.queryByRole('dialog', { name: 'Crear equipo' })).toBeNull(), { timeout: SETTLE });
    await expect(await page.findByText('5 equipos')).toBeVisible();
    await expect((await rowOf(page, 'Talento humano')).getAllByText('1 persona').length).toBeGreaterThan(0);
    await expect(args.onEvent).toHaveBeenCalledWith(
      expect.objectContaining({ action: TEAM_EVENTS.created, namespace: 'veripass' }),
    );
  },
};

export const CreateWithTakenIdentifier = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await rowOf(page, 'Finanzas');
    await click(page, 'Crear equipo');

    const dialog = await dialogOf(page, 'Crear equipo');

    await typeInto(dialog.getByLabelText('Nombre'), 'Finanzas');
    await click(dialog, 'Crear equipo');
    await expect(await dialog.findByText('Ya hay un equipo con ese identificador.')).toBeVisible();
  },
};

export const CreateFails = {
  parameters: { people: { failing: ['createTeam'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await rowOf(page, 'Finanzas');
    await click(page, 'Crear equipo');

    const dialog = await dialogOf(page, 'Crear equipo');

    await typeInto(dialog.getByLabelText('Nombre'), 'Talento humano');
    await click(dialog, 'Crear equipo');
    await expect(await dialog.findByText('No pudimos hacerlo. Inténtalo de nuevo.')).toBeVisible();
    await expect(dialog.getByLabelText('Nombre')).toHaveValue('Talento humano');
  },
};

/* The record of a team */

const openFinance = async (canvasElement) => {
  const page = pageOf(canvasElement);

  await click(await rowOf(page, 'Finanzas'), 'Abrir Finanzas');

  return { page, dialog: await dialogOf(page, 'Finanzas') };
};

export const Members = {
  play: async ({ canvasElement }) => {
    const { dialog } = await openFinance(canvasElement);

    await expect(dialog.getByText('6 personas. Líder: Laura Rojas')).toBeVisible();
    await expect(dialog.getByRole('tab', { name: 'Miembros' })).toHaveAttribute('aria-selected', 'true');
    await expect(await dialog.findByText('laura.rojas@acme.co')).toBeVisible();
    await expect(dialog.getByText('Mostrando 5 de 6.')).toBeVisible();
    await click(dialog, 'Ver todas');
    await expect(await dialog.findByText('ines.duarte@acme.co')).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Agregar' })).toHaveAttribute('title', 'Elige primero a una persona');
  },
};

export const AddPerson = {
  play: async ({ canvasElement, args }) => {
    const { dialog } = await openFinance(canvasElement);

    await pick(dialog, 'Agregar a una persona', 'Sofía Henao');
    await click(dialog, 'Agregar');
    await expect(await dialog.findByText('7 personas. Líder: Laura Rojas', {}, { timeout: SETTLE })).toBeVisible();
    await expect(args.onEvent).toHaveBeenCalledWith(expect.objectContaining({ action: TEAM_EVENTS.memberAdded }));
  },
};

export const ChangeRole = {
  play: async ({ canvasElement, args }) => {
    const { dialog } = await openFinance(canvasElement);
    const role = await dialog.findByRole('combobox', { name: 'Papel de Diego Mora en el equipo' });

    await userEvent.click(role);
    await userEvent.click(await within(role.ownerDocument.body).findByRole('option', { name: 'Líder' }));
    await waitFor(
      () => expect(args.onEvent).toHaveBeenCalledWith(expect.objectContaining({ action: TEAM_EVENTS.memberRoleChanged })),
      {
        timeout: SETTLE,
      },
    );
    await expect(await dialog.findByRole('combobox', { name: 'Papel de Diego Mora en el equipo' })).toHaveValue('Líder');
  },
};

export const RemovePerson = {
  play: async ({ canvasElement, args }) => {
    const { page, dialog } = await openFinance(canvasElement);

    await click(dialog, 'Quitar a Diego Mora');

    const confirm = await dialogOf(page, 'Quitar a Diego Mora de Finanzas');

    await expect(
      confirm.getByText(
        'Sigue en Acme S.A.S. Pierde lo que tenía por este equipo: Aprobadora de pagos en Pagos y Colaborador. Conserva lo que tiene asignado directamente.',
      ),
    ).toBeVisible();
    await click(confirm, 'Quitar');
    await expect(await dialog.findByText('5 personas. Líder: Laura Rojas', {}, { timeout: SETTLE })).toBeVisible();
    await expect(args.onEvent).toHaveBeenCalledWith(expect.objectContaining({ action: TEAM_EVENTS.memberRemoved }));
  },
};

export const MembersReadOnly = {
  args: { readOnly: true },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(await rowOf(page, 'Finanzas'), 'Ver Finanzas');

    const dialog = await dialogOf(page, 'Finanzas');

    await expect(dialog.getByText(/^Solo quien administra equipos puede agregar/)).toBeVisible();
    await expect(dialog.queryByRole('combobox', { name: 'Agregar a una persona' })).toBeNull();
    await expect(dialog.getByRole('combobox', { name: 'Papel de Diego Mora en el equipo' })).toBeDisabled();

    const remove = dialog.getByRole('button', { name: 'Quitar a Diego Mora' });

    await expect(remove).toHaveAttribute('aria-disabled', 'true');
    await expect(remove).toHaveAttribute('title', 'Necesitas el permiso de administrar equipos');
  },
};

export const Data = {
  play: async ({ canvasElement, args }) => {
    const { page, dialog } = await openFinance(canvasElement);

    await userEvent.click(dialog.getByRole('tab', { name: 'Datos' }));
    await expect(await dialog.findByLabelText('Nombre')).toHaveValue('Finanzas');
    await expect(dialog.getByLabelText('Identificador')).toHaveValue('finanzas');
    await expect(dialog.getByRole('button', { name: 'Guardar' })).toHaveAttribute('title', 'No hay cambios por guardar');
    await userEvent.clear(dialog.getByLabelText('Nombre'));
    await typeInto(dialog.getByLabelText('Nombre'), 'Finanzas y tesorería');
    await click(dialog, 'Guardar');
    await expect(await dialog.findByText('Guardamos los cambios.', {}, { timeout: SETTLE })).toBeVisible();
    await expect(args.onEvent).toHaveBeenCalledWith(expect.objectContaining({ action: TEAM_EVENTS.updated }));
    await expect(await page.findByRole('dialog', { name: 'Finanzas y tesorería' })).toBeVisible();
  },
};

export const DeleteTeam = {
  play: async ({ canvasElement, args }) => {
    const { page, dialog } = await openFinance(canvasElement);

    await userEvent.click(dialog.getByRole('tab', { name: 'Datos' }));
    await click(dialog, 'Eliminar');

    const confirm = await dialogOf(page, 'Eliminar el equipo Finanzas');

    await expect(
      confirm.getByText(
        /^Sus 6 personas siguen en la organización y pierden lo que tenían por este equipo: Aprobadora de pagos en Pagos y Colaborador\./,
      ),
    ).toBeVisible();
    await click(confirm, 'Eliminar');
    await waitFor(() => expect(page.queryByRole('dialog')).toBeNull(), { timeout: SETTLE });
    await expect(await page.findByText('3 equipos')).toBeVisible();
    await expect(args.onEvent).toHaveBeenCalledWith(expect.objectContaining({ action: TEAM_EVENTS.deleted }));
  },
};

/* Access: the roles a team gives */

const openAccess = async (canvasElement, team = 'Finanzas') => {
  const page = pageOf(canvasElement);

  await click(await rowOf(page, team), `Abrir ${team}`);

  const dialog = await dialogOf(page, team);

  await userEvent.click(dialog.getByRole('tab', { name: 'Acceso' }));

  return { page, dialog };
};

export const MembersOfATeamThatGivesAccess = {
  play: async ({ canvasElement }) => {
    const { dialog } = await openFinance(canvasElement);

    await expect(
      await dialog.findByText('Quien entra a este equipo recibe: Aprobadora de pagos en Pagos y Colaborador.'),
    ).toBeVisible();
  },
};

export const Access = {
  play: async ({ canvasElement }) => {
    const { dialog } = await openAccess(canvasElement);

    await expect(await dialog.findByText(/^Lo que el equipo da a sus miembros/)).toBeVisible();
    await expect(dialog.getByText('Aprobadora de pagos')).toBeVisible();
    await expect(dialog.getByText('Aplicación Pagos, proyecto Operación')).toBeVisible();
    await expect(dialog.getByText('Colaborador')).toBeVisible();
    await expect(dialog.getByText('Toda la organización')).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Agregar' })).toHaveAttribute('title', 'Elige un rol primero');
  },
};

export const AccessWhatARoleAllows = {
  play: async ({ canvasElement }) => {
    const { dialog } = await openAccess(canvasElement);

    await click(dialog, 'Ver qué permite el rol Aprobadora de pagos');
    await expect(await dialog.findByText(/^Los permisos vienen del rol/, {}, { timeout: SETTLE })).toBeVisible();
    await expect(await dialog.findByText('Approve payments.', {}, { timeout: SETTLE })).toBeVisible();
    await click(dialog, 'Ocultar qué permite el rol Aprobadora de pagos');
    await waitFor(() => expect(dialog.queryByText(/^Los permisos vienen del rol/)).toBeNull());
  },
};

export const AccessAddARole = {
  play: async ({ canvasElement, args }) => {
    const { page, dialog } = await openAccess(canvasElement);

    await pick(dialog, 'Agregar un rol', 'Lectora');
    await click(dialog, 'Agregar');
    await expect(
      await dialog.findByText('Aplicación Contabilidad, proyecto Administración', {}, { timeout: SETTLE }),
    ).toBeVisible();
    await expect(args.onEvent).toHaveBeenCalledWith(expect.objectContaining({ action: TEAM_EVENTS.roleGiven }));
    await click(dialog, 'Cerrar');
    await expect(await (await rowOf(page, 'Finanzas')).findByText('3 roles')).toBeVisible();
  },
};

export const AccessRoleThatAllowsMoreThanYouHold = {
  play: async ({ canvasElement }) => {
    const { dialog } = await openAccess(canvasElement);

    await pick(dialog, 'Agregar un rol', 'Administrador');
    await click(dialog, 'Agregar');
    await expect(
      await dialog.findByText(
        'No puedes dar el rol Administrador: permite más de lo que tú tienes en Acme S.A.S. Pídeselo a quien administra la organización.',
        {},
        { timeout: SETTLE },
      ),
    ).toBeVisible();
  },
};

export const AccessRemoveARole = {
  play: async ({ canvasElement, args }) => {
    const { page, dialog } = await openAccess(canvasElement);

    await click(dialog, 'Quitar el rol Aprobadora de pagos');

    const confirm = await dialogOf(page, 'Quitar el rol Aprobadora de pagos del equipo Finanzas');

    await expect(
      confirm.getByText('Sus 6 personas dejan de tenerlo por este equipo. Quien lo tiene asignado directamente lo conserva.'),
    ).toBeVisible();
    await click(confirm, 'Quitar');
    await waitFor(() => expect(dialog.queryByText('Aprobadora de pagos')).toBeNull(), { timeout: SETTLE });
    await expect(args.onEvent).toHaveBeenCalledWith(expect.objectContaining({ action: TEAM_EVENTS.roleRemoved }));
  },
};

export const AccessOfATeamThatGivesNone = {
  play: async ({ canvasElement }) => {
    const { dialog } = await openAccess(canvasElement, 'Producto');

    await expect(await dialog.findByRole('heading', { name: 'Este equipo todavía no da acceso' })).toBeVisible();
    await expect(dialog.getByText('Agrega un rol y lo recibe quien entre al equipo. Quien salga lo pierde.')).toBeVisible();
  },
};

export const AccessReadOnly = {
  args: { readOnlyAccess: true },
  play: async ({ canvasElement }) => {
    const { dialog } = await openAccess(canvasElement);

    await expect(await dialog.findByText(/^Puedes ver lo que da el equipo/)).toBeVisible();
    await expect(dialog.getByRole('combobox', { name: 'Agregar un rol' })).toBeDisabled();

    const remove = dialog.getByRole('button', { name: 'Quitar el rol Aprobadora de pagos' });

    await expect(remove).toHaveAttribute('aria-disabled', 'true');
    await expect(remove).toHaveAttribute('title', 'Necesitas el permiso de administrar miembros');
  },
};

export const AccessFailed = {
  parameters: { people: { failing: ['teamRoles'] } },
  play: async ({ canvasElement }) => {
    const { dialog } = await openAccess(canvasElement);

    await expect(await dialog.findByRole('heading', { name: 'No pudimos traer el acceso del equipo' })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Reintentar' })).toBeEnabled();
  },
};

/* On a phone */

export const Phone = {
  parameters: { width: PHONE },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Equipos' })).toBeVisible();
    await expect((await rowOf(page, 'Finanzas')).getByRole('button', { name: 'Abrir Finanzas' })).toBeEnabled();
  },
};

export const PhoneAccess = {
  parameters: { width: PHONE },
  play: async ({ canvasElement }) => {
    const { dialog } = await openAccess(canvasElement);

    await expect(await dialog.findByRole('button', { name: 'Quitar el rol Aprobadora de pagos' })).toBeEnabled();
  },
};

export const PhoneRecord = {
  parameters: { width: PHONE },
  play: async ({ canvasElement }) => {
    const { dialog } = await openFinance(canvasElement);

    await expect(dialog.getByRole('tab', { name: 'Miembros' })).toHaveAttribute('aria-selected', 'true');
    await expect(await dialog.findByText('Laura Rojas')).toBeVisible();
  },
};

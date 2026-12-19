import { expect, fireEvent, fn, userEvent, waitFor, within } from '@storybook/test';
import { VeripassUserCreateGuidedDialog } from '@components/user/quick-actions/create/VeripassUserCreateGuidedDialog.component';
import { VeripassUserQuickStandardCreateDialog } from '@components/user/quick-actions/create/VeripassUserQuickStandardCreate';
import { USER_EVENTS } from '@components/user/user-management/manager/user-manager-flow';

import { ACME, KNOWN_DOCUMENT, MARTA_DOCUMENT } from '../../people-service.fixture';
import { SETTLE, dialogOf, pageOf, peopleDecorator, pick, typeInto, withPeople } from '../../people-story.helpers';

export default {
  title: 'User/Quick-Actions/VeripassUserCreateGuidedDialog',
  component: VeripassUserCreateGuidedDialog,
  parameters: { layout: 'fullscreen' },
  args: { locale: 'es', organization: ACME, isOpen: true, onClose: fn(), onCreated: fn(), onEvent: fn() },
  render: withPeople(VeripassUserCreateGuidedDialog),
  decorators: [peopleDecorator],
};

const WAIT = { timeout: SETTLE };
const opened = (canvasElement, name = 'Crear una persona') => dialogOf(pageOf(canvasElement), name);

/** A button of the family: one that cannot be used is still there, and says why. */
const press = async (dialog, name) => {
  const button = await dialog.findByRole('button', { name }, WAIT);

  await waitFor(() => expect(button).toBeEnabled(), WAIT);
  await waitFor(() => expect(button).not.toHaveAttribute('aria-disabled', 'true'), WAIT);
  await userEvent.click(button);
};

const heading = (dialog, name) => dialog.findByRole('heading', { name }, WAIT);

const fillMarta = async (dialog) => {
  await typeInto(await dialog.findByLabelText('Número de documento'), MARTA_DOCUMENT);
  await typeInto(dialog.getByLabelText('Nombres'), 'Marta');
  await typeInto(dialog.getByLabelText('Apellidos'), 'Cano');
  await typeInto(dialog.getByLabelText('Correo'), 'marta.cano@acme.co');
  await typeInto(dialog.getByLabelText('Teléfono'), '+57 301 555 0199');
};

/** Marta, up to the step that asks what she can do. */
const upToAccess = async (dialog) => {
  await fillMarta(dialog);
  await press(dialog, 'Continuar');
  await expect(await heading(dialog, '¿Qué puede hacer?')).toBeVisible();
  await dialog.findByRole('combobox', { name: 'Rol' }, WAIT);
};

/** Marta, created with what the dialog proposes. */
const createMarta = async (dialog) => {
  await upToAccess(dialog);
  await press(dialog, 'Continuar');
  await press(dialog, 'Crear persona');
  await expect(await heading(dialog, 'Marta Cano ya hace parte de Acme S.A.S.')).toBeVisible();
};

/* Who they are */

export const WhoTheyAre = {
  play: async ({ canvasElement, args }) => {
    const dialog = await opened(canvasElement);
    const steps = within(dialog.getByRole('navigation', { name: 'Pasos para crear la persona' }));

    await expect(await heading(dialog, '¿A quién vas a crear?')).toBeVisible();
    await expect(dialog.getByText('Paso 1 de 3')).toBeVisible();
    await expect(steps.getByText('Qué puede hacer')).toBeVisible();
    await expect(dialog.getByText('Queda como miembro de Acme S.A.S. y recibe un correo para entrar.')).toBeVisible();
    await press(dialog, 'Continuar');
    await expect(await dialog.findByText('Escribe el número de documento.')).toBeVisible();
    await typeInto(dialog.getByLabelText('Número de documento'), `${MARTA_DOCUMENT}{Enter}`);
    await expect(await dialog.findByText('Escribe los nombres.', {}, WAIT)).toBeVisible();
    await expect(dialog.getByText('Escribe los apellidos.')).toBeVisible();
    await expect(dialog.getByText('Escribe un correo válido.')).toBeVisible();
    await expect(dialog.getByRole('heading', { name: '¿A quién vas a crear?' })).toBeVisible();
    await expect(args.onEvent).not.toHaveBeenCalled();
  },
};

export const InEnglish = {
  args: { locale: 'en' },
  play: async ({ canvasElement }) => {
    const dialog = await opened(canvasElement, 'Create a person');

    await expect(await heading(dialog, 'Who are you creating?')).toBeVisible();
    await expect(dialog.getByText('Step 1 of 3')).toBeVisible();
    await expect(dialog.getByLabelText('Document number')).toBeVisible();
  },
};

export const Cancelled = {
  play: async ({ canvasElement, args }) => {
    const dialog = await opened(canvasElement);

    await press(dialog, 'Cancelar');
    await expect(args.onClose).toHaveBeenCalled();
    await expect(args.onCreated).not.toHaveBeenCalled();
  },
};

export const UnderItsFormerName = {
  render: withPeople(VeripassUserQuickStandardCreateDialog),
  play: async ({ canvasElement }) => {
    const dialog = await opened(canvasElement);

    await expect(await heading(dialog, '¿A quién vas a crear?')).toBeVisible();
  },
};

/* What they can do */

export const RoleAndTeams = {
  play: async ({ canvasElement, args }) => {
    const dialog = await opened(canvasElement);

    await upToAccess(dialog);
    await expect(dialog.getByText('Paso 2 de 3')).toBeVisible();
    await expect(dialog.getByRole('combobox', { name: 'Rol' })).toHaveValue('Miembro');
    await expect(dialog.getByText('Solo muestra su identidad a la organización. No ve a otras personas.')).toBeVisible();
    await pick(dialog, 'Rol', 'Colaborador');
    await expect(await dialog.findByText('Ve la organización, a sus personas y sus equipos. No cambia nada.')).toBeVisible();
    await pick(dialog, 'Equipos', 'Finanzas');
    await expect(
      await dialog.findByText('Por el equipo Finanzas recibe: Aprobadora de pagos en Pagos y Colaborador.'),
    ).toBeVisible();
    await press(dialog, 'Continuar');

    await expect(await heading(dialog, 'Revisa y crea')).toBeVisible();
    await expect(dialog.getByText('Le llega un correo a marta.cano@acme.co para crear su contraseña y entrar.')).toBeVisible();
    await expect(dialog.getByText('Marta Cano')).toBeVisible();
    await expect(dialog.getByText('Colaborador')).toBeVisible();
    await expect(dialog.getByText('Finanzas')).toBeVisible();
    await press(dialog, 'Atrás');
    await expect(await dialog.findByRole('combobox', { name: 'Rol' }, WAIT)).toHaveValue('Colaborador');
    await press(dialog, 'Continuar');
    await press(dialog, 'Crear persona');

    await expect(await heading(dialog, 'Marta Cano ya hace parte de Acme S.A.S.')).toBeVisible();
    await expect(dialog.getByText('Le enviamos el correo para entrar.')).toBeVisible();
    await expect(dialog.queryByRole('alert')).toBeNull();
    await expect(args.onCreated).toHaveBeenCalledWith(
      expect.objectContaining({ profile: expect.objectContaining({ primary_email_address: 'marta.cano@acme.co' }) }),
      { warnings: [], isNew: true, failedTeams: [] },
    );
    await expect(args.onEvent).toHaveBeenCalledWith(expect.objectContaining({ action: USER_EVENTS.created }));

    const open = dialog.getByRole('button', { name: 'Abrir su cuenta' });

    await expect(open).toHaveAttribute('aria-disabled', 'true');
    await expect(open).toHaveAttribute('title', 'Este producto no tiene una página para abrir la cuenta');
  },
};

export const OrganizationWithoutTeams = {
  parameters: { people: { teams: 'empty' } },
  play: async ({ canvasElement }) => {
    const dialog = await opened(canvasElement);

    await upToAccess(dialog);
    await expect(dialog.getByText('Esta organización todavía no tiene equipos.')).toBeVisible();
    await expect(dialog.getByRole('combobox', { name: 'Equipos' })).toBeDisabled();
  },
};

export const RolesAndTeamsFail = {
  parameters: { people: { failing: ['accessDetail', 'teams'] } },
  play: async ({ canvasElement }) => {
    const dialog = await opened(canvasElement);

    await fillMarta(dialog);
    await press(dialog, 'Continuar');
    await expect(await heading(dialog, 'No pudimos traer los roles y los equipos')).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Reintentar' })).toBeVisible();
    await press(dialog, 'Continuar');
    await expect(await heading(dialog, 'Revisa y crea')).toBeVisible();
    await press(dialog, 'Crear persona');
    await expect(await heading(dialog, 'Marta Cano ya hace parte de Acme S.A.S.')).toBeVisible();
  },
};

export const RolesAndTeamsRefused = {
  parameters: { people: { refusing: ['accessDetail', 'teams'] } },
  play: async ({ canvasElement }) => {
    const dialog = await opened(canvasElement);

    await fillMarta(dialog);
    await press(dialog, 'Continuar');
    await expect(await heading(dialog, 'No puedes ver los roles y los equipos')).toBeVisible();
    await expect(dialog.queryByRole('button', { name: 'Reintentar' })).toBeNull();
  },
};

/* The person, created */

export const OpensTheAccount = {
  args: { onOpenAccount: fn() },
  play: async ({ canvasElement, args }) => {
    const dialog = await opened(canvasElement);

    await createMarta(dialog);
    await press(dialog, 'Abrir su cuenta');
    await expect(args.onOpenAccount).toHaveBeenCalledWith(
      expect.objectContaining({ profile: expect.objectContaining({ primary_email_address: 'marta.cano@acme.co' }) }),
    );
    await expect(args.onClose).toHaveBeenCalled();
  },
};

export const CreatesAnother = {
  play: async ({ canvasElement }) => {
    const dialog = await opened(canvasElement);

    await createMarta(dialog);
    await press(dialog, 'Crear otra');
    await expect(await heading(dialog, '¿A quién vas a crear?')).toBeVisible();
    await expect(dialog.getByLabelText('Número de documento')).toHaveValue('');
    await expect(dialog.getByText('Paso 1 de 3')).toBeVisible();
  },
};

export const AccountThatAlreadyExists = {
  play: async ({ canvasElement, args }) => {
    const dialog = await opened(canvasElement);
    const documentField = await dialog.findByLabelText('Número de documento');

    await typeInto(documentField, KNOWN_DOCUMENT);
    // Leaving the field, said outright: a preview that runs in the background sends no blur by itself.
    await fireEvent.focusOut(documentField);
    await expect(
      await dialog.findByText(
        'Carlos Peña ya tiene cuenta en Veripass. Solo la agregamos a la organización: sus datos son suyos y no cambian.',
        {},
        WAIT,
      ),
    ).toBeVisible();
    await expect(dialog.getByLabelText('Nombres')).toBeDisabled();
    await press(dialog, 'Continuar');
    await dialog.findByRole('combobox', { name: 'Rol' }, WAIT);
    await press(dialog, 'Continuar');
    await expect(await dialog.findByText('Ya tiene cuenta: solo la agregamos a Acme S.A.S.')).toBeVisible();
    await expect(dialog.getByText('Carlos Peña')).toBeVisible();
    // Their data is theirs: who adds them is not shown their email or their phone.
    await expect(dialog.queryByText('Correo')).toBeNull();
    await expect(dialog.queryByText(/andina\.co/)).toBeNull();
    await press(dialog, 'Crear persona');
    await expect(await heading(dialog, 'Carlos Peña ya hace parte de Acme S.A.S.')).toBeVisible();
    await expect(dialog.getByText('Entra con la cuenta que ya tenía.')).toBeVisible();
    await expect(args.onCreated).toHaveBeenCalledWith(expect.objectContaining({ id: 'user-carlos' }), {
      warnings: [],
      isNew: false,
      failedTeams: [],
    });
  },
};

export const WithoutAnOrganization = {
  args: { organization: null },
  play: async ({ canvasElement }) => {
    const dialog = await opened(canvasElement);

    await expect(dialog.getByText('Paso 1 de 2')).toBeVisible();
    await expect(dialog.getByText('Recibe un correo para entrar.')).toBeVisible();
    await fillMarta(dialog);
    await press(dialog, 'Continuar');
    await expect(await heading(dialog, 'Revisa y crea')).toBeVisible();
    await expect(dialog.queryByText('Rol')).toBeNull();
    await press(dialog, 'Crear persona');
    await expect(await heading(dialog, 'Marta Cano ya tiene cuenta en Veripass')).toBeVisible();
  },
};

/* When something does not go through */

export const NotAllowedToCreate = {
  parameters: { people: { refusing: ['createAccount'] } },
  play: async ({ canvasElement, args }) => {
    const dialog = await opened(canvasElement);

    await upToAccess(dialog);
    await press(dialog, 'Continuar');
    await press(dialog, 'Crear persona');
    await expect(await dialog.findByText('No tienes permiso para crear personas.', {}, WAIT)).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Revisa y crea' })).toBeVisible();
    await expect(args.onCreated).not.toHaveBeenCalled();
    await expect(args.onEvent).toHaveBeenCalledWith(expect.objectContaining({ action: USER_EVENTS.createError }));
  },
};

export const CreatedWithWhatIsMissing = {
  parameters: { people: { failing: ['role', 'teamMember', 'resetLink'] } },
  play: async ({ canvasElement, args }) => {
    const dialog = await opened(canvasElement);

    await upToAccess(dialog);
    await pick(dialog, 'Equipos', 'Finanzas');
    await press(dialog, 'Continuar');
    await press(dialog, 'Crear persona');
    await expect(await heading(dialog, 'Marta Cano ya hace parte de Acme S.A.S.')).toBeVisible();
    await expect(dialog.getByText('Creamos la cuenta, pero no pudimos darle el rol Miembro.')).toBeVisible();
    await expect(dialog.getByText('No pudimos agregarla a: Finanzas. Agrégala desde el equipo.')).toBeVisible();
    await expect(dialog.getByText(/^Creamos la cuenta, pero no pudimos enviarle el correo para entrar/)).toBeVisible();
    await expect(dialog.queryByText('Le enviamos el correo para entrar.')).toBeNull();
    await expect(args.onCreated).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ warnings: ['roleFailed', 'teamFailed', 'emailFailed'] }),
    );
  },
};

import { expect, fireEvent, fn, waitFor } from '@storybook/test';
import { VeripassUserQuickStandardCreate } from '@components/user/quick-actions/create/VeripassUserQuickStandardCreate';
import { USER_EVENTS } from '@components/user/user-management/manager/user-manager-flow';

import { ACME, KNOWN_DOCUMENT, MARTA_DOCUMENT } from '../../people-service.fixture';
import { PHONE, SETTLE, click, pageOf, peopleDecorator, typeInto, withPeople } from '../../people-story.helpers';

export default {
  title: 'User/Quick-Actions/VeripassUserQuickStandardCreate',
  component: VeripassUserQuickStandardCreate,
  parameters: { layout: 'fullscreen', width: 720 },
  args: { locale: 'es', organization: ACME, onEvent: fn(), setIsOpen: fn() },
  render: withPeople(VeripassUserQuickStandardCreate),
  decorators: [peopleDecorator],
};

const fillMarta = async (scope) => {
  await typeInto(await scope.findByLabelText('Número de documento'), MARTA_DOCUMENT);
  await typeInto(scope.getByLabelText('Nombres'), 'Marta');
  await typeInto(scope.getByLabelText('Apellidos'), 'Cano');
  await typeInto(scope.getByLabelText('Correo'), 'marta.cano@acme.co');
  await typeInto(scope.getByLabelText('Teléfono'), '+57 301 555 0199');
};

const createdEvent = (args) =>
  args.onEvent.mock.calls.map(([event]) => event).find((event) => event.action === USER_EVENTS.created);

/* Inside a popup of the host */

export const Form = {
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await expect(page.getByText(/^Si ya tiene cuenta en Veripass la encontramos por su documento/)).toBeVisible();
    await expect(page.queryByRole('heading', { name: 'Crear una persona' })).toBeNull();
    await fillMarta(page);
    await click(page, 'Crear');
    await waitFor(() => expect(args.setIsOpen).toHaveBeenCalledWith(false), { timeout: SETTLE });

    const event = createdEvent(args);

    await expect(event.namespace).toBe('veripass');
    await expect(event.payload.success).toBe(true);
    await expect(event.payload.result.profile.primary_email_address).toBe('marta.cano@acme.co');
    await expect(event.payload.result.profile.primary_national_id.identification).toBe(MARTA_DOCUMENT);
  },
};

export const FormWithHeader = {
  args: { ui: { showHeader: true } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Crear una persona' })).toBeVisible();
    await expect(page.getByText('Queda como miembro de Acme S.A.S. y recibe un correo para entrar.')).toBeVisible();
  },
};

export const FormInEnglish = {
  args: { locale: 'en', ui: { showHeader: true } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Create a person' })).toBeVisible();
    await expect(page.getByLabelText('Document number')).toBeVisible();
  },
};

export const WhatIsMissing = {
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Crear');
    await expect(await page.findByText('Escribe el número de documento.')).toBeVisible();
    await typeInto(page.getByLabelText('Número de documento'), MARTA_DOCUMENT);
    await click(page, 'Crear');
    await expect(await page.findByText('Escribe los nombres.', {}, { timeout: SETTLE })).toBeVisible();
    await expect(page.getByText('Escribe los apellidos.')).toBeVisible();
    await expect(page.getByText('Escribe un correo válido.')).toBeVisible();
    await expect(args.onEvent).not.toHaveBeenCalled();
  },
};

export const AccountThatAlreadyExists = {
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    const documentField = await page.findByLabelText('Número de documento');

    await typeInto(documentField, KNOWN_DOCUMENT);
    // Leaving the field, said outright: a preview that runs in the background sends no blur by itself.
    await fireEvent.focusOut(documentField);
    await expect(
      await page.findByText(
        'Carlos Peña ya tiene cuenta en Veripass. Solo la agregamos a la organización.',
        {},
        { timeout: SETTLE },
      ),
    ).toBeVisible();
    await click(page, 'Crear');
    await waitFor(() => expect(args.setIsOpen).toHaveBeenCalledWith(false), { timeout: SETTLE });
    await expect(createdEvent(args).payload.result.id).toBe('user-carlos');
  },
};

export const Fails = {
  parameters: { people: { failing: ['createAccount'] } },
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await fillMarta(page);
    await click(page, 'Crear');
    await expect(await page.findByText('No pudimos hacerlo. Inténtalo de nuevo.', {}, { timeout: SETTLE })).toBeVisible();
    await expect(page.getByLabelText('Nombres')).toHaveValue('Marta');
    await expect(args.onEvent).toHaveBeenCalledWith(expect.objectContaining({ action: USER_EVENTS.createError }));
    await expect(args.setIsOpen).not.toHaveBeenCalled();
  },
};

export const Refused = {
  parameters: { people: { refusing: ['createAccount'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await fillMarta(page);
    await click(page, 'Crear');
    await expect(await page.findByText('No tienes permiso para crear personas.', {}, { timeout: SETTLE })).toBeVisible();
  },
};

export const CreatedButTheEmailFailed = {
  parameters: { people: { failing: ['resetLink'] } },
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await fillMarta(page);
    await click(page, 'Crear');
    await expect(
      await page.findByText(/^Creamos la cuenta, pero no pudimos enviarle el correo para entrar/, {}, { timeout: SETTLE }),
    ).toBeVisible();
    await expect(createdEvent(args).payload.success).toBe(true);
  },
};

export const FormOnAPhone = {
  parameters: { width: PHONE },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByLabelText('Número de documento')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Crear' })).toBeEnabled();
  },
};

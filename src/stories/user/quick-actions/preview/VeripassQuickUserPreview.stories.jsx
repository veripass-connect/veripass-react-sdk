import { expect, fn, within } from '@storybook/test';
import {
  VeripassQuickUserPreview,
  VeripassQuickUserPreviewDialog,
} from '@components/user/quick-actions/preview/VeripassQuickUserPreview';
import { NAVIGATION_TARGETS } from '@components/user/user-management/manager/user-manager-flow';

import { ACME, DIEGO_ID, peopleServicesOf } from '../../people-service.fixture';
import { PHONE, SETTLE, click, dialogOf, pageOf, peopleDecorator, withPeople } from '../../people-story.helpers';

const DIEGO = peopleServicesOf().store.accounts.find((account) => account.id === DIEGO_ID);

export default {
  title: 'User/Quick-Actions/VeripassQuickUserPreview',
  component: VeripassQuickUserPreview,
  parameters: { layout: 'fullscreen', width: 720 },
  args: { locale: 'es', organization: ACME, entity: DIEGO, onNavigate: fn(), setIsOpen: fn() },
  render: withPeople(VeripassQuickUserPreview),
  decorators: [peopleDecorator],
};

const factOf = (scope, label) => scope.getByText(label, { selector: 'dt' }).nextElementSibling;

export const Preview = {
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);
    const card = within(await page.findByRole('region', { name: 'Diego Mora' }));

    await expect(card.getByText('diego.mora@acme.co')).toBeVisible();
    await expect(factOf(card, 'Usuario')).toHaveTextContent('diego.mora');
    await expect(factOf(card, 'Teléfono')).toHaveTextContent('+57 310 555 0170');
    await expect(factOf(card, 'Verificación')).toHaveTextContent('Identificada, sin verificar');
    await expect(await card.findByText('2 de noviembre de 2026', {}, { timeout: SETTLE })).toBeVisible();
    await expect(factOf(card, 'Roles')).toHaveTextContent('Miembro');
    await expect(factOf(card, 'Equipos')).toHaveTextContent('Finanzas');
    await click(card, 'Abrir la cuenta');
    await expect(args.onNavigate).toHaveBeenCalledWith(NAVIGATION_TARGETS.account, DIEGO_ID);
    await expect(args.setIsOpen).toHaveBeenCalledWith(false);
  },
};

export const PreviewInEnglish = {
  args: { locale: 'en' },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const card = within(await page.findByRole('region', { name: 'Diego Mora' }));

    await expect(factOf(card, 'Verification')).toHaveTextContent('Identified, not verified');
    await expect(card.getByRole('button', { name: 'Open the account' })).toBeEnabled();
  },
};

export const WithoutOnNavigate = {
  args: { onNavigate: null },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const open = await page.findByRole('button', { name: 'Abrir la cuenta' });

    await expect(open).toBeEnabled();
    await expect(open).not.toHaveAttribute('aria-disabled', 'true');
  },
};

export const PersonAsAFlatProfile = {
  args: { entity: { id: DIEGO_ID, ...DIEGO.profile } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const card = within(await page.findByRole('region', { name: 'Diego Mora' }));

    await expect(factOf(card, 'Usuario')).toHaveTextContent('diego.mora');
    await expect(await card.findByText('Finanzas', {}, { timeout: SETTLE })).toBeVisible();
  },
};

export const PreviewOnAPhone = {
  parameters: { width: PHONE },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('button', { name: 'Abrir la cuenta' })).toBeEnabled();
  },
};

export const Dialog = {
  args: { isOpen: true, onClose: fn() },
  render: withPeople(VeripassQuickUserPreviewDialog),
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);
    const dialog = await dialogOf(page, 'Diego Mora');

    await expect(dialog.getByText('diego.mora@acme.co')).toBeVisible();
    await expect(await dialog.findByText('Finanzas', {}, { timeout: SETTLE })).toBeVisible();
    await click(dialog, 'Abrir la cuenta');
    await expect(args.onNavigate).toHaveBeenCalledWith(NAVIGATION_TARGETS.account, DIEGO_ID);
    await expect(args.onClose).toHaveBeenCalled();
  },
};

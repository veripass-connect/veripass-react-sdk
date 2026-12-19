import React from 'react';
import { expect, fn, within } from '@storybook/test';
import { VeripassUserProfileView } from '@components/user/profile/VeripassUserProfileView';
import { NAVIGATION_TARGETS } from '@components/user/user-management/manager/user-manager-flow';

import { DIEGO_ID, LAURA_ID, peopleServicesOf } from '../people-service.fixture';
import { PHONE, click, pageOf, peopleDecorator } from '../people-story.helpers';

const ACCOUNTS = peopleServicesOf().store.accounts;
const LAURA = ACCOUNTS.find((account) => account.id === LAURA_ID);
const DIEGO = ACCOUNTS.find((account) => account.id === DIEGO_ID);

export default {
  title: 'User/Profile/VeripassUserProfileView',
  component: VeripassUserProfileView,
  parameters: { layout: 'fullscreen', width: 720 },
  args: { locale: 'es', veripassIdentity: LAURA, onNavigate: fn() },
  render: (args) => <VeripassUserProfileView {...args} />,
  decorators: [peopleDecorator],
};

const factOf = (scope, label) => scope.getByText(label, { selector: 'dt' }).nextElementSibling;

export const Card = {
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);
    const card = within(await page.findByRole('region', { name: 'Laura Rojas' }));

    await expect(card.getByText('laura.rojas@acme.co')).toBeVisible();
    await expect(card.getByText('Verificada')).toBeVisible();
    await expect(factOf(card, 'Documento')).toHaveTextContent('Cédula de ciudadanía, termina en 6789');
    await expect(factOf(card, 'Teléfono')).toHaveTextContent('+57 300 555 0142');
    await expect(factOf(card, 'Usuario')).toHaveTextContent('laura.rojas');
    await expect(card.getByText('https://me.veripass.com.co/laura.rojas')).toBeVisible();
    await expect(card.queryByText('1020456789')).toBeNull();
    await expect(card.getByRole('button', { name: 'Copiar el enlace' })).toBeEnabled();
    await click(card, 'Editar mi perfil');
    await expect(args.onNavigate).toHaveBeenCalledWith(NAVIGATION_TARGETS.profileEdit, LAURA_ID);
  },
};

export const CardInEnglish = {
  args: { locale: 'en' },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const card = within(await page.findByRole('region', { name: 'Laura Rojas' }));

    await expect(card.getByText('Verified')).toBeVisible();
    await expect(card.getByRole('button', { name: 'Edit my profile' })).toBeEnabled();
  },
};

export const WithoutAPageToEdit = {
  args: { onNavigate: null },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const edit = await page.findByRole('button', { name: 'Editar mi perfil' });

    await expect(edit).toHaveAttribute('aria-disabled', 'true');
    await expect(edit).toHaveAttribute('title', 'Este producto no tiene una página para editar el perfil');
  },
};

export const WithoutAUsername = {
  args: { veripassIdentity: { ...DIEGO, profile: { ...DIEGO.profile, username: '' } } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const copy = await page.findByRole('button', { name: 'Copiar el enlace' });

    await expect(page.getByText('Identificada, sin verificar')).toBeVisible();
    await expect(copy).toHaveAttribute('aria-disabled', 'true');
    await expect(copy).toHaveAttribute('title', 'La cuenta no tiene un usuario para un enlace público');
  },
};

export const AnotherPublicProfileAddress = {
  args: { publicProfileOrigin: 'https://me.veripass.com' },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('https://me.veripass.com/laura.rojas')).toBeVisible();
  },
};

export const CardOnAPhone = {
  parameters: { width: PHONE },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('button', { name: 'Editar mi perfil' })).toBeEnabled();
  },
};

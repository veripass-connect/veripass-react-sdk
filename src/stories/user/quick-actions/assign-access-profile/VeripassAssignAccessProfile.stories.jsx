import { expect, fn, waitFor } from '@storybook/test';
import { VeripassAssignAccessProfile } from '@components/user/quick-actions/assign-access-profile/VeripassAssignAccessProfile';
import { USER_EVENTS } from '@components/user/user-management/manager/user-manager-flow';

import { ACME, DIEGO_ID, peopleServicesOf } from '../../people-service.fixture';
import { PHONE, SETTLE, click, pageOf, peopleDecorator, pick, withPeople } from '../../people-story.helpers';

const DIEGO = peopleServicesOf().store.accounts.find((account) => account.id === DIEGO_ID);

export default {
  title: 'User/Quick-Actions/VeripassAssignAccessProfile',
  component: VeripassAssignAccessProfile,
  parameters: { layout: 'fullscreen', width: 480 },
  args: { locale: 'es', organization: ACME, entitySelected: DIEGO, onEvent: fn(), setIsOpen: fn() },
  render: withPeople(VeripassAssignAccessProfile),
  decorators: [peopleDecorator],
};

export const Assign = {
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);
    const submit = await page.findByRole('button', { name: 'Asignar el perfil' });

    await expect(submit).toHaveAttribute('title', 'Elige primero un perfil');
    await pick(page, 'Perfil de acceso', 'Analista de tesorería');
    await click(page, 'Asignar el perfil');
    await waitFor(
      () => expect(args.onEvent).toHaveBeenCalledWith(expect.objectContaining({ action: USER_EVENTS.profileAssigned })),
      {
        timeout: SETTLE,
      },
    );
    await expect(args.setIsOpen).toHaveBeenCalledWith(false);
  },
};

export const WithHeaderAndHostLabels = {
  args: {
    ui: {
      showHeader: true,
      labels: {
        headers: { title: 'Perfil para Diego', subtitle: 'Recibe todos sus roles de una vez.' },
        buttons: { assignProfile: { default: 'Asignar' } },
      },
    },
  },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Perfil para Diego' })).toBeVisible();
    await expect(page.getByText('Recibe todos sus roles de una vez.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Asignar' })).toBeVisible();
  },
};

export const InEnglish = {
  args: { locale: 'en', ui: { showHeader: true } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Assign an access profile' })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Access profile' })).toBeVisible();
  },
};

export const Fails = {
  parameters: { people: { failing: ['assignProfile'] } },
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await pick(page, 'Perfil de acceso', 'Auditoría');
    await click(page, 'Asignar el perfil');
    await expect(await page.findByText('No pudimos hacerlo. Inténtalo de nuevo.', {}, { timeout: SETTLE })).toBeVisible();
    await expect(args.onEvent).toHaveBeenCalledWith(expect.objectContaining({ action: USER_EVENTS.profileError }));
    await expect(args.setIsOpen).not.toHaveBeenCalled();
  },
};

export const ProfilesRefused = {
  parameters: { people: { refusing: ['profiles'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(
      await page.findByText('No tienes permiso para ver los perfiles de acceso.', {}, { timeout: SETTLE }),
    ).toBeVisible();
  },
};

export const OnAPhone = {
  parameters: { width: PHONE },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('combobox', { name: 'Perfil de acceso' })).toBeVisible();
  },
};

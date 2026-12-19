import { expect, userEvent, within } from '@storybook/test';
import { VeripassMyPrincipalTeamList } from '@components/team/team-management/preview/VeripassMyPrincipalTeamList';

import { ACME, LAURA_VIEWER } from '../../../user/people-service.fixture';
import { PHONE, SETTLE, click, pageOf, peopleDecorator, withPeople } from '../../../user/people-story.helpers';

export default {
  title: 'Team/VeripassMyPrincipalTeamList',
  component: VeripassMyPrincipalTeamList,
  parameters: { layout: 'fullscreen', width: 480 },
  args: { locale: 'es', organization: ACME, viewer: LAURA_VIEWER },
  render: withPeople(VeripassMyPrincipalTeamList),
  decorators: [peopleDecorator],
};

export const MyTeam = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Mi equipo' })).toBeVisible();
    await expect(await page.findByRole('combobox', { name: 'Equipo' }, { timeout: SETTLE })).toHaveValue('Finanzas');
    await expect(await page.findByText('Laura Rojas')).toBeVisible();
    await expect(page.getByText('Líder')).toBeVisible();
    await expect(page.queryByText('Inés Duarte')).toBeNull();
    await click(page, 'Ver las 6 personas');
    await expect(await page.findByText('Inés Duarte')).toBeVisible();
    await click(page, 'Ver menos');
    await expect(page.queryByText('Inés Duarte')).toBeNull();
  },
};

export const AnotherTeam = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const team = await page.findByRole('combobox', { name: 'Equipo' }, { timeout: SETTLE });

    await userEvent.click(team);
    await userEvent.click(await within(team.ownerDocument.body).findByRole('option', { name: 'Operaciones' }));
    await expect(await page.findByText('Julián Vargas')).toBeVisible();
    await expect(page.queryByText('Diego Mora')).toBeNull();
  },
};

export const InEnglish = {
  args: { locale: 'en' },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'My team' })).toBeVisible();
    await expect(await page.findByText('Laura Rojas', {}, { timeout: SETTLE })).toBeVisible();
  },
};

export const WithoutTeam = {
  args: { viewer: { ids: ['user-nobody'], isAdmin: false } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText(/^Todavía no haces parte de un equipo/, {}, { timeout: SETTLE })).toBeVisible();
    await expect(page.queryByRole('combobox')).toBeNull();
  },
};

export const Loading = {
  parameters: { people: { pending: ['teams'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Mi equipo' })).toBeVisible();
    await expect(page.queryByText('Laura Rojas')).toBeNull();
  },
};

export const Failed = {
  parameters: { people: { failing: ['teams'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('No pudimos traer tu equipo. Inténtalo de nuevo.', {}, { timeout: SETTLE })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Reintentar' })).toBeEnabled();
  },
};

export const Phone = {
  parameters: { width: PHONE },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('Laura Rojas', {}, { timeout: SETTLE })).toBeVisible();
  },
};

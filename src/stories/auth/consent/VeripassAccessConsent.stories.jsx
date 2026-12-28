import React from 'react';
import { expect, fn, userEvent, waitFor, within } from '@storybook/test';
import { VeripassAccessConsent } from '@components/auth/consent/VeripassAccessConsent.component';

import { EMAIL, HERO } from '../access/access-story.helpers';
import {
  ACME,
  ACTIONS,
  ANDINA,
  CONSENT,
  CONSENT_WITH_HELD,
  MARKUP_CONSENT,
  NOVA,
  UNREADABLE_CONSENT,
  UNVERIFIED_CONSENT,
  PERSONAL_CONSENT,
  PUBLISHED_CONSENT,
  PUBLISHED_ON_DEVICE_CONSENT,
} from './consent.fixture';

const VIEWPORTS = {
  consentPhone: { name: 'Phone, 375 px', styles: { width: '375px', height: '812px' } },
  consentWindow: { name: 'Window, 1140 px', styles: { width: '1140px', height: '800px' } },
};

/** Every story hands the decision to `onDecision`, so no form ever leaves the page. */
export default {
  title: 'Authentication/consent/VeripassAccessConsent',
  component: VeripassAccessConsent,
  parameters: { layout: 'fullscreen', viewport: { viewports: VIEWPORTS } },
  args: { consent: CONSENT, actions: ACTIONS, ui: { heroImage: HERO }, onDecision: fn() },
  decorators: [
    (Story) => (
      <div
        style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', background: 'var(--veripass-ui-bg-page, #eef1f5)' }}
      >
        <Story />
      </div>
    ),
  ],
};

const listOf = (canvas, name = 'What it will be able to do') =>
  within(canvas.getByRole('list', { name }))
    .getAllByRole('listitem')
    .map((item) => item.textContent);

/** Opens the picker and takes an organization. The list of options is drawn outside the canvas. */
const chooseOrganization = async (canvasElement, name, label = 'Organization') => {
  await userEvent.click(within(canvasElement).getByRole('combobox', { name: label }));
  await userEvent.click(await within(canvasElement.ownerDocument.body).findByRole('option', { name }));
};

const hasNoSidewaysScroll = (canvasElement) => {
  const page = canvasElement.ownerDocument.documentElement;

  return page.scrollWidth <= page.clientWidth;
};

/* Asking */

export const Ask = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'Claude wants to use your account' })).toHaveFocus();
    await expect(canvas.getByText('When you finish you go back to claude.ai.')).toBeVisible();
    await expect(canvas.getByText(EMAIL)).toBeVisible();
    await expect(canvas.queryByRole('button', { name: 'Change' })).toBeNull();
    await expect(canvas.getByRole('combobox', { name: 'Organization' })).toHaveValue(ACME.name);
    await expect(listOf(canvas)).toEqual([
      'See your name and your email',
      'Read the workflows of the organization',
      'Run workflows in your name',
    ]);
    await expect(canvas.getByRole('button', { name: 'Allow' })).toBeEnabled();
    await expect(canvas.getByRole('button', { name: 'Cancel' })).toBeEnabled();
    await expect(canvas.getByText(/It only receives permissions that you hold in that organization/)).toBeVisible();
    await expect(canvas.queryByRole('alert')).toBeNull();
    await expect(args.onDecision).not.toHaveBeenCalled();
  },
};

export const Personal = {
  args: { consent: PERSONAL_CONSENT },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'Notes wants to use your account' })).toHaveFocus();
    await expect(canvas.queryByRole('combobox', { name: 'Organization' })).toBeNull();
    await expect(listOf(canvas)).toEqual(['See your name and your email']);
    await expect(canvas.getByText(/It receives only what is listed, about you/)).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Allow' }));
    await expect(args.onDecision).toHaveBeenCalledWith({ decision: 'allow', organizationId: '' });
  },
};

export const AskWithAnotherAccount = {
  args: { onChangeAccount: fn() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.click(await canvas.findByRole('button', { name: 'Change' }));
    await expect(args.onChangeAccount).toHaveBeenCalledTimes(1);
    await expect(args.onDecision).not.toHaveBeenCalled();
  },
};

export const UnverifiedApplication = {
  args: { consent: UNVERIFIED_CONSENT },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'Reports assistant wants to use your account' })).toBeVisible();
    await expect(canvas.getByRole('alert')).toHaveTextContent(
      'Veripass has not verified who publishes this application. Allow it only if you trust reports.example.com.',
    );
    await expect(listOf(canvas)).toEqual(['See your name and your email', 'See members']);
    await expect(canvas.getByRole('button', { name: 'Allow' })).toBeEnabled();
  },
};

export const PublishedApplication = {
  args: { consent: PUBLISHED_CONSENT },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      'This application is published by claude.ai. Veripass has not reviewed it. Allow it only if you trust that site.',
    );
    await expect(canvas.getByRole('button', { name: 'Allow' })).toBeEnabled();
  },
};

export const SpanishPublishedOnDevice = {
  args: { consent: PUBLISHED_ON_DEVICE_CONSENT, locale: 'es' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      'Esta aplicación dice ser la que publica claude.ai y corre en tu computador, donde Veripass no puede comprobarlo.',
    );
  },
};

/* The organization */

export const NoPermissions = {
  args: { consent: CONSENT_WITH_HELD, organizationId: ANDINA.id },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByRole('heading', { name: 'Claude cannot use your account in Andina Logística' }),
    ).toBeVisible();
    await expect(canvas.getByText('Your role in that organization has none of the permissions it asks for.')).toBeVisible();
    await expect(canvas.getByRole('combobox', { name: 'Organization' })).toHaveValue(ANDINA.name);
    await expect(canvas.getByText('Choose another organization or ask whoever administers it for the permission.')).toBeVisible();
    await expect(canvas.queryByRole('list', { name: 'What it will be able to do' })).toBeNull();
    await expect(canvas.getByRole('button', { name: 'Allow' })).toBeDisabled();
    await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }));
    await expect(args.onDecision).toHaveBeenCalledWith({ decision: 'deny', organizationId: ANDINA.id });
  },
};

export const ChangeOfOrganization = {
  args: { consent: CONSENT_WITH_HELD },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await canvas.findByRole('heading', { name: 'Claude wants to use your account' });
    await expect(listOf(canvas)).toHaveLength(3);

    await chooseOrganization(canvasElement, NOVA.name);
    await expect(canvas.getByRole('combobox', { name: 'Organization' })).toHaveValue(NOVA.name);
    await expect(listOf(canvas)).toEqual(['See your name and your email', 'Read the workflows of the organization']);

    await chooseOrganization(canvasElement, ANDINA.name);
    await expect(
      await canvas.findByRole('heading', { name: 'Claude cannot use your account in Andina Logística' }),
    ).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Allow' })).toBeDisabled();

    await chooseOrganization(canvasElement, ACME.name);
    await expect(await canvas.findByRole('heading', { name: 'Claude wants to use your account' })).toBeVisible();
    await expect(listOf(canvas)).toHaveLength(3);
    await userEvent.click(canvas.getByRole('button', { name: 'Allow' }));
    await expect(args.onDecision).toHaveBeenCalledWith({ decision: 'allow', organizationId: ACME.id });
  },
};

/* What the service answered */

export const RefusedByTheService = {
  args: { problem: 'nothing_to_give', organizationId: ANDINA.id },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByRole('heading', { name: 'Claude cannot use your account in Andina Logística' }),
    ).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Allow' })).toBeDisabled();
    await expect(canvas.queryByRole('alert')).toBeNull();

    await chooseOrganization(canvasElement, ACME.name);
    await expect(await canvas.findByRole('heading', { name: 'Claude wants to use your account' })).toBeVisible();
    await expect(listOf(canvas)).toHaveLength(3);
    await userEvent.click(canvas.getByRole('button', { name: 'Allow' }));
    await expect(args.onDecision).toHaveBeenCalledWith({ decision: 'allow', organizationId: ACME.id });
  },
};

export const ProblemAnswered = {
  args: { problem: 'second_step_owed', organizationId: ANDINA.id },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      'That organization asks for a second step when signing in. Sign out and sign in again.',
    );
    await expect(canvas.getByRole('combobox', { name: 'Organization' })).toHaveValue(ANDINA.name);
    await expect(canvas.getByRole('button', { name: 'Allow' })).toBeEnabled();

    await chooseOrganization(canvasElement, ACME.name);
    await waitFor(() => expect(canvas.queryByRole('alert')).toBeNull());
  },
};

export const ProblemNotKnown = {
  args: { problem: '<b>Your account was locked, call 555-0100</b>' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('alert')).toHaveTextContent('Something failed on our side. Try again in a moment.');
    await expect(canvas.queryByText(/555-0100/)).toBeNull();
  },
};

/* The decision */

export const Returning = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.click(await canvas.findByRole('button', { name: 'Allow' }));
    await expect(await canvas.findByRole('heading', { name: 'Going back to Claude' })).toHaveFocus();
    await expect(canvas.getByRole('status', { name: 'Going back' })).toBeVisible();
    await expect(
      canvas.getByText('It can now use your account in Acme S.A.S. You can close this window if it does not go back by itself.'),
    ).toBeVisible();
    await expect(canvas.queryByRole('button', { name: 'Allow' })).toBeNull();
    await expect(args.onDecision).toHaveBeenCalledTimes(1);
    await expect(args.onDecision).toHaveBeenCalledWith({ decision: 'allow', organizationId: ACME.id });
  },
};

export const Cancelled = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.click(await canvas.findByRole('button', { name: 'Cancel' }));
    await expect(await canvas.findByRole('heading', { name: 'You did not allow the access' })).toHaveFocus();
    await expect(canvas.getByText('Claude received nothing from your account. You can close this window.')).toBeVisible();
    await expect(canvas.queryByRole('button')).toBeNull();
    await expect(args.onDecision).toHaveBeenCalledTimes(1);
    await expect(args.onDecision).toHaveBeenCalledWith({ decision: 'deny', organizationId: ACME.id });
  },
};

/* What cannot be drawn */

export const UnreadableModel = {
  args: { consent: UNREADABLE_CONSENT },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'This could not go on' })).toBeVisible();
    await expect(canvas.getByText(/Veripass could not read what the application asks for/)).toBeVisible();
    await expect(canvas.queryByRole('button')).toBeNull();
    await expect(canvas.queryByRole('combobox')).toBeNull();
    await expect(args.onDecision).not.toHaveBeenCalled();
  },
};

export const FlowExpired = {
  args: { consent: null, problem: 'expired' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'This could not go on' })).toBeVisible();
    await expect(canvas.getByText(/This sign-in expired or was opened in another browser/)).toBeVisible();
    await expect(canvas.queryByRole('button')).toBeNull();
  },
};

export const WithoutAnAddress = {
  args: { actions: null, onDecision: undefined },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'This could not go on' })).toBeVisible();
    await expect(canvas.queryByRole('button', { name: 'Allow' })).toBeNull();
  },
};

export const NamesAreText = {
  args: { consent: MARKUP_CONSENT },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const heading = await canvas.findByRole('heading');

    await expect(heading).toHaveTextContent('<img src=x onerror="document.title=1"> Claude wants to use your account');
    await expect(heading.querySelector('img')).toBeNull();
    await expect(canvas.getByText('When you finish you go back to <b>claude.ai</b>.')).toBeVisible();
    await expect(canvas.getByRole('combobox', { name: 'Organization' })).toHaveValue('<i>Acme</i>');
    await expect(listOf(canvas)).toContain('<script>document.title=2</script>Read');
    await expect(canvasElement.querySelector('script, b, i')).toBeNull();
  },
};

/* Language */

export const Spanish = {
  args: { locale: 'es' },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'Claude quiere usar tu cuenta' })).toBeVisible();
    await expect(canvas.getByText('Al terminar vuelves a claude.ai.')).toBeVisible();
    await expect(canvas.getByRole('combobox', { name: 'Organización' })).toHaveValue(ACME.name);
    await expect(listOf(canvas, 'Lo que podrá hacer')[0]).toBe('Ver tu nombre y tu correo');
    await expect(
      canvas.getByText('Solo recibe permisos que tú tienes en esa organización. La desconectas cuando quieras desde Seguridad.'),
    ).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Cancelar' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Permitir' }));
    await expect(await canvas.findByRole('heading', { name: 'Volviendo a Claude' })).toBeVisible();
    await expect(
      canvas.getByText('Ya puede usar tu cuenta en Acme S.A.S. Puedes cerrar esta ventana si no vuelve sola.'),
    ).toBeVisible();
    await expect(args.onDecision).toHaveBeenCalledWith({ decision: 'allow', organizationId: ACME.id });
  },
};

export const SpanishNoPermissions = {
  args: { locale: 'es', consent: CONSENT_WITH_HELD, organizationId: ANDINA.id },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByRole('heading', { name: 'Claude no puede usar tu cuenta en Andina Logística' }),
    ).toBeVisible();
    await expect(canvas.getByText('Tu rol en esa organización no tiene ninguno de los permisos que pide.')).toBeVisible();
    await expect(canvas.getByText('Elige otra organización o pide el permiso a quien la administra.')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Permitir' })).toBeDisabled();
    await userEvent.click(canvas.getByRole('button', { name: 'Cancelar' }));
    await expect(await canvas.findByRole('heading', { name: 'No permitiste el acceso' })).toBeVisible();
    await expect(canvas.getByText('Claude no recibió nada de tu cuenta. Puedes cerrar esta ventana.')).toBeVisible();
  },
};

export const SpanishUnverified = {
  args: { locale: 'es', consent: { ...UNVERIFIED_CONSENT, application: 'Asistente de reportes', host: 'reportes.example.com' } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'Asistente de reportes quiere usar tu cuenta' })).toBeVisible();
    await expect(canvas.getByRole('alert')).toHaveTextContent(
      'Veripass no ha verificado quién publica esta aplicación. Permítela solo si confías en reportes.example.com.',
    );
  },
};

/* Sizes */

export const Phone375 = {
  args: { consent: CONSENT_WITH_HELD },
  parameters: { viewport: { viewports: VIEWPORTS, defaultViewport: 'consentPhone' } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'Claude wants to use your account' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Allow' })).toBeVisible();
    await expect(hasNoSidewaysScroll(canvasElement)).toBe(true);

    await chooseOrganization(canvasElement, ANDINA.name);
    await expect(
      await canvas.findByRole('heading', { name: 'Claude cannot use your account in Andina Logística' }),
    ).toBeVisible();
    await expect(hasNoSidewaysScroll(canvasElement)).toBe(true);
  },
};

export const Window1140 = {
  args: { consent: UNVERIFIED_CONSENT },
  parameters: { viewport: { viewports: VIEWPORTS, defaultViewport: 'consentWindow' } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'Reports assistant wants to use your account' })).toBeVisible();
    await expect(canvas.getByRole('alert')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Allow' })).toBeVisible();
    await expect(hasNoSidewaysScroll(canvasElement)).toBe(true);
  },
};

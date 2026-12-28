import React from 'react';
import { expect, fn, userEvent, waitFor, within } from '@storybook/test';
import { VeripassConsentRequest } from '@components/auth/consent/request/VeripassConsentRequest.component';

import { HERO } from '../access/access-story.helpers';
import { ACME, ANDINA, CONSENT, PERSONAL_CONSENT } from './consent.fixture';

const RETURN_TO = 'https://id.veripass.test/oauth/authorize/story-flow';

/** A stand-in of the service: what it answers, and what the page sent it. */
const serviceOf = ({
  described = { success: true, result: { consent: CONSENT, page: 'organization' } },
  decisions = [],
} = {}) => {
  const sent = [];
  const answers = [...decisions];

  return {
    sent,
    describe: fn(async () => described),
    decide: fn(async (decision) => {
      sent.push(decision);
      return answers.shift() || { success: true, result: { return_to: RETURN_TO } };
    }),
  };
};

const chooseOrganization = async (canvasElement, name) => {
  await userEvent.click(within(canvasElement).getByRole('combobox', { name: 'Organization' }));
  await userEvent.click(await within(document.body).findByRole('option', { name }));
};

/** The page of veripass.me or of the portal that the provider sends a consent to. No story leaves the page. */
export default {
  title: 'Authentication/consent/VeripassConsentRequest',
  component: VeripassConsentRequest,
  parameters: { layout: 'fullscreen' },
  args: { ticket: 'story-ticket', ui: { heroImage: HERO }, onReturn: fn() },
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

export const Reading = {
  args: { service: { describe: () => new Promise(() => {}), decide: fn() } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'One moment' })).toBeInTheDocument();
  },
};

export const AllowsAndGoesBackToTheProvider = {
  args: { service: serviceOf() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.click(await canvas.findByRole('button', { name: 'Allow' }));
    await waitFor(() => expect(args.onReturn).toHaveBeenCalledWith(RETURN_TO));
    await expect(args.service.sent[0]).toEqual({ ticket: 'story-ticket', decision: 'allow', organizationId: ACME.id });
  },
};

export const PersonalAllowsWithoutAnOrganization = {
  args: { service: serviceOf({ described: { success: true, result: { consent: PERSONAL_CONSENT, page: 'personal' } } }) },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.click(await canvas.findByRole('button', { name: 'Allow' }));
    await waitFor(() => expect(args.onReturn).toHaveBeenCalledWith(RETURN_TO));
    await expect(canvas.queryByRole('combobox', { name: 'Organization' })).toBeNull();
    await expect(args.service.sent[0]).toEqual({ ticket: 'story-ticket', decision: 'allow', organizationId: '' });
  },
};

export const RefusedInOneOrganizationThenAnother = {
  args: {
    service: serviceOf({ decisions: [{ success: true, result: { problem: 'nothing_to_give', ticket: 'story-ticket-2' } }] }),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.click(await canvas.findByRole('button', { name: 'Allow' }));
    await expect(
      await canvas.findByRole('heading', { name: `Claude cannot use your account in ${ACME.name}` }),
    ).toBeInTheDocument();
    await chooseOrganization(canvasElement, ANDINA.name);
    await userEvent.click(canvas.getByRole('button', { name: 'Allow' }));
    await waitFor(() => expect(args.onReturn).toHaveBeenCalledWith(RETURN_TO));
    await expect(args.service.sent[1]).toEqual({ ticket: 'story-ticket-2', decision: 'allow', organizationId: ANDINA.id });
  },
};

export const CancelsAndGoesBack = {
  args: { service: serviceOf() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.click(await canvas.findByRole('button', { name: 'Cancel' }));
    await expect(await canvas.findByRole('heading', { name: 'You did not allow the access' })).toBeInTheDocument();
    await waitFor(() => expect(args.onReturn).toHaveBeenCalledWith(RETURN_TO));
    await expect(args.service.sent[0].decision).toBe('deny');
  },
};

export const TicketSpentOrOfAnotherPage = {
  args: { service: serviceOf({ described: { success: false, message: 'expired' } }) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'This could not go on' })).toBeInTheDocument();
    await expect(
      canvas.getByText('This sign-in expired or was opened in another browser. Go back to the application and start again.'),
    ).toBeInTheDocument();
  },
};

export const WithoutTicket = {
  args: { ticket: '', service: serviceOf() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'This could not go on' })).toBeInTheDocument();
    await expect(args.service.describe).not.toHaveBeenCalled();
  },
};

export const InSpanish = {
  args: { locale: 'es', service: serviceOf() },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('button', { name: 'Permitir' })).toBeEnabled();
  },
};

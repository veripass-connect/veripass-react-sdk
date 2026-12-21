import React from 'react';
import { expect, fn, userEvent, waitFor, within } from '@storybook/test';
import { VeripassOauthSignIn } from '@components/auth/oauth-sign-in/VeripassOauthSignIn.component';

import { EMAIL, HERO, accessDecorator, typeInto } from '../access/access-story.helpers';

const RETURN_TO = 'https://id.veripass.test/oauth/interaction/story-flow/signed-in?token=story-return';

/** A stand-in of the service: what it answers, and what the page sent it. */
const serviceOf = ({
  described = { success: true, result: { application: 'Claude' } },
  completed = { success: true, result: { return_to: RETURN_TO } },
} = {}) => {
  const sent = [];

  return {
    sent,
    describe: fn(async () => described),
    complete: fn(async (request) => {
      sent.push(request);
      return completed;
    }),
  };
};

/** The access page the OAuth provider sends a sign-in to (KI-59). No story leaves the page. */
export default {
  title: 'Authentication/oauth/VeripassOauthSignIn',
  component: VeripassOauthSignIn,
  parameters: { layout: 'fullscreen' },
  args: { apiKey: 'story-publishable-key', ticket: 'story-ticket', ui: { heroImage: HERO }, onReturn: fn() },
  decorators: [accessDecorator],
};

export const AsksWhoSignsIn = {
  args: { service: serviceOf() },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'Sign in to continue to Claude' })).toBeVisible();
    await expect(canvas.queryByRole('link', { name: /create/i })).toBeNull();
  },
};

export const SignsInAndGoesBackToTheProvider = {
  args: { service: serviceOf() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.type(await canvas.findByLabelText('Email'), EMAIL);
    await userEvent.click(canvas.getByRole('button', { name: 'Continue' }));
    await canvas.findByText(EMAIL);
    await typeInto(canvas.getByLabelText('Password'), 'a long passphrase');
    await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(args.onReturn).toHaveBeenCalledWith(RETURN_TO));
    await expect(args.service.sent[0]).toEqual({ ticket: 'story-ticket', token: 'story-access-token' });
  },
};

export const Expired = {
  args: { service: serviceOf({ described: { success: false, status: 410, message: 'expired' } }) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText(/expired or was opened in another browser/)).toBeVisible();
  },
};

export const InSpanish = {
  args: { locale: 'es', service: serviceOf() },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'Inicia sesión para continuar en Claude' })).toBeVisible();
  },
};

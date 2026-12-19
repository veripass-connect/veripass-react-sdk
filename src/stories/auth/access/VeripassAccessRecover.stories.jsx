import React from 'react';
import { expect, fn, userEvent, waitFor, within } from '@storybook/test';
import { VeripassAccessNewPassword } from '@components/auth/access/new-password/VeripassAccessNewPassword.component';
import { VeripassAccessRecover } from '@components/auth/access/recover/VeripassAccessRecover.component';

import { ACCESS_ANSWERS } from './access-service.fixture';
import { EMAIL, HERO, accessDecorator, typeInto } from './access-story.helpers';

export default {
  title: 'Authentication/access/VeripassAccessRecover',
  component: VeripassAccessRecover,
  parameters: { layout: 'fullscreen' },
  args: { apiKey: 'story-publishable-key', ui: { heroImage: HERO }, onNavigate: fn(), onSent: fn(), onSaved: fn() },
  decorators: [accessDecorator],
};

const ask = async (canvasElement) => {
  const canvas = within(canvasElement);

  await typeInto(await canvas.findByLabelText('Email'), EMAIL);
  await userEvent.click(canvas.getByRole('button', { name: 'Send the link' }));

  return canvas;
};

const NewPassword = (args) => <VeripassAccessNewPassword {...args} />;

const typeBoth = async (canvasElement, { password = 'a long passphrase', repeat = password } = {}) => {
  const canvas = within(canvasElement);

  await typeInto(await canvas.findByLabelText('New password'), password);
  await typeInto(canvas.getByLabelText('Repeat the password'), repeat);
  await userEvent.click(canvas.getByRole('button', { name: 'Save password' }));

  return canvas;
};

export const AskForTheLink = {
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(within(canvasElement).getByLabelText('Email')).toHaveFocus());
  },
};

export const EmailMissing = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.click(await canvas.findByRole('button', { name: 'Send the link' }));
    await expect(await canvas.findByText('Type your email.')).toBeVisible();
    await expect(args.onSent).not.toHaveBeenCalled();
  },
};

export const LinkSent = {
  play: async ({ canvasElement, args }) => {
    const canvas = await ask(canvasElement);

    await expect(await canvas.findByText(/the link is on its way/)).toBeVisible();
    await expect(canvas.getByRole('button', { name: /Send again in/ })).toBeDisabled();
    await expect(args.onSent).toHaveBeenCalledWith(EMAIL);
  },
};

export const TooManyRequests = {
  parameters: { accessService: { reset: ACCESS_ANSWERS.tooManyAttempts } },
  play: async ({ canvasElement }) => {
    const canvas = await ask(canvasElement);

    await expect(await canvas.findByText(/Too many attempts/)).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Send the link' })).toBeDisabled();
  },
};

export const ServiceUnreachable = {
  parameters: { accessService: { reset: ACCESS_ANSWERS.unreachable } },
  play: async ({ canvasElement }) => {
    const canvas = await ask(canvasElement);

    await expect(await canvas.findByRole('alert')).toBeVisible();
    await expect(canvas.queryByText(/the link is on its way/)).toBeNull();
  },
};

export const NewPasswordForm = {
  render: NewPassword,
  args: { token: 'story-reset-token' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await waitFor(() => expect(canvas.getByLabelText('New password')).toHaveFocus());
    await expect(canvas.getByText('Both passwords match')).toBeVisible();
  },
};

export const NewPasswordMismatch = {
  render: NewPassword,
  args: { token: 'story-reset-token' },
  play: async ({ canvasElement, args }) => {
    const canvas = await typeBoth(canvasElement, { repeat: 'another passphrase' });

    await expect(await canvas.findByText('The two passwords are not the same.')).toBeVisible();
    await expect(args.onSaved).not.toHaveBeenCalled();
  },
};

export const NewPasswordSaved = {
  render: NewPassword,
  args: { token: 'story-reset-token', signInUrl: '/auth/login' },
  play: async ({ canvasElement, args }) => {
    const canvas = await typeBoth(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'Your password was changed' })).toBeVisible();
    await expect(args.onSaved).toHaveBeenCalledTimes(1);
    await userEvent.click(canvas.getByRole('link', { name: 'Sign in' }));
    await expect(args.onNavigate.mock.calls[0][0]).toBe('sign-in');
  },
};

export const NewPasswordRefused = {
  render: NewPassword,
  args: { token: 'story-reset-token' },
  parameters: { accessService: { newPassword: ACCESS_ANSWERS.refusedPassword } },
  play: async ({ canvasElement }) => {
    const canvas = await typeBoth(canvasElement);

    await expect(await canvas.findByText(/too easy to guess/)).toBeVisible();
    await expect(canvas.getByLabelText('New password')).toBeVisible();
  },
};

export const LinkNoLongerWorks = {
  render: NewPassword,
  args: { token: 'story-used-token' },
  parameters: { accessService: { newPassword: ACCESS_ANSWERS.invalidLink } },
  play: async ({ canvasElement, args }) => {
    const canvas = await typeBoth(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'This link no longer works' })).toBeVisible();
    await userEvent.click(canvas.getByRole('link', { name: 'Ask for a new link' }));
    await expect(args.onNavigate.mock.calls[0][0]).toBe('recover');
  },
};

export const LinkWithoutToken = {
  render: NewPassword,
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findByRole('heading', { name: 'This link no longer works' })).toBeVisible();
  },
};

export const SpanishNewPassword = {
  render: NewPassword,
  args: { token: 'story-reset-token', locale: 'es' },
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findByRole('heading', { name: 'Crea una contraseña nueva' })).toBeVisible();
  },
};

/* The link "it was not me" of a notice */

export const ItWasNotMe = {
  render: NewPassword,
  args: { protectToken: 'story-protect-token', signInUrl: '/auth/login' },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText(/We closed your sessions on every device/)).toBeVisible();
    await typeBoth(canvasElement);
    await expect(await canvas.findByRole('heading', { name: 'Your password was changed' })).toBeVisible();
    await expect(args.onSaved).toHaveBeenCalledTimes(1);
  },
};

export const ItWasNotMeLinkUsed = {
  render: NewPassword,
  args: { protectToken: 'story-used-protect-token' },
  parameters: { accessService: { protect: ACCESS_ANSWERS.invalidLink } },
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findByRole('heading', { name: 'This link no longer works' })).toBeVisible();
  },
};

export const ItWasNotMeServiceDown = {
  render: NewPassword,
  args: { protectToken: 'story-protect-token' },
  parameters: { accessService: { protect: ACCESS_ANSWERS.unreachable } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'We could not protect your account yet' })).toBeVisible();
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Try again' })).toHaveFocus());
  },
};

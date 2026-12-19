import React from 'react';
import { expect, fn, userEvent, waitFor, within } from '@storybook/test';
import { VeripassAccessFederatedReturn } from '@components/auth/access/federated-return/VeripassAccessFederatedReturn.component';
import { VeripassAccessSignedOut } from '@components/auth/access/signed-out/VeripassAccessSignedOut.component';
import { VeripassAccessUnlock } from '@components/auth/access/unlock/VeripassAccessUnlock.component';
import { markFederatedStart } from '@components/auth/access/shared/federated-start';

import { ACCESS_ANSWERS } from './access-service.fixture';
import { EMAIL, HERO, accessDecorator, typeInto } from './access-story.helpers';

const PERSON = { name: 'Laura Gómez', email: EMAIL };

export default {
  title: 'Authentication/access/VeripassAccessSession',
  component: VeripassAccessUnlock,
  parameters: { layout: 'fullscreen' },
  args: { apiKey: 'story-publishable-key', ui: { heroImage: HERO }, onNavigate: fn() },
  decorators: [accessDecorator],
};

/** Puts the browser where a provider would leave it, then draws the return screen. */
const returnWith = (search, { startedHere = true } = {}) =>
  function Return(args) {
    window.history.replaceState(null, '', `${window.location.pathname}${search}`);
    window.sessionStorage.removeItem('veripass::auth::federated-start');

    if (startedHere) {
      markFederatedStart();
    }

    return <VeripassAccessFederatedReturn {...args} />;
  };

export const Unlock = {
  args: { person: PERSON, onUnlocked: fn(), onUseAnotherAccount: fn() },
  parameters: { accessService: { options: ACCESS_ANSWERS.options.open } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'Session locked' })).toBeVisible();
    await expect(await canvas.findByText('Laura Gómez')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Unlock with a passkey' })).toBeVisible();
    await expect(canvas.queryByText('Forgot your password?')).toBeNull();
    await typeInto(canvas.getByLabelText('Password'), 'a long passphrase');
    await userEvent.click(canvas.getByRole('button', { name: 'Unlock' }));
    await waitFor(() => expect(args.onUnlocked).toHaveBeenCalledTimes(1));
  },
};

export const UnlockWrongPassword = {
  args: { person: PERSON, onUnlocked: fn() },
  parameters: { accessService: { options: ACCESS_ANSWERS.options.open, password: ACCESS_ANSWERS.wrongPassword } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await typeInto(await canvas.findByLabelText('Password'), 'not the passphrase');
    await userEvent.click(canvas.getByRole('button', { name: 'Unlock' }));
    await expect(await canvas.findByText(/do not match/)).toBeVisible();
    await expect(args.onUnlocked).not.toHaveBeenCalled();
  },
};

export const UnlockWithAnotherAccount = {
  args: { person: PERSON, onUnlocked: fn(), onUseAnotherAccount: fn() },
  parameters: { accessService: { options: ACCESS_ANSWERS.options.open } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.click(await canvas.findByRole('button', { name: 'Sign in with another account' }));
    await expect(args.onUseAnotherAccount).toHaveBeenCalledTimes(1);
  },
};

export const UnlockSpanish = {
  args: { person: PERSON, locale: 'es' },
  parameters: { accessService: { options: ACCESS_ANSWERS.options.open } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('button', { name: 'Desbloquear con passkey' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Desbloquear' })).toBeVisible();
  },
};

export const ReturnWorking = {
  render: returnWith('?decision=allow&code=story-code'),
  args: { onDecision: fn() },
  parameters: { accessService: { delay: 60000 } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'Finishing your sign-in' })).toBeVisible();
    await expect(canvas.getByRole('status')).toBeVisible();
  },
};

export const ReturnSignedIn = {
  render: returnWith('?decision=allow&code=story-code'),
  args: { onDecision: fn(), onSuccess: fn() },
  play: async ({ args }) => {
    await waitFor(() => expect(args.onDecision).toHaveBeenCalledTimes(1));
    await expect(args.onDecision.mock.calls[0][0]).toBe('allow');
    await expect(args.onSuccess.mock.calls[0][0].identity).toBe('usr-story');
  },
};

export const ReturnDenied = {
  render: returnWith('?decision=deny&reason=policy&error=Your%20account%20was%20locked%2C%20call%20555-0100'),
  args: { onDecision: fn(), onError: fn(), signInUrl: '/auth/login' },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'We could not complete the sign-in' })).toBeVisible();
    await expect(canvas.queryByText(/555-0100/)).toBeNull();
    await expect(args.onDecision).not.toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('link', { name: 'Try again' }));
    await expect(args.onNavigate.mock.calls[0][0]).toBe('sign-in');
  },
};

export const ReturnCodeAlreadyUsed = {
  render: returnWith('?decision=allow&code=story-spent-code'),
  args: { onDecision: fn(), onError: fn() },
  parameters: { accessService: { exchange: ACCESS_ANSWERS.invalidLink } },
  play: async ({ canvasElement, args }) => {
    await expect(await within(canvasElement).findByRole('heading', { name: 'We could not complete the sign-in' })).toBeVisible();
    await expect(args.onDecision).not.toHaveBeenCalled();
  },
};

export const ReturnNotStartedHere = {
  render: returnWith('?decision=allow&code=story-code', { startedHere: false }),
  args: { strict: true, onDecision: fn(), onError: fn() },
  play: async ({ canvasElement, args }) => {
    await expect(await within(canvasElement).findByRole('heading', { name: 'We could not complete the sign-in' })).toBeVisible();
    await expect(args.onDecision).not.toHaveBeenCalled();
    await expect(args.onError.mock.calls[0][0].message).toBe('not-started-here');
  },
};

export const SignedOut = {
  render: (args) => <VeripassAccessSignedOut {...args} />,
  args: { signInUrl: '/auth/login' },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'You signed out' })).toBeVisible();
    await userEvent.click(canvas.getByRole('link', { name: 'Sign in again' }));
    await expect(args.onNavigate.mock.calls[0][0]).toBe('sign-in');
  },
};

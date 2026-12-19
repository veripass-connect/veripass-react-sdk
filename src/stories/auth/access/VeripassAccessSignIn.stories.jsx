import React from 'react';
import { expect, fn, userEvent, waitFor, within } from '@storybook/test';
import { VeripassAccessSignIn } from '@components/auth/access/sign-in/VeripassAccessSignIn.component';

import { ACCESS_ANSWERS, ACCESS_REQUESTS } from './access-service.fixture';
import { EMAIL, HERO, accessDecorator, pasteCode, typeInto } from './access-story.helpers';

export default {
  title: 'Authentication/access/VeripassAccessSignIn',
  component: VeripassAccessSignIn,
  parameters: { layout: 'fullscreen' },
  args: {
    apiKey: 'story-publishable-key',
    ui: { heroImage: HERO },
    onSignedIn: fn(),
  },
  decorators: [accessDecorator],
};

const toMethods = async (canvasElement, labels = { email: 'Email', next: 'Continue' }) => {
  const canvas = within(canvasElement);

  await userEvent.type(await canvas.findByLabelText(labels.email), EMAIL);
  await userEvent.click(canvas.getByRole('button', { name: labels.next }));
  await canvas.findByText(EMAIL);

  return canvas;
};

const withPassword = async (canvasElement) => {
  const canvas = await toMethods(canvasElement);

  await typeInto(canvas.getByLabelText('Password'), 'a long passphrase');
  await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));

  return canvas;
};

export const Identify = {};

export const EmailMissing = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(await canvas.findByRole('button', { name: 'Continue' }));
    await expect(await canvas.findByText('Type your email.')).toBeVisible();
  },
};

export const Methods = {
  play: async ({ canvasElement }) => {
    const canvas = await toMethods(canvasElement);

    await expect(canvas.getByRole('button', { name: 'Sign in with a passkey' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Microsoft' })).toBeVisible();
    await waitFor(() => expect(canvas.getByLabelText('Password')).toHaveFocus());
  },
};

export const PasswordOnly = {
  parameters: { accessService: { options: ACCESS_ANSWERS.options.passwordOnly } },
  play: async ({ canvasElement }) => {
    const canvas = await toMethods(canvasElement);

    await expect(canvas.queryByRole('button', { name: 'Sign in with a passkey' })).toBeNull();
  },
};

export const SignedIn = {
  play: async ({ canvasElement, args }) => {
    await withPassword(canvasElement);
    await waitFor(() => expect(args.onSignedIn).toHaveBeenCalledTimes(1));
  },
};

export const WrongPassword = {
  parameters: { accessService: { password: ACCESS_ANSWERS.wrongPassword } },
  play: async ({ canvasElement, args }) => {
    const canvas = await withPassword(canvasElement);

    await expect(await canvas.findByText('The email or the password do not match.')).toBeVisible();
    await expect(args.onSignedIn).not.toHaveBeenCalled();
  },
};

export const TooManyAttempts = {
  parameters: { accessService: { password: ACCESS_ANSWERS.tooManyAttempts } },
  play: async ({ canvasElement }) => {
    const canvas = await withPassword(canvasElement);

    await expect(await canvas.findByText(/Too many attempts/)).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Sign in' })).toBeDisabled();
  },
};

export const CodeByEmail = {
  play: async ({ canvasElement, args }) => {
    const canvas = await toMethods(canvasElement);

    await userEvent.click(canvas.getByRole('button', { name: 'Send me a code by email' }));
    await canvas.findByText('Check your email');
    await pasteCode(canvas, '482913');
    await waitFor(() => expect(args.onSignedIn).toHaveBeenCalledTimes(1));
  },
};

/* A product of quick accounts: the code goes out as soon as the address is typed. */

export const OpensWithTheCode = {
  args: { opensWithCode: true },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await typeInto(await canvas.findByLabelText('Email'), EMAIL);
    await userEvent.click(canvas.getByRole('button', { name: 'Continue' }));
    await canvas.findByText('Check your email');
    await expect(ACCESS_REQUESTS.filter((request) => request.route === 'code').pop()?.body).toEqual({ email: EMAIL });
    await pasteCode(canvas, '482913');
    await waitFor(() => expect(args.onSignedIn).toHaveBeenCalledTimes(1));
  },
};

export const OpensWithTheCodeAndKeepsTheOtherWays = {
  args: { opensWithCode: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await typeInto(await canvas.findByLabelText('Email'), EMAIL);
    await userEvent.click(canvas.getByRole('button', { name: 'Continue' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Use another method' }));
    await expect(await canvas.findByLabelText('Password')).toBeVisible();
  },
};

export const OpensWithThePasswordWhereTheCodeIsNotTaken = {
  args: { opensWithCode: true },
  parameters: { accessService: { options: ACCESS_ANSWERS.options.directoryOnly } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await typeInto(await canvas.findByLabelText('Email'), EMAIL);
    await userEvent.click(canvas.getByRole('button', { name: 'Continue' }));
    await expect(await canvas.findByLabelText('Password of the directory')).toBeVisible();
    await expect(ACCESS_REQUESTS.some((request) => request.route === 'code')).toBe(false);
  },
};

export const WrongCode = {
  parameters: { accessService: { codeVerify: ACCESS_ANSWERS.wrongPassword } },
  play: async ({ canvasElement }) => {
    const canvas = await toMethods(canvasElement);

    await userEvent.click(canvas.getByRole('button', { name: 'Send me a code by email' }));
    await canvas.findByText('Check your email');
    await pasteCode(canvas, '000000');
    await expect(await canvas.findByText('That code is not right or it expired.')).toBeVisible();
  },
};

export const SecondStep = {
  parameters: { accessService: { password: ACCESS_ANSWERS.secondStep } },
  play: async ({ canvasElement }) => {
    const canvas = await withPassword(canvasElement);

    await expect(await canvas.findByText('Two-step verification')).toBeVisible();
    await expect(canvas.getByRole('button', { name: /Recovery code/ })).toBeVisible();
  },
};

export const SecondStepByEmail = {
  parameters: { accessService: { password: ACCESS_ANSWERS.secondStep } },
  play: async ({ canvasElement, args }) => {
    const canvas = await withPassword(canvasElement);

    await userEvent.click(await canvas.findByRole('button', { name: /Code by email/ }));
    await canvas.findByText(/we sent to l\*\*\*@acme\.co/);
    await pasteCode(canvas, '551204');
    await waitFor(() => expect(args.onSignedIn).toHaveBeenCalledTimes(1));
  },
};

export const RecoveryCode = {
  parameters: { accessService: { password: ACCESS_ANSWERS.secondStep } },
  play: async ({ canvasElement }) => {
    const canvas = await withPassword(canvasElement);

    await userEvent.click(await canvas.findByRole('button', { name: /Recovery code/ }));
    await waitFor(() => expect(canvas.getByLabelText('Recovery code')).toHaveFocus());
  },
};

export const ProveEmail = {
  parameters: { accessService: { password: ACCESS_ANSWERS.emailProof } },
  play: async ({ canvasElement }) => {
    const canvas = await withPassword(canvasElement);

    await expect(await canvas.findByText('Confirm this email is yours')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Confirm and sign in' })).toBeVisible();
  },
};

export const ProviderOnly = {
  parameters: { accessService: { options: ACCESS_ANSWERS.options.providerOnly } },
  play: async ({ canvasElement }) => {
    const canvas = await toMethods(canvasElement);

    await expect(canvas.getByRole('button', { name: 'Continue with Microsoft' })).toBeVisible();
    await expect(canvas.queryByLabelText('Password')).toBeNull();
  },
};

export const Denied = {
  parameters: { accessService: { password: ACCESS_ANSWERS.denied } },
  play: async ({ canvasElement }) => {
    const canvas = await withPassword(canvasElement);

    await expect(await canvas.findByText('You cannot sign in from here')).toBeVisible();
  },
};

/* The password of a directory of the organization (LDAP). */

const DIRECTORY_HELP = 'La misma con la que entras a tu equipo de trabajo. Veripass no la guarda.';
const DIRECTORY_FORGOT = 'Si la olvidaste, la cambia quien administra el directorio de Acme S.A.S.';
const toSpanishMethods = (canvasElement) => toMethods(canvasElement, { email: 'Correo', next: 'Continuar' });
const lastSignIn = () => ACCESS_REQUESTS.filter((request) => request.route === 'password').pop()?.body;

const withDirectoryPassword = async (canvasElement, { user = '' } = {}) => {
  const canvas = await toSpanishMethods(canvasElement);

  await userEvent.click(canvas.getByRole('radio', { name: 'Directorio de la oficina' }));

  if (user) {
    await typeInto(canvas.getByLabelText('Usuario del directorio'), user);
  }

  await typeInto(canvas.getByLabelText('Contraseña del directorio'), 'the passphrase of the office');
  await userEvent.click(canvas.getByRole('button', { name: 'Entrar' }));

  return canvas;
};

export const TwoPasswords = {
  args: { locale: 'es' },
  parameters: { accessService: { options: ACCESS_ANSWERS.options.withDirectory } },
  play: async ({ canvasElement, args }) => {
    const canvas = await toSpanishMethods(canvasElement);

    await expect(canvas.getByRole('radiogroup', { name: 'Entrar con la contraseña de' })).toBeVisible();
    await expect(canvas.getByRole('radio', { name: 'Veripass' })).toBeChecked();
    await expect(canvas.getByLabelText('Contraseña de Veripass')).toBeVisible();
    await expect(canvas.getByRole('link', { name: '¿Olvidaste tu contraseña?' })).toBeVisible();
    await typeInto(canvas.getByLabelText('Contraseña de Veripass'), 'a long passphrase');
    await userEvent.click(canvas.getByRole('button', { name: 'Entrar' }));
    await waitFor(() => expect(args.onSignedIn).toHaveBeenCalledTimes(1));
    await expect(lastSignIn()).toEqual({ email: EMAIL, password: 'a long passphrase' });
  },
};

export const DirectoryPassword = {
  args: { locale: 'es' },
  parameters: { accessService: { options: ACCESS_ANSWERS.options.withDirectory } },
  play: async ({ canvasElement, args }) => {
    const canvas = await toSpanishMethods(canvasElement);

    await typeInto(canvas.getByLabelText('Contraseña de Veripass'), 'typed for veripass');
    await userEvent.click(canvas.getByRole('radio', { name: 'Directorio de la oficina' }));
    await expect(canvas.getByRole('radio', { name: 'Directorio de la oficina' })).toBeChecked();
    // What was typed for one password never reaches the other.
    await expect(canvas.getByLabelText('Contraseña del directorio')).toHaveValue('');
    await expect(canvas.getByText(DIRECTORY_HELP)).toBeVisible();
    await expect(canvas.queryByRole('link', { name: '¿Olvidaste tu contraseña?' })).toBeNull();
    await typeInto(canvas.getByLabelText('Contraseña del directorio'), 'the passphrase of the office');
    await userEvent.click(canvas.getByRole('button', { name: 'Entrar' }));
    await waitFor(() => expect(args.onSignedIn).toHaveBeenCalledTimes(1));
    await expect(lastSignIn()).toEqual({ email: EMAIL, password: 'the passphrase of the office', provider_id: 'idp-ldap' });
  },
};

export const DirectoryPasswordByKeyboard = {
  args: { locale: 'es' },
  parameters: { accessService: { options: ACCESS_ANSWERS.options.withDirectory } },
  play: async ({ canvasElement }) => {
    const canvas = await toSpanishMethods(canvasElement);
    const veripass = canvas.getByRole('radio', { name: 'Veripass' });

    // The step takes the focus to its first field once it is drawn: the choice is reached after that.
    await waitFor(() => expect(canvas.getByLabelText('Contraseña de Veripass')).toHaveFocus());
    veripass.focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('radio', { name: 'Directorio de la oficina' })).toBeChecked();
    await expect(canvas.getByRole('radio', { name: 'Directorio de la oficina' })).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect(veripass).toBeChecked();
  },
};

export const DirectoryUser = {
  args: { locale: 'es' },
  parameters: { accessService: { options: ACCESS_ANSWERS.options.withDirectoryUser } },
  play: async ({ canvasElement, args }) => {
    const canvas = await toSpanishMethods(canvasElement);

    await userEvent.click(canvas.getByRole('radio', { name: 'Directorio de la oficina' }));
    await typeInto(canvas.getByLabelText('Contraseña del directorio'), 'the passphrase of the office');
    await userEvent.click(canvas.getByRole('button', { name: 'Entrar' }));
    await expect(await canvas.findByText('Escribe tu usuario del directorio.')).toBeVisible();
    await expect(lastSignIn()).toBeUndefined();
    await typeInto(canvas.getByLabelText('Usuario del directorio'), ' lgomez ');
    await userEvent.click(canvas.getByRole('button', { name: 'Entrar' }));
    await waitFor(() => expect(args.onSignedIn).toHaveBeenCalledTimes(1));
    await expect(lastSignIn()).toEqual({
      email: EMAIL,
      password: 'the passphrase of the office',
      provider_id: 'idp-ldap',
      username: 'lgomez',
    });
  },
};

export const DirectoryOnly = {
  args: { locale: 'es' },
  parameters: { accessService: { options: ACCESS_ANSWERS.options.directoryOnly } },
  play: async ({ canvasElement, args }) => {
    const canvas = await toSpanishMethods(canvasElement);

    await expect(canvas.getByText('Acme S.A.S. inicia sesión con la contraseña de su directorio.')).toBeVisible();
    await expect(canvas.queryByRole('radiogroup')).toBeNull();
    await expect(canvas.queryByRole('button', { name: 'Entrar con passkey' })).toBeNull();
    await expect(canvas.queryByRole('button', { name: 'Enviarme un código al correo' })).toBeNull();
    await expect(canvas.getByText(DIRECTORY_HELP)).toBeVisible();
    await expect(canvas.getByText(DIRECTORY_FORGOT)).toBeVisible();
    await typeInto(canvas.getByLabelText('Contraseña del directorio'), 'the passphrase of the office');
    await userEvent.click(canvas.getByRole('button', { name: 'Entrar' }));
    await waitFor(() => expect(args.onSignedIn).toHaveBeenCalledTimes(1));
    await expect(lastSignIn().provider_id).toBe('idp-ldap');
  },
};

export const DirectoryPasswordIsWrong = {
  args: { locale: 'es' },
  parameters: { accessService: { options: ACCESS_ANSWERS.options.withDirectory, password: ACCESS_ANSWERS.wrongPassword } },
  play: async ({ canvasElement, args }) => {
    const canvas = await withDirectoryPassword(canvasElement);

    await expect(await canvas.findByText('El usuario o la contraseña no coinciden con el directorio.')).toBeVisible();
    await expect(canvas.getByText(DIRECTORY_FORGOT)).toBeVisible();
    await expect(canvas.queryByText(DIRECTORY_HELP)).toBeNull();
    await waitFor(() => expect(canvas.getByLabelText('Contraseña del directorio')).toHaveFocus());
    await expect(args.onSignedIn).not.toHaveBeenCalled();
  },
};

export const DirectoryDoesNotAnswer = {
  args: { locale: 'es' },
  parameters: {
    accessService: { options: ACCESS_ANSWERS.options.withDirectory, password: ACCESS_ANSWERS.directoryUnavailable },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = await withDirectoryPassword(canvasElement);

    await expect(
      await canvas.findByText(
        'No pudimos consultar el directorio de Acme S.A.S. Tu contraseña no se comprobó. Intenta de nuevo en un momento o entra con otro método.',
      ),
    ).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Intentar de nuevo' })).toBeVisible();
    await expect(canvas.queryByRole('button', { name: 'Entrar con passkey' })).toBeNull();
    await expect(canvas.getByRole('button', { name: 'Enviarme un código al correo' })).toBeVisible();
    await expect(canvas.queryByText('El usuario o la contraseña no coinciden con el directorio.')).toBeNull();
    await expect(args.onSignedIn).not.toHaveBeenCalled();
  },
};

export const DirectoryPasswordOnPhone = {
  args: { locale: 'es' },
  parameters: {
    viewport: { defaultViewport: 'mobile1' },
    accessService: { options: ACCESS_ANSWERS.options.withDirectory },
  },
  play: async ({ canvasElement }) => {
    const canvas = await toSpanishMethods(canvasElement);

    await userEvent.click(canvas.getByRole('radio', { name: 'Directorio de la oficina' }));
    await expect(canvas.getByLabelText('Contraseña del directorio')).toBeVisible();
  },
};

export const Spanish = {
  args: {
    locale: 'es',
    ui: {
      heroImage: {
        ...HERO,
        subtitle: 'Accede a la capa de identidad de tu organización',
        title: 'Identidad y confianza, unificadas.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = await toMethods(canvasElement, { email: 'Correo', next: 'Continuar' });

    await expect(canvas.getByRole('button', { name: 'Entrar con passkey' })).toBeVisible();
  },
};

export const HostBrandWithoutCover = {
  args: {
    ui: { theme: { brandPrimary: '#0f766e', linkColor: '#0f766e' }, copy: { signIn: { title: 'Sign in to Nova' } } },
    organization: { name: 'Nova', slogan: 'Type your work email to continue.' },
  },
  play: async ({ canvasElement }) => {
    await toMethods(canvasElement);
  },
};

export const Phone = {
  parameters: { viewport: { defaultViewport: 'mobile1' } },
  play: async ({ canvasElement }) => {
    await toMethods(canvasElement);
  },
};

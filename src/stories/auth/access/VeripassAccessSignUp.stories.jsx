import { expect, fn, userEvent, waitFor, within } from '@storybook/test';
import { VeripassAccessSignUp } from '@components/auth/access/sign-up/VeripassAccessSignUp.component';

import { startServices } from '../../organization/start/organization-start.fixture';

import { ACCESS_ANSWERS, ACCESS_REQUESTS } from './access-service.fixture';
import { EMAIL, HERO, accessDecorator, pasteCode, typeInto } from './access-story.helpers';

export default {
  title: 'Authentication/access/VeripassAccessSignUp',
  component: VeripassAccessSignUp,
  parameters: { layout: 'fullscreen' },
  args: {
    apiKey: 'story-publishable-key',
    ui: { heroImage: HERO },
    termsUrl: '/legal/terms',
    privacyUrl: '/legal/privacy',
    mode: 'password',
    onSignedUp: fn(),
    onNavigate: fn(),
    onDone: fn(),
  },
  decorators: [accessDecorator],
};

const fillForm = async (canvasElement, { password = 'a long passphrase', accepts = true } = {}) => {
  const canvas = within(canvasElement);

  await typeInto(await canvas.findByLabelText('First name'), 'Laura');
  await typeInto(canvas.getByLabelText('Last name'), 'Gómez');
  await typeInto(canvas.getByLabelText('Email'), EMAIL);
  await typeInto(canvas.getByLabelText('Password'), password);

  if (accepts) {
    await userEvent.click(canvas.getByRole('checkbox'));
  }

  await userEvent.click(canvas.getByRole('button', { name: 'Create account' }));

  return canvas;
};

export const Form = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await waitFor(() => expect(canvas.getByLabelText('First name')).toHaveFocus());
    await expect(canvas.getByText('8 characters or more')).toBeVisible();
    await expect(canvas.getByRole('link', { name: 'Terms of service' })).toHaveAttribute('href', '/legal/terms');
  },
};

export const WithoutTerms = {
  args: { termsUrl: '', privacyUrl: '' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole('checkbox')).toBeNull();
  },
};

export const PasswordTooShort = {
  play: async ({ canvasElement, args }) => {
    const canvas = await fillForm(canvasElement, { password: 'short' });

    await expect(await canvas.findByText('Use 8 characters or more.')).toBeVisible();
    await expect(args.onSignedUp).not.toHaveBeenCalled();
  },
};

export const TermsNotAccepted = {
  play: async ({ canvasElement }) => {
    const canvas = await fillForm(canvasElement, { accepts: false });

    await expect(await canvas.findByText('Accept the terms to create your account.')).toBeVisible();
  },
};

export const PasswordRefused = {
  parameters: { accessService: { signUp: ACCESS_ANSWERS.refusedPassword } },
  play: async ({ canvasElement }) => {
    const canvas = await fillForm(canvasElement);

    await expect(await canvas.findByText(/too easy to guess/)).toBeVisible();
  },
};

export const ConfirmEmail = {
  play: async ({ canvasElement }) => {
    const canvas = await fillForm(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'Confirm your email' })).toBeVisible();
    await expect(canvas.getByText(new RegExp(EMAIL))).toBeVisible();
    await waitFor(() => expect(canvas.getByLabelText('Digit 1')).toHaveFocus());
  },
};

export const AccountOpened = {
  play: async ({ canvasElement, args }) => {
    const canvas = await fillForm(canvasElement);

    await canvas.findByRole('heading', { name: 'Confirm your email' });
    await pasteCode(canvas, '730512');
    await waitFor(() => expect(args.onSignedUp).toHaveBeenCalledTimes(1));
    await expect(args.onSignedUp.mock.calls[0][0].id).toBe('usr-story');
  },
};

export const WrongCode = {
  parameters: { accessService: { signUpVerify: ACCESS_ANSWERS.refusedPassword } },
  play: async ({ canvasElement, args }) => {
    const canvas = await fillForm(canvasElement);

    await canvas.findByRole('heading', { name: 'Confirm your email' });
    await pasteCode(canvas, '000000');
    await expect(await canvas.findByText(/code is not right/i)).toBeVisible();
    await expect(args.onSignedUp).not.toHaveBeenCalled();
  },
};

export const BackToTheForm = {
  play: async ({ canvasElement }) => {
    const canvas = await fillForm(canvasElement);

    await userEvent.click(await canvas.findByRole('button', { name: 'Use another email' }));
    await expect(await canvas.findByLabelText('Email')).toHaveValue(EMAIL);
  },
};

export const Spanish = {
  args: { locale: 'es' },
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findByRole('heading', { name: 'Crea tu cuenta' })).toBeVisible();
  },
};

export const Phone = {
  parameters: { viewport: { defaultViewport: 'mobile1' } },
};

/* The quick sign-up: the email and the code sent to it, no password. It is what the screen draws when no mode is given. */

const QUICK = { mode: undefined, termsUrl: '', privacyUrl: '' };
const sentTo = (route) => ACCESS_REQUESTS.filter((request) => request.route === route).pop()?.body;

const askQuickCode = async (canvasElement, email = EMAIL) => {
  const canvas = within(canvasElement);

  await typeInto(await canvas.findByLabelText('Email'), email);
  await userEvent.click(canvas.getByRole('button', { name: 'Continue' }));

  return canvas;
};

export const Quick = {
  args: QUICK,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await waitFor(() => expect(canvas.getByLabelText('Email')).toHaveFocus());
    await expect(canvas.getByText('Type your email and we will send you a code. You do not need a password.')).toBeVisible();
    await expect(canvas.queryByLabelText('First name')).toBeNull();
    await expect(canvas.queryByLabelText('Password')).toBeNull();
    await expect(canvas.queryByRole('checkbox')).toBeNull();
  },
};

export const QuickWithTerms = {
  args: { mode: undefined },
  play: async ({ canvasElement }) => {
    const canvas = await askQuickCode(canvasElement);

    await expect(await canvas.findByText(/accept the terms/i)).toBeVisible();
    await expect(sentTo('signUpCode')).toBeUndefined();
    await userEvent.click(canvas.getByRole('checkbox'));
    await userEvent.click(canvas.getByRole('button', { name: 'Continue' }));
    await expect(await canvas.findByRole('heading', { name: 'Check your email' })).toBeVisible();
  },
};

export const QuickEmailNotComplete = {
  args: QUICK,
  play: async ({ canvasElement }) => {
    const canvas = await askQuickCode(canvasElement, 'laura.gomez');

    await expect(await canvas.findByText('That does not look like an email.')).toBeVisible();
    await expect(sentTo('signUpCode')).toBeUndefined();
  },
};

export const QuickCode = {
  args: QUICK,
  play: async ({ canvasElement }) => {
    const canvas = await askQuickCode(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'Check your email' })).toBeVisible();
    await expect(canvas.getByText(new RegExp(EMAIL))).toBeVisible();
    await waitFor(() => expect(canvas.getByLabelText('Digit 1')).toHaveFocus());
    await expect(sentTo('signUpCode')).toEqual({ email: EMAIL });
  },
};

export const QuickAccountOpened = {
  args: QUICK,
  play: async ({ canvasElement, args }) => {
    const canvas = await askQuickCode(canvasElement);

    await canvas.findByRole('heading', { name: 'Check your email' });
    await pasteCode(canvas, '730512');
    await waitFor(() => expect(args.onSignedUp).toHaveBeenCalledTimes(1));
    await expect(args.onSignedUp.mock.calls[0][0].id).toBe('usr-story');
    await expect(sentTo('signUpCodeVerify')).toEqual({ email: EMAIL, challenge_id: 'challenge-sign-up', code: '730512' });
    await expect(sentTo('registerApp')).toBeUndefined();
  },
};

export const QuickWrongCode = {
  args: QUICK,
  parameters: { accessService: { signUpCodeVerify: ACCESS_ANSWERS.refusedPassword } },
  play: async ({ canvasElement, args }) => {
    const canvas = await askQuickCode(canvasElement);

    await canvas.findByRole('heading', { name: 'Check your email' });
    await pasteCode(canvas, '000000');
    await expect(await canvas.findByText(/code is not right/i)).toBeVisible();
    await expect(args.onSignedUp).not.toHaveBeenCalled();
  },
};

export const QuickTooManyCodes = {
  args: QUICK,
  parameters: { accessService: { signUpCode: ACCESS_ANSWERS.tooManyAttempts } },
  play: async ({ canvasElement }) => {
    const canvas = await askQuickCode(canvasElement);

    await expect(await canvas.findByText(/Too many attempts/)).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Continue' })).toBeDisabled();
  },
};

export const QuickUseAnotherEmail = {
  args: QUICK,
  play: async ({ canvasElement }) => {
    const canvas = await askQuickCode(canvasElement);

    await userEvent.click(await canvas.findByRole('button', { name: 'Use another email' }));
    await expect(await canvas.findByLabelText('Email')).toHaveValue(EMAIL);
  },
};

/* What follows the account, by props. */

const START = startServices();

export const QuickThenOrganization = {
  // The logo comes the way older hosts send it, an object with `src`: both views must take it.
  args: {
    ...QUICK,
    afterSignUp: 'organization',
    organization: { name: 'Nova' },
    organizationProps: { services: START },
    ui: { logo: { src: HERO.src, height: 32 } },
  },
  play: async ({ canvasElement, args }) => {
    START.reset();

    const canvas = await askQuickCode(canvasElement);

    await canvas.findByRole('heading', { name: 'Check your email' });
    await pasteCode(canvas, '730512');
    await expect(await canvas.findByRole('heading', { name: 'How do you want to start?' })).toBeVisible();
    await expect(canvas.getByRole('radio', { name: /Join my organization/ })).toBeVisible();
    await expect(canvas.getByRole('radio', { name: /Create an organization/ })).toBeVisible();
    await expect(canvas.getByRole('radio', { name: /Continue without an organization/ })).toBeVisible();
    await expect(args.onSignedUp).not.toHaveBeenCalled();
  },
};

export const QuickThenEnter = {
  args: { ...QUICK, afterSignUp: 'enter' },
  play: async ({ canvasElement, args }) => {
    const canvas = await askQuickCode(canvasElement);

    await canvas.findByRole('heading', { name: 'Check your email' });
    await pasteCode(canvas, '730512');
    await waitFor(() => expect(args.onDone).toHaveBeenCalledTimes(1));
    await expect(args.onDone.mock.calls[0][0]).toMatchObject({ kind: 'solo', session: { token: 'story-access-token' } });
    await expect(sentTo('registerApp')).toEqual({ identity: 'usr-story' });
    await expect(args.onSignedUp).not.toHaveBeenCalled();
  },
};

export const QuickEnterHandsTheAccountToTheHost = {
  args: { ...QUICK, afterSignUp: 'enter' },
  parameters: { accessService: { registerApp: ACCESS_ANSWERS.denied } },
  play: async ({ canvasElement, args }) => {
    const canvas = await askQuickCode(canvasElement);

    await canvas.findByRole('heading', { name: 'Check your email' });
    await pasteCode(canvas, '730512');
    await waitFor(() => expect(args.onSignedUp).toHaveBeenCalledTimes(1));
    await expect(args.onDone).not.toHaveBeenCalled();
  },
};

export const QuickSpanish = {
  args: { ...QUICK, locale: 'es' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText('Escribe tu correo y te enviamos un código. No necesitas contraseña.')).toBeVisible();
    await typeInto(canvas.getByLabelText('Correo'), EMAIL);
    await userEvent.click(canvas.getByRole('button', { name: 'Continuar' }));
    await expect(await canvas.findByRole('heading', { name: 'Revisa tu correo' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Crear mi cuenta' })).toBeVisible();
  },
};

export const QuickPhone = {
  args: QUICK,
  parameters: { viewport: { defaultViewport: 'mobile1' } },
};

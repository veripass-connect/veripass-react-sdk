import React, { useMemo } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { expect, userEvent, waitFor } from '@storybook/test';
import { AuthProvider } from '@hooks/useAuth.hook';

import { storyMediaOf, verificationServicesOf } from './person-verification-service.fixture';

export { click, dialogOf, pageOf, pasteCode, typeInto } from '../../security/account/security-story.helpers';

/** How long a screen may take to load or a capture to finish, also in a tab that runs in the background. */
export const SETTLE = 8000;

export const WIDE = 1140;
export const NARROW = 375;

/** The size of a phone, for the pieces drawn outside the canvas: a dialog fills the window, not its story. */
export const PHONE_VIEWPORT = {
  viewports: { phone: { name: 'Phone 375', styles: { width: `${NARROW}px`, height: '812px' }, type: 'mobile' } },
  defaultViewport: 'phone',
};

/** The parameters of a story checked at the width of a phone. */
export const narrow = (parameters = {}) => ({ ...parameters, width: NARROW, viewport: PHONE_VIEWPORT });

/** Every story of the family: a router, the session provider and the page behind, at the width of the story. */
export const verificationDecorator = (Story, context) => (
  <MemoryRouter>
    <AuthProvider debug>
      <div style={{ minHeight: '100vh', background: 'var(--veripass-ui-bg-page, #f1f4f8)' }}>
        <div style={{ width: context.parameters.width || WIDE, maxWidth: '100%', padding: context.parameters.padding ?? 24 }}>
          <Story />
        </div>
      </div>
    </AuthProvider>
  </MemoryRouter>
);

/**
 * Mounts a piece of the family over the verification of the story (`parameters.verification`) with
 * a camera and a microphone that need no hardware (`parameters.devices`).
 */
export const withVerification = (Component) => {
  const Mounted = (args, { parameters }) => {
    const services = useMemo(() => verificationServicesOf(parameters.verification), [parameters.verification]);
    const media = useMemo(() => storyMediaOf(parameters.devices), [parameters.devices]);

    return <Component {...args} services={services} media={media} />;
  };

  return Mounted;
};

/** Waits until a sentence is on screen. */
export const see = async (scope, text) => {
  const found = await scope.findByText(text, {}, { timeout: SETTLE });

  await waitFor(() => expect(found).toBeVisible(), { timeout: SETTLE });

  return found;
};

/** Waits until a heading is on screen. */
export const seeHeading = async (scope, name) => {
  const heading = await scope.findByRole('heading', { name }, { timeout: SETTLE });

  await waitFor(() => expect(heading).toBeVisible(), { timeout: SETTLE });

  return heading;
};

/** Chooses an option of an autocomplete. Its list is drawn outside the dialog, in the page. */
export const pick = async (scope, page, label, option) => {
  const field = await scope.findByRole('combobox', { name: label }, { timeout: SETTLE });

  await waitFor(() => expect(field).toBeEnabled(), { timeout: SETTLE });
  await userEvent.click(field);
  await userEvent.click(await page.findByRole('option', { name: option }));
};

/** Ticks a declaration by its first words. */
export const accept = async (scope, name) => {
  await userEvent.click(await scope.findByRole('checkbox', { name }, { timeout: SETTLE }));
};

/** A file as a person chooses it. `megabytes` fakes its weight without holding it in memory. */
export const fileOf = ({ name = 'cedula.jpg', type = 'image/jpeg', megabytes = 1 } = {}) => {
  const file = new File(['picture'], name, { type });

  Object.defineProperty(file, 'size', { value: megabytes * 1024 * 1024 });

  return file;
};

/**
 * Chooses a file in the field that uploads a picture. The field only offers pictures; a person can
 * still drop anything on it, which is what `isAnyKind` stands for.
 */
export const upload = async (scope, label, file, { isAnyKind = false } = {}) => {
  const field = await scope.findByLabelText(label, { selector: 'input' }, { timeout: SETTLE });

  await userEvent.setup({ applyAccept: !isAnyKind }).upload(field, file);
};

/** A model of poses that says what a story needs: `seen` by position, the rest held to the end. */
export const poseOf =
  (seen = {}) =>
  async ({ position }) => ({ progress: 1, faces: 1, isFar: false, ...(seen[position] || seen.any || {}) });

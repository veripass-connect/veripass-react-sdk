import React, { useMemo } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { expect, userEvent, waitFor, within } from '@storybook/test';
import { AuthProvider } from '@hooks/useAuth.hook';

import { RIGHT_CODE, securityServicesOf } from './security-service.fixture';

/** How long a dialog may take to fade in or a list to load, also in a tab that runs in the background. */
const SETTLE = 5000;

/** Every security story: a router, the session provider and the page behind, at the width of the story. */
export const securityDecorator = (Story, context) => (
  <MemoryRouter>
    <AuthProvider debug>
      <div style={{ minHeight: '100vh', background: 'var(--veripass-ui-bg-page, #f1f4f8)' }}>
        <div style={{ width: context.parameters.width || 'auto', maxWidth: '100%' }}>
          <Story />
        </div>
      </div>
    </AuthProvider>
  </MemoryRouter>
);

/** Mounts a component of the family over the account of the story (`parameters.security`). */
export const withAccount = (Component) => {
  const Mounted = (args, { parameters }) => {
    const services = useMemo(() => securityServicesOf(parameters.security), [parameters.security]);

    return <Component {...args} services={services} />;
  };

  return Mounted;
};

/** The whole page: the dialogs of the family are drawn outside the canvas. */
export const pageOf = (canvasElement) => within(canvasElement.ownerDocument.body);

/** A dialog by its title, once it finished fading in. */
export const dialogOf = async (page, name) => {
  const dialog = await page.findByRole('dialog', { name });

  await waitFor(() => expect(dialog).toBeVisible(), { timeout: SETTLE });

  return within(dialog);
};

/** Pastes a code into the six boxes of a dialog, the way most people enter one. */
export const pasteCode = async (dialog, code = RIGHT_CODE) => {
  const first = await dialog.findByLabelText('Dígito 1');

  first.focus();
  await waitFor(() => expect(first).toHaveFocus());
  await userEvent.paste(code);
};

export const typeInto = async (field, text) => {
  field.focus();
  await waitFor(() => expect(field).toHaveFocus());
  field.dispatchEvent(new FocusEvent('focus'));
  await userEvent.type(field, text);
};

/** Clicks a button once it can be clicked: a row keeps its action disabled while its list loads. */
export const click = async (scope, name) => {
  const button = await scope.findByRole('button', { name });

  await waitFor(() => expect(button).toBeEnabled(), { timeout: SETTLE });
  await userEvent.click(button);
};

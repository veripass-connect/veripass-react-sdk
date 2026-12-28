import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { expect, userEvent, waitFor } from '@storybook/test';
import { AuthProvider } from '@hooks/useAuth.hook';

import cover from '../../assets/access-cover.jpg';
import { installAccessService } from './access-service.fixture';

export const EMAIL = 'laura.gomez@acme.co';
export const HERO = {
  src: cover,
  alt: '',
  subtitle: 'Sign in to the identity layer of your organization',
  title: 'Identity and trust, unified.',
};

/** Every access story: the scripted service of the story, a router, the session provider and the page behind. */
export const accessDecorator = (Story, context) => {
  installAccessService(context.parameters.accessService);

  return (
    <MemoryRouter>
      <AuthProvider debug>
        <div
          style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', background: 'var(--veripass-ui-bg-page, #eef1f5)' }}
        >
          <Story />
        </div>
      </AuthProvider>
    </MemoryRouter>
  );
};

/**
 * Types into a field. A window that is not the front one fires no focus event, so the testing
 * library never learns which field has the focus and React misses what it types; telling it about
 * the focus first makes the story pass in any window.
 */
export const typeInto = async (field, text) => {
  field.focus();
  await waitFor(() => expect(field).toHaveFocus());
  field.dispatchEvent(new FocusEvent('focus'));
  await userEvent.type(field, text);
};

/** Pastes a code into the boxes, the way most people enter one. */
export const pasteCode = async (canvas, code) => {
  const first = canvas.getByLabelText('Digit 1');

  await waitFor(() => expect(first).toHaveFocus());
  await userEvent.paste(code);
};

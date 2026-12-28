import React, { useMemo } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { userEvent, within } from '@storybook/test';
import { AuthProvider } from '@hooks/useAuth.hook';

import { peopleServicesOf } from './people-service.fixture';

export { click, dialogOf, pageOf, pasteCode, typeInto } from '../security/account/security-story.helpers';

/** How long a list may take to load or a dialog to fade in, also in a tab that runs in the background. */
export const SETTLE = 5000;
export const DESKTOP = 1140;
export const PHONE = 375;

/**
 * Every story of teams and accounts: a router that starts at the path of the story
 * (`parameters.path`, with the section of the account in its hash), the session provider and the
 * page behind, at the width of the story (`parameters.width`).
 */
export const peopleDecorator = (Story, context) => (
  <MemoryRouter initialEntries={[context.parameters.path || '/']}>
    <AuthProvider debug>
      <div style={{ minHeight: '100vh', background: 'var(--veripass-ui-bg-page, #f1f4f8)' }}>
        <div style={{ width: context.parameters.width || 'auto', maxWidth: '100%' }}>
          <Story />
        </div>
      </div>
    </AuthProvider>
  </MemoryRouter>
);

/** Mounts a component of the family over the organization of the story (`parameters.people`). */
export const withPeople = (Component) => {
  const Mounted = (args, { parameters }) => {
    const services = useMemo(() => peopleServicesOf(parameters.people), [parameters.people]);

    return <Component {...args} services={services} />;
  };

  return Mounted;
};

/**
 * Picks an option of a field that chooses from a list, typing the start of it first. `hidden`
 * reaches a field a test runner without layout takes for hidden (what only a narrow container shows).
 */
export const pick = async (scope, label, option, { hidden = false } = {}) => {
  const field = await scope.findByRole('combobox', { name: label, hidden });

  await userEvent.click(field);
  await userEvent.clear(field);
  // Without a second click: on a field that is already open, a click closes its list.
  await userEvent.type(field, option.slice(0, 4), { skipClick: true });
  await userEvent.click(
    await within(field.ownerDocument.body).findByRole('option', { name: new RegExp(option) }, { timeout: SETTLE }),
  );
};

/** A row of a table by a text in it. */
export const rowOf = async (scope, text) => {
  const cell = await scope.findByText(text, {}, { timeout: SETTLE });

  return within(cell.closest('[role="row"]'));
};

/** A card of a section by its title. */
export const cardOf = async (scope, name) => within(await scope.findByRole('region', { name }, { timeout: SETTLE }));

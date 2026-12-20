import React from 'react';
import { expect, userEvent, waitFor, within } from '@storybook/test';

import { STORY_PHRASE, vaultServicesOf } from './vault-service.fixture';

/** Real encryption takes a moment (Argon2id with 64 MiB), also in a tab that runs in the background. */
export const SETTLE = 15000;
export const WIDE = 1140;
export const NARROW = 390;

/** Builds the in-memory services of the story (`parameters.vault`) before it renders. */
export const vaultLoader = async ({ parameters }) => ({ services: await vaultServicesOf(parameters.vault) });

/** Mounts a vault component over the services the loader built. */
export const withVault = (Component, extra = {}) => {
  const Mounted = (args, { loaded }) => <Component {...extra} {...args} services={loaded.services} />;

  return Mounted;
};

export const pageOf = (canvasElement) => within(canvasElement.ownerDocument.body);

export const see = async (scope, text) => {
  const found = await scope.findByText(text, {}, { timeout: SETTLE });

  await expect(found).toBeVisible();

  return found;
};

export const click = async (scope, name) => {
  const button = await scope.findByRole('button', { name }, { timeout: SETTLE });

  await waitFor(() => expect(button).toBeEnabled(), { timeout: SETTLE });
  await userEvent.click(button);
};

export const dialogOf = async (page, name) => {
  const dialog = await page.findByRole('dialog', { name }, { timeout: SETTLE });

  await waitFor(() => expect(dialog).toBeVisible(), { timeout: SETTLE });

  return within(dialog);
};

/** Opens the vault with the phrase of the stories, from whatever scope shows the lock. */
export const unlock = async (scope, phrase = STORY_PHRASE) => {
  const field = await scope.findByLabelText('Frase maestra', {}, { timeout: SETTLE });

  await userEvent.type(field, phrase);
  await click(scope, 'Abrir');
};

/** A story at both widths of the approved boards. */
export const atWidth = (story, width) => ({ ...story, parameters: { ...(story.parameters || {}), width } });

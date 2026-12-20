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

/**
 * On screen, as far as layout goes. Opacity is left out: a pane in the background does not run the
 * fade of a dialog, and the dialog is there all the same.
 */
const isShown = (element) => element.checkVisibility?.({ checkVisibilityCSS: true }) ?? Boolean(element.offsetParent);

/** The first match that is on screen: the vault draws the phone and the desktop layouts, one hidden. */
const shownOf = async (finder) => {
  let shown = null;

  await waitFor(
    async () => {
      shown = (await finder()).find(isShown) || null;

      if (!shown) {
        throw new Error('Not on screen yet');
      }
    },
    { timeout: SETTLE },
  );

  return shown;
};

export const see = async (scope, text) => {
  return shownOf(() => scope.findAllByText(text, {}, { timeout: SETTLE }));
};

export const buttonOf = (scope, name) => shownOf(() => scope.findAllByRole('button', { name }, { timeout: SETTLE }));

export const click = async (scope, name) => {
  const button = await buttonOf(scope, name);

  await waitFor(
    () => {
      expect(button).toBeEnabled();
      expect(button).not.toHaveAttribute('aria-disabled', 'true');
    },
    { timeout: SETTLE },
  );
  await userEvent.click(button);
};

export const tab = async (scope, name) =>
  userEvent.click(await shownOf(() => scope.findAllByRole('tab', { name }, { timeout: SETTLE })));

export const dialogOf = async (page, name) => {
  return within(await shownOf(() => page.findAllByRole('dialog', { name }, { timeout: SETTLE })));
};

/**
 * Writes into a field as a person does, through the native setter React listens to. Typing key by key
 * loses the value when the pane runs in the background, so the stories fill fields this way.
 */
export const fillField = async (field, text) => {
  const prototype = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;

  field.focus();
  Object.getOwnPropertyDescriptor(prototype, 'value').set.call(field, `${field.value}${text}`);
  field.dispatchEvent(new Event('input', { bubbles: true }));
  await new Promise((resolve) => setTimeout(resolve, 50));
};

/** The field of a label that is on screen, filled with the text. */
export const typeInto = async (scope, label, text) =>
  fillField(await shownOf(() => scope.findAllByLabelText(label, {}, { timeout: SETTLE })), text);

/** Opens the vault with the passkey of this device (the fixture answers its secret). */
export const unlockWithPasskey = async (scope) => click(scope, 'Abrir con passkey');

/** Opens the vault with the phrase of the stories, from whatever scope shows the lock. */
export const unlock = async (scope, phrase = STORY_PHRASE) => {
  await typeInto(scope, 'Frase maestra', phrase);
  await click(scope, 'Abrir');
};

/** A story at both widths of the approved boards. */
export const atWidth = (story, width) => ({ ...story, parameters: { ...(story.parameters || {}), width } });

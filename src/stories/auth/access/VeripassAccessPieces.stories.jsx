import React, { useState } from 'react';
import { expect, fn, waitFor, within } from '@storybook/test';
import { accessCopyOf } from '@components/auth/access/shared/access.copy';
import { accessThemeOf } from '@components/auth/access/shared/access-theme';
import { VeripassAccessCodeInput } from '@components/auth/access/shared/code-input/VeripassAccessCodeInput.component';
import { VeripassAccessShell } from '@components/auth/access/shared/shell/VeripassAccessShell.component';
import veripassLogo from '@assets/logos/veripass-logo-dark.svg';

import { HERO, accessDecorator, pasteCode } from './access-story.helpers';

/** The frame and the code boxes of the access screens, as a host mounts them around a screen of its own. */
export default {
  title: 'Authentication/access/Pieces',
  parameters: { layout: 'fullscreen' },
  decorators: [accessDecorator],
};

const CODE = '482913';

const CodeBoxes = ({ onComplete, hasError = false }) => {
  const [value, setValue] = useState('');

  return (
    <VeripassAccessCodeInput
      value={value}
      onChange={setValue}
      onComplete={onComplete}
      hasError={hasError}
      autoFocus
      colors={accessThemeOf()}
      copy={accessCopyOf({ locale: 'en' })}
    />
  );
};

export const ShellWithCover = {
  render: () => (
    <VeripassAccessShell heroImage={HERO}>
      <p>The screen of the host.</p>
    </VeripassAccessShell>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText('The screen of the host.')).toBeVisible();
    // The cover is left out on a narrow screen: it is there, seen or not.
    await expect(await canvas.findByText(HERO.title)).toBeInTheDocument();
  },
};

export const ShellWithALogoObject = {
  render: () => (
    <VeripassAccessShell logo={{ src: veripassLogo, height: 24 }}>
      <p>The screen of the host.</p>
    </VeripassAccessShell>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText('The screen of the host.')).toBeVisible();
    // The `{ src, height }` of `ui.logo` is drawn at its own height; the footer keeps its small mark.
    await waitFor(() => expect(canvasElement.querySelector(`img[src="${veripassLogo}"][height="24"]`)).not.toBeNull());
  },
};

export const CodeInputPasted = {
  args: { onComplete: fn() },
  render: (args) => (
    <div style={{ width: 360, margin: '0 auto' }}>
      <CodeBoxes onComplete={args.onComplete} />
    </div>
  ),
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('group', { name: '6-digit code' })).toBeVisible();
    canvas.getByLabelText('Digit 1').focus();
    await pasteCode(canvas, CODE);
    await waitFor(() => expect(args.onComplete).toHaveBeenCalledWith(CODE));
    await expect(canvas.getByLabelText('Digit 6')).toHaveValue('3');
  },
};

export const CodeInputWrong = {
  render: () => (
    <div style={{ width: 360, margin: '0 auto' }}>
      <CodeBoxes hasError />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findByLabelText('Digit 1')).toHaveAttribute('aria-invalid', 'true');
  },
};

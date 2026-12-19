import React from 'react';
import { expect, fireEvent, fn, waitFor } from '@storybook/test';
import { VerificationRoot } from '@components/identity/person-verification/shared/elements/VeripassVerificationElements.component';
import { useVerificationLook } from '@components/identity/person-verification/shared/useVerificationBase.hook';
import {
  SignaturePad,
  VeripassSignaturePad,
} from '@components/identity/person-verification/signature/VeripassSignaturePad.component';
import { useSignaturePad } from '@components/identity/person-verification/signature/useSignaturePad.hook';

import { click, dialogOf, narrow, pageOf, see, verificationDecorator } from './person-verification-story.helpers';

/** The pad a person signs on by hand, as the board `Ver-firma` draws it. */
export default {
  title: 'Identity/person-verification/VeripassSignaturePad',
  component: VeripassSignaturePad,
  parameters: { layout: 'fullscreen' },
  args: { locale: 'es', isOpen: true, documentName: 'Contrato de arrendamiento', onUse: fn(), onClose: fn() },
  decorators: [verificationDecorator],
};

const POINTER = 1;
const PAUSE = 30;

const pause = () => new Promise((resolve) => setTimeout(resolve, PAUSE));

/** Draws one stroke across the pad, at the pace of a hand: `points` moves, one every few milliseconds. */
const draw = async (pad, { points = 16, from = 0.15, to = 0.85 } = {}) => {
  const box = pad.getBoundingClientRect();
  const at = (share, wave) => ({
    pointerId: POINTER,
    clientX: box.left + box.width * share,
    clientY: box.top + box.height * (0.5 + 0.2 * Math.sin(wave)),
  });

  fireEvent.pointerDown(pad, at(from, 0));

  for (let step = 1; step <= points; step += 1) {
    await pause();
    fireEvent.pointerMove(pad, at(from + ((to - from) * step) / points, step));
  }

  fireEvent.pointerUp(pad, at(to, points));
};

export const Empty = {
  play: async ({ canvasElement }) => {
    const dialog = await dialogOf(pageOf(canvasElement), 'Firma manuscrita');

    await see(dialog, /^Firma con el dedo, un lápiz o el ratón/);
    await see(dialog, 'Contrato de arrendamiento');
    await expect(await dialog.findByRole('img', { name: 'Recuadro para firmar' })).toBeVisible();

    const use = await dialog.findByRole('button', { name: 'Usar esta firma' });

    await expect(use).toBeDisabled();
    await expect(use).toHaveAccessibleDescription('Firma dentro del recuadro.');
    await expect(await dialog.findByRole('button', { name: 'Borrar y repetir' })).toBeDisabled();
  },
};

export const Signed = {
  play: async ({ canvasElement, args }) => {
    const dialog = await dialogOf(pageOf(canvasElement), 'Firma manuscrita');

    await draw(await dialog.findByRole('img', { name: 'Recuadro para firmar' }));
    await click(dialog, 'Usar esta firma');
    await waitFor(() => expect(args.onUse).toHaveBeenCalled());

    const [{ strokes }] = args.onUse.mock.calls[0];
    const [x, y, time] = strokes[0][strokes[0].length - 1];

    await expect(strokes).toHaveLength(1);
    await expect(strokes[0].length).toBeGreaterThanOrEqual(12);
    await expect(x).toBeLessThanOrEqual(1);
    await expect(y).toBeGreaterThanOrEqual(0);
    await expect(time).toBeGreaterThanOrEqual(300);
  },
};

export const TooShort = {
  play: async ({ canvasElement }) => {
    const dialog = await dialogOf(pageOf(canvasElement), 'Firma manuscrita');

    await draw(await dialog.findByRole('img', { name: 'Recuadro para firmar' }), { points: 3, from: 0.4, to: 0.42 });
    await waitFor(() => expect(dialog.getAllByText('La firma es muy corta. Fírmala completa.')[0]).toBeVisible());
    await expect(await dialog.findByRole('button', { name: 'Usar esta firma' })).toBeDisabled();
    await click(dialog, 'Borrar y repetir');
    await waitFor(() => expect(dialog.queryAllByText('La firma es muy corta. Fírmala completa.')).toHaveLength(0));
  },
};

export const OnAPhone = {
  parameters: narrow(),
  play: async ({ canvasElement }) => {
    const dialog = await dialogOf(pageOf(canvasElement), 'Firma manuscrita');

    await draw(await dialog.findByRole('img', { name: 'Recuadro para firmar' }));
    await expect(await dialog.findByRole('button', { name: 'Usar esta firma' })).toBeEnabled();
  },
};

/** The box alone, with `useSignaturePad`: the part a host keeps when it draws its own screen. */
const PadAlone = ({ locale }) => {
  const { copy, colors } = useVerificationLook({ locale });
  const state = useSignaturePad();

  return (
    <VerificationRoot colors={colors} sx={{ padding: '24px' }}>
      <SignaturePad state={state} label={copy.signature.pad} colors={colors} />
      {state.problem && <p>{copy.signature[state.problem]}</p>}
    </VerificationRoot>
  );
};

export const PadOnly = {
  render: (args) => <PadAlone locale={args.locale} />,
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const pad = await page.findByRole('img', { name: 'Recuadro para firmar' });

    await see(page, 'Firma dentro del recuadro.');
    await draw(pad);
    await waitFor(() => expect(page.queryByText('Firma dentro del recuadro.')).toBeNull());
    await expect(pad.querySelector('path').getAttribute('d')).not.toBe('');
  },
};

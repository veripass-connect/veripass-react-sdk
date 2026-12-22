import React from 'react';
import { Box } from '@mui/material';

import {
  VerificationAction,
  VerificationPanel,
  VerificationShell,
  VerificationSmall,
} from '../shared/elements/VeripassVerificationElements.component';
import { useVerificationLook } from '../shared/useVerificationBase.hook';
import { strokesPathOf } from '../shared/verification-flow';
import { useSignaturePad } from './useSignaturePad.hook';

const PAD_WIDTH = 512;
const PAD_HEIGHT = 170;
const BASELINE = PAD_HEIGHT - 36;
const DIALOG_HEIGHT = 460;

/** The box a person signs in. `state` is what `useSignaturePad` answers. */
export const SignaturePad = ({ state, label, colors }) => (
  <Box
    role="img"
    aria-label={label}
    {...state.handlers}
    sx={{
      width: '100%',
      maxWidth: PAD_WIDTH,
      aspectRatio: `${PAD_WIDTH} / ${PAD_HEIGHT}`,
      border: `1px solid ${colors.line}`,
      borderRadius: '10px',
      backgroundColor: colors.surface,
      touchAction: 'none',
      cursor: 'crosshair',
      userSelect: 'none',
    }}
  >
    <svg
      viewBox={`0 0 ${PAD_WIDTH} ${PAD_HEIGHT}`}
      width="100%"
      height="100%"
      preserveAspectRatio="none"
      style={{ display: 'block', pointerEvents: 'none' }}
    >
      <line x1="24" y1={BASELINE} x2={PAD_WIDTH - 24} y2={BASELINE} stroke={colors.line} strokeDasharray="4 6" />
      <path
        d={strokesPathOf(state.strokes, { width: PAD_WIDTH, height: PAD_HEIGHT })}
        fill="none"
        stroke={colors.ink}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  </Box>
);

/**
 * A handwritten signature, drawn with a finger, a pen or the mouse. `onUse` receives
 * `{ strokes }`, in the shape the service keeps as evidence next to the code that signs.
 * It only draws and hands the strokes over: what they are sent with is up to the host.
 *
 * With `isOpen` it is a dialog; without it, it is drawn in the flow of the page.
 *
 * @component
 * @param {Object} props
 * @param {boolean} [props.isOpen] Whether the dialog is open. Leave it out to draw the piece in the page.
 * @param {string} [props.documentName] What is being signed, shown under the box.
 * @param {Object} [props.ui] `{ theme, copy }`.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {Function} [props.onUse] Called with `{ strokes }` when the person uses the signature.
 * @param {Function} [props.onClose] Called when the person closes the dialog.
 */
export const VeripassSignaturePad = ({
  isOpen = null,
  documentName = '',
  ui = null,
  locale = 'en',
  onUse = null,
  onClose = null,
}) => {
  const { copy, colors } = useVerificationLook({ ui, locale });

  return (
    <VerificationShell isOpen={isOpen} onClose={onClose} height={DIALOG_HEIGHT} colors={colors}>
      <Signature documentName={documentName} copy={copy} colors={colors} onUse={onUse} />
    </VerificationShell>
  );
};

/** Mounted only while the piece is on screen: a dialog opened again starts from an empty box. */
const Signature = ({ documentName, copy, colors, onUse }) => {
  const state = useSignaturePad();

  return (
    <VerificationPanel
      title={copy.signature.title}
      lead={copy.signature.lead}
      copy={copy}
      colors={colors}
      actions={
        <>
          <VerificationAction colors={colors} onClick={state.clear} disabled={state.isEmpty} why={copy.signature.empty}>
            {copy.signature.clear}
          </VerificationAction>
          <VerificationAction
            kind="main"
            colors={colors}
            onClick={() => onUse?.({ strokes: state.strokes })}
            disabled={Boolean(state.problem)}
            why={copy.signature[state.problem]}
          >
            {copy.signature.use}
          </VerificationAction>
        </>
      }
    >
      <SignaturePad state={state} label={copy.signature.pad} colors={colors} />
      {documentName && <VerificationSmall colors={colors}>{documentName}</VerificationSmall>}
      {!state.isEmpty && state.problem && <VerificationSmall colors={colors}>{copy.signature[state.problem]}</VerificationSmall>}
    </VerificationPanel>
  );
};

import { createContext, useContext } from 'react';

/** A measure of the family that a compact screen changes: `fallback` is what every other screen draws. */
export const lookOf = (name, fallback) => `var(--veripass-look-${name}, ${fallback})`;

export const TYPE_WEIGHTS = { strong: lookOf('strong', 600), title: lookOf('title', 700) };

/**
 * The smaller, lighter look of a screen that lives inside a product. The screen writes it on its root and gives it to
 * its dialogs, which are drawn outside that root, through `CompactLookProvider`. A finger gets taller controls.
 */
export const COMPACT_LOOK = {
  '--veripass-look-strong': 500,
  '--veripass-look-title': 600,
  '--veripass-look-heading': '16px',
  '--veripass-look-heading-line': '22px',
  '--veripass-look-text': '13px',
  '--veripass-look-line': '18px',
  '--veripass-look-field': '36px',
  '--veripass-look-button': '32px',
  '--veripass-look-code': '44px',
  '--veripass-look-code-text': '18px',
  '--veripass-look-option': '48px',
  '--veripass-look-menu': '32px',
  '@media (pointer: coarse)': {
    '--veripass-look-field': '42px',
    '--veripass-look-button': '40px',
    '--veripass-look-code': '48px',
    '--veripass-look-menu': '40px',
  },
};

const CompactLookContext = createContext(null);

export const CompactLookProvider = CompactLookContext.Provider;

/** What a dialog writes on its paper: the look of the screen that opened it, or nothing. */
export const useCompactLook = () => useContext(CompactLookContext);

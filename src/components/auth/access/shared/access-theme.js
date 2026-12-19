/**
 * Colours of the access screens. The host's brand comes through `ui.theme`; everything else is the
 * neutral scale of Veripass. One place, so no screen writes a colour of its own.
 */
export const VERIPASS_BRAND = '#101C42';

const NEUTRALS = Object.freeze({
  ink: '#1e293b',
  soft: '#5b6472',
  line: '#c4cad4',
  hair: '#e2e8f0',
  surface: '#ffffff',
  subtle: '#f8fafc',
  tint: '#eef1f6',
  disabled: '#eef1f5',
  danger: '#9f1239',
  dangerLine: '#be123c',
});

export const ACCESS_TONES = Object.freeze({
  error: { background: '#fff1f2', foreground: '#9f1239' },
  warn: { background: '#fffbeb', foreground: '#854d0e' },
  info: { background: '#f1f5f9', foreground: '#334155' },
  done: { background: '#f0fdfa', foreground: '#0f5f59' },
});

const isColor = (value) => typeof value === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value.trim());

export function accessThemeOf(theme = {}) {
  const accent = isColor(theme?.brandPrimary) ? theme.brandPrimary.trim() : VERIPASS_BRAND;

  return {
    ...NEUTRALS,
    accent,
    accentForeground: isColor(theme?.brandPrimaryForeground) ? theme.brandPrimaryForeground.trim() : '#ffffff',
    link: isColor(theme?.linkColor) ? theme.linkColor.trim() : '#193796',
  };
}

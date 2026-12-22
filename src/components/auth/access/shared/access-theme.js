/**
 * Colours of the access screens. The host's brand comes through `ui.theme`; everything else is the
 * neutral scale of Veripass. One place, so no screen writes a colour of its own.
 */
export const VERIPASS_BRAND = '#101C42';

// CSS variables with the classic light value as fallback: they change only in the host's dark mode
// (see styles.css). Never run colour maths on them; tint with a tone instead.
const NEUTRALS = Object.freeze({
  ink: 'var(--veripass-ui-text-primary, #1e293b)',
  soft: 'var(--veripass-ui-text-secondary, #5b6472)',
  line: 'var(--veripass-ui-border-strong, #c4cad4)',
  hair: 'var(--veripass-ui-border, #e2e8f0)',
  surface: 'var(--veripass-ui-bg-surface, #ffffff)',
  subtle: 'var(--veripass-ui-bg-muted, #f8fafc)',
  tint: 'var(--veripass-ui-bg-selected, #eef1f6)',
  disabled: 'var(--veripass-ui-bg-muted, #eef1f5)',
  danger: 'var(--veripass-ui-danger, #9f1239)',
  dangerLine: 'var(--veripass-ui-danger-line, #be123c)',
});

export const ACCESS_TONES = Object.freeze({
  error: { background: 'var(--veripass-ui-error-bg, #fff1f2)', foreground: 'var(--veripass-ui-error-fg, #9f1239)' },
  warn: { background: 'var(--veripass-ui-warn-bg, #fffbeb)', foreground: 'var(--veripass-ui-warn-fg, #854d0e)' },
  info: { background: 'var(--veripass-ui-info-bg, #f1f5f9)', foreground: 'var(--veripass-ui-info-fg, #334155)' },
  done: { background: 'var(--veripass-ui-done-bg, #f0fdfa)', foreground: 'var(--veripass-ui-done-fg, #0f5f59)' },
});

const isColor = (value) => typeof value === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value.trim());

export function accessThemeOf(theme = {}) {
  const accent = isColor(theme?.brandPrimary) ? theme.brandPrimary.trim() : VERIPASS_BRAND;

  return {
    ...NEUTRALS,
    accent,
    accentForeground: isColor(theme?.brandPrimaryForeground) ? theme.brandPrimaryForeground.trim() : '#ffffff',
    link: isColor(theme?.linkColor) ? theme.linkColor.trim() : 'var(--veripass-ui-link, #193796)',
  };
}

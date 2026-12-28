import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Box, Button, CircularProgress, Collapse, Dialog, IconButton } from '@mui/material';
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import ExpandLessOutlinedIcon from '@mui/icons-material/ExpandLessOutlined';
import ExpandMoreOutlinedIcon from '@mui/icons-material/ExpandMoreOutlined';

import { floatingPaperOf } from '@components/auth/access/shared/access-theme';
import { qrCodeOf } from '@/utils/qr-code';
import {
  IN_NARROW_PANEL,
  IN_PANEL,
  PANEL_BLOCK_TITLE_SX,
  PANEL_LEAD_SX,
  PANEL_SECTION_LEAD_SX,
  PANEL_SECTION_TITLE_SX,
  PANEL_TITLE_SX,
} from '@constants/theme';
import { fill } from '@components/auth/access/shared/access.copy';
import { TYPE_WEIGHTS, useCompactLook, lookOf } from '@constants/compact-look';

import '@styles/bootstrap-namespaced.css';
import '@styles/fonts.css';

export const SECURITY_FONT = 'Karla, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export const SECURITY_PAGE_BACKGROUND = 'var(--veripass-ui-bg-page, #f1f4f8)';
const NARROW = '@container veripass-security (max-width: 520px)';
const MONOSPACE = 'ui-monospace, SFMono-Regular, Menlo, monospace';
const COPIED_MILLISECONDS = 2000;
/**
 * The full-screen flows that share these elements (a guided dialog, a person verification) keep
 * their own, larger measure: the admin pages are condensed, those flows are not.
 */
const IN_FULL_FLOW = ['@container veripass-guided (min-width: 0px)', '@container veripass-verification (min-width: 0px)'];
/** Inside a panel the button that opens a row is its arrow, and the whole row presses it. */
export const ROW_TOGGLE_CLASS = 'veripass-row-toggle';
export const ROW_TOGGLE_IN_PANEL = {
  position: 'static',
  width: 32,
  height: 32,
  padding: 0,
  border: 0,
  gap: 0,
  fontSize: 0,
  backgroundColor: 'transparent',
  '&::after': { content: '""', position: 'absolute', inset: 0, borderRadius: '10px' },
  // With the class: these states are also written, and later, by the button itself.
  [`&.${ROW_TOGGLE_CLASS}:hover`]: { border: 0, backgroundColor: 'transparent' },
  [`&.${ROW_TOGGLE_CLASS}:focus-visible`]: { outline: 'none' },
  '&:focus-visible::after': { outline: '2px solid currentColor', outlineOffset: '-2px' },
  '& svg': { fontSize: 18 },
};
const inFullFlow = (styles) => Object.fromEntries(IN_FULL_FLOW.map((query) => [query, styles]));

const visuallyHidden = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  margin: '-1px',
  padding: 0,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  border: 0,
};

const buttonLooks = (colors) => ({
  plain: { border: `1px solid ${colors.line}`, backgroundColor: colors.surface, color: colors.ink },
  main: { border: 0, backgroundColor: colors.accent, color: colors.accentForeground },
  danger: { border: '1px solid var(--veripass-ui-danger-line, #fecdd3)', backgroundColor: colors.surface, color: colors.danger },
  quiet: { border: 0, backgroundColor: 'transparent', color: colors.link },
});

/** The root of a security screen: its font, its colours and the measure its rows answer to. */
export const SecurityRoot = React.forwardRef(({ children, colors, padded = false, sx = null, ...props }, ref) => (
  <Box
    ref={ref}
    className="veripass"
    sx={{
      containerType: 'inline-size',
      containerName: 'veripass-security',
      width: '100%',
      boxSizing: 'border-box',
      '--veripass-font': SECURITY_FONT,
      fontFamily: SECURITY_FONT,
      color: colors.ink,
      ...(padded ? { padding: '24px', backgroundColor: SECURITY_PAGE_BACKGROUND, [NARROW]: { padding: '16px' } } : {}),
      '& *, & *::before, & *::after': { boxSizing: 'border-box' },
      ...sx,
    }}
    {...props}
  >
    {children}
  </Box>
));
SecurityRoot.displayName = 'SecurityRoot';

/** A button of a row or of a dialog. A disabled one keeps its place and says why through `title`. */
export const SecurityButton = ({
  children,
  kind = 'plain',
  lead = null,
  isBusy = false,
  disabled = false,
  colors,
  sx = null,
  ...props
}) => {
  const look = buttonLooks(colors)[kind] || buttonLooks(colors).plain;

  return (
    <Button
      disabled={disabled || isBusy}
      aria-busy={isBusy || undefined}
      disableElevation
      sx={{
        height: lookOf('button', '30px'),
        minWidth: 0,
        padding: '0 12px',
        borderRadius: '6px',
        textTransform: 'none',
        fontFamily: 'inherit',
        fontSize: 13,
        fontWeight: TYPE_WEIGHTS.strong,
        gap: '6px',
        ...inFullFlow({
          height: lookOf('button', '36px'),
          padding: '0 14px',
          borderRadius: '8px',
          fontSize: lookOf('text', '14px'),
          gap: '8px',
        }),
        [IN_PANEL]: { height: lookOf('button', '32px'), padding: '0 12px', borderRadius: '8px', fontSize: 13 },
        flex: 'none',
        whiteSpace: 'nowrap',
        ...look,
        '&:hover': {
          ...look,
          filter: kind === 'main' ? 'brightness(1.15)' : 'none',
          backgroundColor: kind === 'main' ? colors.accent : colors.subtle,
        },
        '&:focus-visible': { outline: `2px solid ${colors.accent}`, outlineOffset: 2 },
        '&.Mui-disabled': isBusy
          ? { ...look, opacity: 0.85 }
          : {
              border: `1px solid ${colors.hair}`,
              backgroundColor: 'var(--veripass-ui-bg-muted, #f4f6f9)',
              color: 'var(--veripass-ui-text-disabled, #8a93a2)',
            },
        ...sx,
      }}
      {...props}
    >
      {isBusy ? <CircularProgress size={16} thickness={5} sx={{ color: 'inherit' }} /> : lead}
      {children}
    </Button>
  );
};

/** The button that opens a row in its place, and closes it. */
export const SecurityToggle = ({ isOpen, onToggle, controls, copy, colors, label }) => (
  <SecurityButton
    colors={colors}
    onClick={onToggle}
    aria-expanded={isOpen}
    aria-controls={controls}
    aria-label={`${isOpen ? copy.common.collapse : copy.common.manage}: ${label}`}
    lead={isOpen ? <ExpandLessOutlinedIcon sx={{ fontSize: 16 }} /> : <ExpandMoreOutlinedIcon sx={{ fontSize: 16 }} />}
    className={ROW_TOGGLE_CLASS}
    sx={{ [IN_PANEL]: ROW_TOGGLE_IN_PANEL }}
  >
    {isOpen ? copy.common.collapse : copy.common.manage}
  </SecurityButton>
);

const IN_PANEL_SMALL = { fontSize: 13, lineHeight: '18px' };

const Tile = ({ icon: Icon, colors }) => (
  <Box
    component="span"
    aria-hidden="true"
    className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
    sx={{
      width: 30,
      height: 30,
      borderRadius: '6px',
      backgroundColor: colors.tint,
      color: colors.accent,
      flex: 'none',
      [IN_PANEL]: { width: 20, height: 20, backgroundColor: 'transparent', color: colors.soft },
    }}
  >
    <Icon sx={{ fontSize: 16, [IN_PANEL]: { fontSize: 18 } }} />
  </Box>
);

const Texts = ({ title, summary, summaryShort = '', strong = '', colors, titleId = undefined }) => (
  <Box component="span" className="veripass-d-flex veripass-flex-column" sx={{ flex: 1, minWidth: 0 }}>
    <Box
      component="span"
      id={titleId}
      sx={{
        fontSize: 13,
        lineHeight: '18px',
        fontWeight: TYPE_WEIGHTS.strong,
        color: colors.ink,
      }}
    >
      {title}
    </Box>
    {summary && (
      <Box
        component="span"
        sx={{
          fontSize: 12,
          lineHeight: '16px',
          color: colors.soft,
          overflowWrap: 'anywhere',
          [IN_PANEL]: IN_PANEL_SMALL,
          ...(summaryShort ? { [NARROW]: { display: 'none' } } : {}),
        }}
      >
        {summary}
      </Box>
    )}
    {summary && summaryShort && (
      <Box
        component="span"
        sx={{
          display: 'none',
          fontSize: 12,
          lineHeight: '16px',
          color: colors.soft,
          [IN_PANEL]: IN_PANEL_SMALL,
          [NARROW]: { display: 'inline' },
        }}
      >
        {summaryShort}
      </Box>
    )}
    {strong && (
      <Box
        component="span"
        sx={{
          fontSize: 12,
          lineHeight: '16px',
          fontWeight: TYPE_WEIGHTS.strong,
          color: colors.accent,
          [IN_PANEL]: IN_PANEL_SMALL,
        }}
      >
        {strong}
      </Box>
    )}
  </Box>
);

/** The heading of a row inside a panel: the row is lit when all of it can be pressed. */
export const rowInPanelOf = (colors) => ({
  position: 'relative',
  flexWrap: 'nowrap',
  gap: '14px',
  minHeight: 52,
  margin: '0 -12px',
  padding: '6px 12px',
  borderRadius: '10px',
  '& > .veripass-security-action': { width: 'auto' },
  [`&:has(.${ROW_TOGGLE_CLASS}:not([aria-disabled="true"])):hover`]: {
    backgroundColor: `var(--veripass-ui-bg-hover, ${colors.subtle})`,
  },
});

/** With little room, an action that is not the arrow goes under the text of its row. */
export const rowInNarrowPanelOf = (indent = 34) => ({
  [`&:not(:has(.${ROW_TOGGLE_CLASS}))`]: { flexWrap: 'wrap' },
  [`&:not(:has(.${ROW_TOGGLE_CLASS})) > .veripass-security-action`]: { width: '100%', paddingLeft: `${indent}px` },
});

/**
 * One row of the security panel. What it manages opens in its place, under it: no drawer and no
 * second page. Standing alone it is a block; inside a `SecurityGroup` it is an item of its list.
 */
export const SecurityRow = ({
  icon,
  title,
  summary,
  summaryShort = '',
  strong = '',
  action = null,
  isOpen = false,
  regionId = undefined,
  children = null,
  notice = null,
  colors,
  as = 'div',
}) => {
  const titleId = useId();

  return (
    <Box
      component={as}
      className="veripass-d-flex veripass-flex-column"
      sx={{
        gap: '6px',
        padding: '6px 10px',
        border: `1px solid ${colors.hair}`,
        borderRadius: '8px',
        backgroundColor: colors.surface,
        listStyle: 'none',
        [IN_PANEL]: { padding: 0, border: 0, backgroundColor: 'transparent' },
      }}
    >
      <Box
        className="veripass-d-flex veripass-align-items-center"
        sx={{
          gap: '10px',
          [NARROW]: { flexWrap: 'wrap', '& > .veripass-security-action': { width: '100%', paddingLeft: 0 } },
          [IN_PANEL]: rowInPanelOf(colors),
          [IN_NARROW_PANEL]: rowInNarrowPanelOf(),
        }}
      >
        <Tile icon={icon} colors={colors} />
        <Texts title={title} summary={summary} summaryShort={summaryShort} strong={strong} colors={colors} titleId={titleId} />
        {action && (
          <Box className="veripass-security-action veripass-d-flex" sx={{ flex: 'none' }}>
            {action}
          </Box>
        )}
      </Box>
      {notice}
      {children !== null && (
        <Collapse in={isOpen} unmountOnExit>
          <Box
            id={regionId}
            role="region"
            aria-labelledby={titleId}
            className="veripass-d-flex veripass-flex-column"
            sx={{
              gap: '6px',
              padding: '2px 0 4px 40px',
              [NARROW]: { paddingLeft: 0 },
              [IN_PANEL]: { gap: '8px', padding: '4px 0 12px 34px' },
              [IN_NARROW_PANEL]: { paddingLeft: 0 },
            }}
          >
            {children}
          </Box>
        </Collapse>
      )}
    </Box>
  );
};

/** One thing inside an opened row: a passkey, a session, a key. */
export const SecurityEntry = ({ title, summary, strong = '', action = null, lead = null, extra = null, colors }) => (
  <Box
    className="veripass-d-flex"
    sx={{
      alignItems: lead ? 'flex-start' : 'center',
      gap: '10px',
      padding: lead ? '8px 10px' : '6px 10px',
      borderRadius: '6px',
      backgroundColor: colors.subtle,
      [NARROW]: { flexWrap: 'wrap' },
    }}
  >
    {lead}
    <Box
      component="span"
      className="veripass-d-flex veripass-flex-column"
      sx={{ flex: 1, minWidth: 0, [NARROW]: { flexBasis: lead ? 'calc(100% - 50px)' : '100%' } }}
    >
      <Box
        component="span"
        sx={{ fontSize: 13, lineHeight: '18px', fontWeight: TYPE_WEIGHTS.strong, color: colors.ink, overflowWrap: 'anywhere' }}
      >
        {title}
      </Box>
      {summary && (
        <Box component="span" sx={{ fontSize: 12, lineHeight: '16px', color: colors.soft, overflowWrap: 'anywhere' }}>
          {summary}
        </Box>
      )}
      {extra}
      {strong && (
        <Box component="span" sx={{ fontSize: 12, lineHeight: '16px', fontWeight: TYPE_WEIGHTS.strong, color: colors.accent }}>
          {strong}
        </Box>
      )}
    </Box>
    {action}
  </Box>
);

/** A line of an entry, in the soft colour. */
export const SecurityLine = ({ children, colors }) => (
  <Box component="span" sx={{ fontSize: 12, lineHeight: '16px', color: colors.soft, overflowWrap: 'anywhere' }}>
    {children}
  </Box>
);

/** A group of rows under a small title. */
export const SecurityGroup = ({ title, children, colors }) => {
  const titleId = useId();

  return (
    <Box component="section" aria-labelledby={titleId} className="veripass-d-flex veripass-flex-column" sx={{ gap: '6px' }}>
      <Box
        component="h3"
        id={titleId}
        sx={{
          margin: 0,
          fontSize: 12,
          lineHeight: '16px',
          fontWeight: TYPE_WEIGHTS.strong,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          color: colors.soft,
          [IN_PANEL]: { ...PANEL_BLOCK_TITLE_SX, letterSpacing: 'normal', textTransform: 'none', color: colors.ink },
        }}
      >
        {title}
      </Box>
      <Box
        component="ul"
        className="veripass-d-flex veripass-flex-column"
        sx={{ margin: 0, padding: 0, listStyle: 'none', gap: '6px', [IN_PANEL]: { gap: '2px' } }}
      >
        {children}
      </Box>
    </Box>
  );
};

/** The title of the panel and the sentence under it. A narrow panel says the short one. */
export const SecurityHeading = ({ title, lead, leadShort = '', colors }) => (
  <header>
    <Box component="h2" sx={{ ...PANEL_TITLE_SX, [IN_PANEL]: { ...PANEL_SECTION_TITLE_SX, color: colors.ink } }}>
      {title}
    </Box>
    <Box component="p" sx={{ ...PANEL_LEAD_SX, [IN_PANEL]: { ...PANEL_SECTION_LEAD_SX, color: colors.soft } }}>
      <Box component="span" sx={leadShort ? { [NARROW]: { display: 'none' } } : null}>
        {lead}
      </Box>
      {leadShort && (
        <Box component="span" sx={{ display: 'none', [NARROW]: { display: 'inline' } }}>
          {leadShort}
        </Box>
      )}
    </Box>
  </header>
);

/** Small print of an opened row or of a dialog. */
export const SecurityHint = ({ children, colors, ...props }) => (
  <Box component="p" sx={{ margin: 0, fontSize: 13, lineHeight: '18px', color: colors.soft }} {...props}>
    {children}
  </Box>
);

/** The actions under the entries of an opened row. */
export const SecurityActions = ({ children }) => (
  <Box className="veripass-d-flex veripass-align-items-center veripass-flex-wrap" sx={{ gap: '8px', paddingTop: '2px' }}>
    {children}
  </Box>
);

/** Rows that stand for a list while it loads. Readers hear one sentence. */
export const SecurityLoading = ({ label, colors, rows = 2 }) => (
  <Box role="status" className="veripass-d-flex veripass-flex-column" sx={{ gap: '6px' }}>
    <Box component="span" sx={visuallyHidden}>
      {label}
    </Box>
    {Array.from({ length: rows }, (unused, index) => (
      <Box key={index} aria-hidden="true" sx={{ height: 42, borderRadius: '8px', backgroundColor: colors.subtle }} />
    ))}
  </Box>
);

/** A list that could not be loaded, with the way to ask again. */
export const SecurityFailure = ({ message, retryLabel, onRetry, colors }) => (
  <Box
    role="alert"
    className="veripass-d-flex veripass-align-items-center veripass-flex-wrap"
    sx={{
      gap: '8px',
      padding: '6px 10px',
      borderRadius: '6px',
      backgroundColor: 'var(--veripass-ui-error-bg, #fff1f2)',
      color: colors.danger,
      fontSize: 13,
      lineHeight: '18px',
      ...inFullFlow({ gap: '12px', padding: '10px 12px', borderRadius: '8px', fontSize: 14, lineHeight: '20px' }),
    }}
  >
    <Box component="span" sx={{ flex: 1, minWidth: 0 }}>
      {message}
    </Box>
    {onRetry && (
      <SecurityButton colors={colors} onClick={onRetry}>
        {retryLabel}
      </SecurityButton>
    )}
  </Box>
);

/**
 * A dialog of the family: a title, a sentence, what it asks and its actions at the bottom right.
 * It keeps the focus inside, closes with Escape and gives the focus back to what opened it.
 * With `closesOnClickAway={false}` (a secret on screen, a code being typed) neither Escape nor a
 * click outside closes it: only its own buttons do.
 */
export const SecurityDialog = ({
  isOpen,
  title,
  lead = '',
  children = null,
  actions = null,
  onClose,
  canClose = true,
  closesOnClickAway = true,
  width = 440,
  colors,
  copy,
  onSubmit = null,
}) => {
  const titleId = useId();
  const compactLook = useCompactLook();
  const content = (
    <>
      <Box className="veripass-d-flex" sx={{ alignItems: 'flex-start', gap: '10px' }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box
            component="h1"
            id={titleId}
            sx={{ margin: 0, fontSize: 15, lineHeight: '20px', fontWeight: TYPE_WEIGHTS.title, color: colors.ink }}
          >
            {title}
          </Box>
          {lead && (
            <Box component="p" sx={{ margin: '2px 0 0', fontSize: 13, lineHeight: '18px', color: colors.soft }}>
              {lead}
            </Box>
          )}
        </Box>
        {canClose && (
          <IconButton
            aria-label={copy.common.close}
            onClick={onClose}
            sx={{ width: 30, height: 30, borderRadius: '6px', color: colors.soft, flex: 'none' }}
          >
            <CloseOutlinedIcon sx={{ fontSize: 16 }} />
          </IconButton>
        )}
      </Box>
      {children}
      {actions && (
        <Box className="veripass-d-flex veripass-flex-wrap" sx={{ justifyContent: 'flex-end', gap: '8px' }}>
          {actions}
        </Box>
      )}
    </>
  );
  const bodyStyle = { display: 'flex', flexDirection: 'column', gap: '14px', padding: '18px' };

  return (
    <Dialog
      open={isOpen}
      onClose={canClose && closesOnClickAway ? onClose : undefined}
      aria-labelledby={titleId}
      maxWidth={false}
      PaperProps={{
        className: 'veripass',
        sx: {
          width,
          maxWidth: 'calc(100% - 32px)',
          margin: '16px',
          borderRadius: '14px',
          boxShadow: '0 12px 32px rgba(15, 23, 42, 0.18)',
          ...floatingPaperOf(colors),
          ...compactLook,
          '--veripass-font': SECURITY_FONT,
          fontFamily: SECURITY_FONT,
          '& *, & *::before, & *::after': { boxSizing: 'border-box' },
        },
      }}
    >
      {onSubmit ? (
        <Box
          component="form"
          noValidate
          sx={bodyStyle}
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit(event);
          }}
        >
          {content}
        </Box>
      ) : (
        <Box sx={bodyStyle}>{content}</Box>
      )}
    </Dialog>
  );
};

/** "Step 2 of 3" above the content of a dialog. */
export const SecuritySteps = ({ current, total, copy, colors }) => (
  <SecurityHint colors={colors}>{fill(copy.common.step, { current, total })}</SecurityHint>
);

/** The QR code a person scans with their authenticator app. Drawn here: the address never leaves the page. */
export const SecurityQr = ({ value, label, colors, cell = 4 }) => {
  const code = useMemo(() => qrCodeOf(value), [value]);

  if (!code) {
    return null;
  }

  const side = code.size * cell;
  const path = code.modules
    .flatMap((row, rowIndex) =>
      row.map((isDark, columnIndex) => (isDark ? `M${columnIndex * cell} ${rowIndex * cell}h${cell}v${cell}h-${cell}z` : '')),
    )
    .join('');

  return (
    <Box
      sx={{
        padding: '10px',
        border: `1px solid ${colors.hair}`,
        borderRadius: '10px',
        backgroundColor: '#ffffff',
        flex: 'none',
        lineHeight: 0,
      }}
    >
      <svg role="img" aria-label={label} width={side} height={side} viewBox={`0 0 ${side} ${side}`} shapeRendering="crispEdges">
        <path d={path} fill="#1e293b" />
      </svg>
    </Box>
  );
};

/** Recovery codes, in two columns. */
export const SecurityCodes = ({ codes, label, colors }) => (
  <Box
    component="ol"
    aria-label={label}
    sx={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}
  >
    {codes.map((code) => (
      <Box
        component="li"
        key={code}
        sx={{
          padding: '6px 0',
          textAlign: 'center',
          borderRadius: '6px',
          backgroundColor: colors.subtle,
          '--veripass-font': MONOSPACE,
          fontFamily: MONOSPACE,
          fontSize: 13,
          lineHeight: '18px',
          letterSpacing: '0.04em',
          color: colors.ink,
        }}
      >
        {code}
      </Box>
    ))}
  </Box>
);

/** Copies a text and says so for a moment. Answers `[isCopied, copy]`. */
export function useCopied() {
  const [isCopied, setIsCopied] = useState(false);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setIsCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setIsCopied(false), COPIED_MILLISECONDS);
    } catch (failure) {
      setIsCopied(false);
    }
  };

  return [isCopied, copyText];
}

/** A button that copies a text and answers "Copied" for a moment, also to a reader. */
export const SecurityCopyButton = ({ text, label, colors, copy, kind = 'plain' }) => {
  const [isCopied, copyText] = useCopied();

  return (
    <SecurityButton
      colors={colors}
      kind={kind}
      onClick={() => copyText(text)}
      lead={<ContentCopyOutlinedIcon sx={{ fontSize: 16 }} />}
    >
      <span aria-live="polite">{isCopied ? copy.common.copied : label || copy.common.copy}</span>
    </SecurityButton>
  );
};

/** Something shown once that the person must copy: a key. */
export const SecuritySecret = ({ value, label, colors, copy }) => (
  <Box
    className="veripass-d-flex veripass-align-items-center"
    sx={{
      gap: '8px',
      padding: '4px 6px 4px 10px',
      border: `1px solid ${colors.hair}`,
      borderRadius: '6px',
      backgroundColor: colors.subtle,
    }}
  >
    <Box
      component="span"
      aria-label={label}
      sx={{
        flex: 1,
        minWidth: 0,
        '--veripass-font': MONOSPACE,
        fontFamily: MONOSPACE,
        fontSize: 13,
        lineHeight: '20px',
        color: colors.ink,
        wordBreak: 'break-all',
      }}
    >
      {value}
    </Box>
    <SecurityCopyButton text={value} colors={colors} copy={copy} />
  </Box>
);

/** A text in the monospaced face: the seed of an authenticator. */
export const SecurityMono = ({ children, label = undefined, colors }) => (
  <Box
    component="span"
    aria-label={label}
    sx={{
      '--veripass-font': MONOSPACE,
      fontFamily: MONOSPACE,
      fontSize: 13,
      lineHeight: '20px',
      color: colors.ink,
      wordSpacing: '2px',
    }}
  >
    {children}
  </Box>
);

/** An error under a field or a group of boxes. */
export const SecurityFieldError = ({ children, colors, id = undefined }) =>
  children ? (
    <Box component="p" role="alert" id={id} sx={{ margin: 0, fontSize: 13, lineHeight: '18px', color: colors.danger }}>
      {children}
    </Box>
  ) : null;

/** A wait inside a dialog, with its sentence. */
export const SecurityWaiting = ({ children, colors }) => (
  <Box
    role="status"
    className="veripass-d-flex veripass-align-items-center"
    sx={{ gap: '10px', padding: '10px', borderRadius: '8px', backgroundColor: colors.subtle }}
  >
    <CircularProgress size={18} thickness={5} sx={{ color: colors.accent, flex: 'none' }} />
    <Box component="span" sx={{ fontSize: 13, lineHeight: '18px', color: colors.ink }}>
      {children}
    </Box>
  </Box>
);

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Box, CircularProgress, IconButton, InputAdornment, TextField, Tooltip } from '@mui/material';
import ArrowBackOutlinedIcon from '@mui/icons-material/ArrowBackOutlined';
import ErrorOutlineOutlinedIcon from '@mui/icons-material/ErrorOutlineOutlined';
import StickyNote2OutlinedIcon from '@mui/icons-material/StickyNote2Outlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';

import { SECURITY_FONT } from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { PANEL_LEAD_SX, PANEL_TITLE_SX } from '@constants/theme';
import { fill } from '@components/auth/access/shared/access.copy';
import { groupedCodeOf, initialsOfItem, ITEM_KINDS, totpOf } from '@/utils/vault-crypto';

import { CLIPBOARD_SECONDS } from '../vault-flow';

import '@styles/bootstrap-namespaced.css';
import '@styles/fonts.css';

/** From this width the vault shows its list and the open item side by side. */
export const VAULT_WIDE = '@container veripass-vault (min-width: 1040px)';
export const VAULT_NARROW = '@container veripass-vault (max-width: 520px)';
export const VAULT_MONOSPACE = 'ui-monospace, SFMono-Regular, Menlo, monospace';
export const VAULT_TONES = Object.freeze({
  warn: 'var(--veripass-ui-warn-fg, #92400e)',
  bad: 'var(--veripass-ui-error-fg, #9f1239)',
  good: 'var(--veripass-ui-done-fg, #166534)',
});

export const visuallyHidden = {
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

/** The root of a vault screen: the font of the SDK and the measure its two layouts answer to. */
export const VaultRoot = React.forwardRef(({ children, colors, sx = null, ...props }, ref) => (
  <Box
    ref={ref}
    className="veripass"
    sx={{
      containerType: 'inline-size',
      containerName: 'veripass-vault veripass-security',
      width: '100%',
      '--veripass-font': SECURITY_FONT,
      fontFamily: SECURITY_FONT,
      color: colors.ink,
      '& *, & *::before, & *::after': { boxSizing: 'border-box' },
      ...sx,
    }}
    {...props}
  >
    {children}
  </Box>
));
VaultRoot.displayName = 'VaultRoot';

/** «Bóveda», the sentence under it and the actions at its right. */
export const VaultHeading = ({ title, lead, actions = null, colors }) => (
  <Box component="header" className="veripass-d-flex veripass-align-items-start" sx={{ gap: '10px' }}>
    <Box sx={{ flex: 1, minWidth: 0 }}>
      <Box component="h2" sx={PANEL_TITLE_SX}>
        {title}
      </Box>
      {lead && (
        <Box component="p" sx={PANEL_LEAD_SX}>
          {lead}
        </Box>
      )}
    </Box>
    {actions && (
      <Box
        className="veripass-d-flex veripass-align-items-center veripass-flex-wrap"
        sx={{ gap: '8px', justifyContent: 'flex-end' }}
      >
        {actions}
      </Box>
    )}
  </Box>
);

export const VaultTitle = ({ children, colors, as = 'h2', size = 18, id = undefined }) => (
  <Box component={as} id={id} sx={{ margin: 0, fontSize: size, lineHeight: `${size + 6}px`, fontWeight: 700, color: colors.ink }}>
    {children}
  </Box>
);

export const VaultText = ({ children, colors, size = 14, align = 'left', color = null, sx = null, ...props }) => (
  <Box
    component="p"
    sx={{ margin: 0, fontSize: size, lineHeight: `${size + 6}px`, color: color || colors.soft, textAlign: align, ...sx }}
    {...props}
  >
    {children}
  </Box>
);

/** A card of the vault: a white surface with a hairline. */
export const VaultCard = ({ children, colors, gap = 12, padding = 16, sx = null, ...props }) => (
  <Box
    component="section"
    className="veripass-d-flex veripass-flex-column"
    sx={{
      gap: `${gap}px`,
      padding: `${padding}px`,
      border: `1px solid ${colors.hair}`,
      borderRadius: '12px',
      backgroundColor: colors.surface,
      ...sx,
    }}
    {...props}
  >
    {children}
  </Box>
);

/** A square button with an icon and its name for a reader. `quiet` has no border. */
export const VaultIconButton = ({
  icon: Icon,
  label,
  onClick,
  colors,
  tone = 'plain',
  size = 30,
  disabled = false,
  ...props
}) => (
  <Tooltip title={label} disableInteractive>
    <span style={{ display: 'inline-flex', flex: 'none' }}>
      <IconButton
        aria-label={label}
        onClick={onClick}
        disabled={disabled}
        sx={{
          width: size,
          height: size,
          borderRadius: '6px',
          color: tone === 'quiet' ? colors.soft : colors.ink,
          border: tone === 'quiet' ? 0 : `1px solid ${colors.line}`,
          backgroundColor: tone === 'quiet' ? 'transparent' : colors.surface,
          '&:hover': { backgroundColor: colors.subtle },
          '&:focus-visible': { outline: `2px solid ${colors.accent}`, outlineOffset: 2 },
        }}
        {...props}
      >
        <Icon sx={{ fontSize: 16 }} />
      </IconButton>
    </span>
  </Tooltip>
);

/** The tile of an item: the letters of its name (no icon is fetched from a third party), or the mark of a note. */
export const VaultTile = ({ content, size = 30, colors }) => (
  <Box
    component="span"
    aria-hidden="true"
    className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
    sx={{
      width: size,
      height: size,
      borderRadius: '6px',
      backgroundColor: colors.tint,
      color: colors.accent,
      flex: 'none',
      fontSize: size < 40 ? 11 : 14,
      fontWeight: 700,
      letterSpacing: '0.02em',
    }}
  >
    {content?.kind === ITEM_KINDS.note ? (
      <StickyNote2OutlinedIcon sx={{ fontSize: size < 40 ? 16 : 22 }} />
    ) : (
      initialsOfItem(content?.name)
    )}
  </Box>
);

/** A square with an icon, as the rows of the SDK lead: a vault, a team, a lock. */
export const VaultIconTile = ({ icon: Icon, size = 30, colors }) => (
  <Box
    component="span"
    aria-hidden="true"
    className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
    sx={{ width: size, height: size, borderRadius: '6px', backgroundColor: colors.tint, color: colors.accent, flex: 'none' }}
  >
    <Icon sx={{ fontSize: Math.round(size * 0.53) }} />
  </Box>
);

/** The ring of the seconds a code has left. */
export const VaultCodeRing = ({ remaining, period = 30, label, size = 20, colors }) => {
  const radius = size / 2 - 2.5;
  const length = 2 * Math.PI * radius;
  const done = (length * remaining) / period;

  return (
    <svg
      role="img"
      aria-label={label}
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      style={{ flex: 'none', transform: 'rotate(-90deg)' }}
    >
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={colors.hair} strokeWidth="2.5" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={colors.accent}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray={`${done.toFixed(1)} ${length.toFixed(1)}`}
      />
    </svg>
  );
};

/** The code of a seed now, renewed when its period ends. Nothing is computed without a seed. */
export function useTotpCode(totp, { now = null } = {}) {
  const [state, setState] = useState({ code: '', remaining: totp?.period || 30, period: totp?.period || 30 });

  useEffect(() => {
    if (!totp?.secret) {
      return undefined;
    }

    let isAlive = true;
    const tick = async () => {
      const next = await totpOf({ ...totp, at: now ?? Date.now() });

      if (isAlive) {
        setState(next);
      }
    };

    tick();
    const timer = setInterval(tick, 1000);

    return () => {
      isAlive = false;
      clearInterval(timer);
    };
  }, [totp?.secret, totp?.digits, totp?.period, totp?.algorithm, now]);

  return state;
}

/** A live code with its ring. Tapping it copies it. */
export const VaultLiveCode = ({ totp, copy, colors, onCopy = null, size = 15 }) => {
  const { code, remaining, period } = useTotpCode(totp);
  const grouped = groupedCodeOf(code);
  const body = (
    <>
      <Box
        component="span"
        sx={{
          fontFamily: VAULT_MONOSPACE,
          fontSize: size,
          lineHeight: `${size + 5}px`,
          fontWeight: 600,
          letterSpacing: '0.06em',
          color: colors.ink,
        }}
      >
        {grouped || '––– –––'}
      </Box>
      <VaultCodeRing
        remaining={remaining}
        period={period}
        label={fill(copy.list.secondsLeft, { seconds: remaining })}
        colors={colors}
      />
    </>
  );

  if (!onCopy) {
    return (
      <Box component="span" className="veripass-d-flex veripass-align-items-center" sx={{ gap: '8px', flex: 'none' }}>
        {body}
      </Box>
    );
  }

  return (
    <Box
      component="button"
      type="button"
      aria-label={fill(copy.list.copyCode, { code: grouped })}
      onClick={() => onCopy(code)}
      className="veripass-d-flex veripass-align-items-center"
      sx={{
        gap: '8px',
        flex: 'none',
        padding: '4px 6px',
        border: 0,
        borderRadius: '8px',
        backgroundColor: 'transparent',
        cursor: 'pointer',
        '&:hover': { backgroundColor: colors.subtle },
        '&:focus-visible': { outline: `2px solid ${colors.accent}`, outlineOffset: 2 },
      }}
    >
      {body}
    </Box>
  );
};

const STRENGTH_TONES = [null, VAULT_TONES.bad, VAULT_TONES.warn, VAULT_TONES.good, VAULT_TONES.good];

/** The meter of a phrase or a password: four bars, its name and a hint. */
export const VaultStrength = ({ level, label, hint, ariaLabel, colors }) => (
  <Box
    role="meter"
    aria-label={ariaLabel}
    aria-valuenow={level}
    aria-valuemin={0}
    aria-valuemax={4}
    aria-valuetext={label}
    className="veripass-d-flex veripass-flex-column"
    sx={{ gap: '6px' }}
  >
    <Box className="veripass-d-flex" sx={{ gap: '4px' }}>
      {[1, 2, 3, 4].map((step) => (
        <Box
          key={step}
          component="span"
          sx={{ flex: 1, height: 6, borderRadius: '3px', backgroundColor: step <= level ? STRENGTH_TONES[level] : colors.hair }}
        />
      ))}
    </Box>
    <Box className="veripass-d-flex" sx={{ justifyContent: 'space-between', gap: '12px', fontSize: 13, lineHeight: '18px' }}>
      <Box component="span" sx={{ fontWeight: 700, color: STRENGTH_TONES[level] || colors.soft }}>
        {label}
      </Box>
      <Box component="span" sx={{ color: colors.soft, textAlign: 'right' }}>
        {hint}
      </Box>
    </Box>
  </Box>
);

/** A dense list of items: no lines between rows, no dots, no pills. */
export const VaultList = ({ label, children }) => (
  <Box
    component="ul"
    aria-label={label}
    className="veripass-d-flex veripass-flex-column"
    sx={{ margin: 0, padding: 0, listStyle: 'none', gap: '2px' }}
  >
    {children}
  </Box>
);

/** One item of a list: its tile, name, user, what to fix and the action at its right. */
export const VaultRow = ({ content, sub, warn = '', tail = null, isSelected = false, onOpen = null, colors }) => (
  <Box
    component="li"
    className="veripass-d-flex veripass-align-items-center"
    sx={{
      gap: '10px',
      padding: '6px 8px',
      borderRadius: '6px',
      backgroundColor: isSelected ? colors.tint : 'transparent',
      '&:hover': onOpen ? { backgroundColor: isSelected ? colors.tint : colors.subtle } : undefined,
    }}
  >
    <Box
      component={onOpen ? 'button' : 'span'}
      type={onOpen ? 'button' : undefined}
      onClick={onOpen || undefined}
      aria-current={isSelected || undefined}
      className="veripass-d-flex veripass-align-items-center"
      sx={{
        flex: 1,
        minWidth: 0,
        gap: '10px',
        padding: 0,
        border: 0,
        backgroundColor: 'transparent',
        textAlign: 'left',
        font: 'inherit',
        color: 'inherit',
        cursor: onOpen ? 'pointer' : 'default',
        '&:focus-visible': { outline: `2px solid ${colors.accent}`, outlineOffset: 2, borderRadius: '6px' },
      }}
    >
      <VaultTile content={content} colors={colors} />
      <Box component="span" className="veripass-d-flex veripass-flex-column" sx={{ flex: 1, minWidth: 0 }}>
        <Box
          component="span"
          sx={{
            fontSize: 13,
            lineHeight: '18px',
            fontWeight: 600,
            color: colors.ink,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {content.name}
        </Box>
        {sub && (
          <Box
            component="span"
            sx={{
              fontSize: 12,
              lineHeight: '16px',
              color: colors.soft,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {sub}
          </Box>
        )}
        {warn && (
          <Box component="span" sx={{ fontSize: 12, lineHeight: '16px', fontWeight: 600, color: VAULT_TONES.warn }}>
            {warn}
          </Box>
        )}
      </Box>
    </Box>
    {tail}
  </Box>
);

/** One line of an open item: its name, its value and its actions, on the subtle background. */
export const VaultDetailLine = ({ label, value, actions = null, isMono = false, colors }) => (
  <Box
    className="veripass-d-flex veripass-align-items-center"
    sx={{ gap: '8px', padding: '6px 10px', borderRadius: '6px', backgroundColor: colors.subtle }}
  >
    <Box component="span" className="veripass-d-flex veripass-flex-column" sx={{ flex: 1, minWidth: 0 }}>
      <Box component="span" sx={{ fontSize: 12, lineHeight: '16px', color: colors.soft }}>
        {label}
      </Box>
      <Box
        component="span"
        sx={{
          fontSize: 13,
          lineHeight: '18px',
          color: colors.ink,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          ...(isMono ? { fontFamily: VAULT_MONOSPACE, letterSpacing: '0.04em' } : {}),
        }}
      >
        {value}
      </Box>
    </Box>
    {actions && (
      <Box className="veripass-d-flex veripass-align-items-center" sx={{ gap: '2px', flex: 'none' }}>
        {actions}
      </Box>
    )}
  </Box>
);

/** The warning in red that says, without detours, what cannot be undone. */
export const VaultDanger = ({ children, colors }) => (
  <Box
    role="note"
    className="veripass-d-flex"
    sx={{
      gap: '8px',
      padding: '8px 10px',
      borderRadius: '6px',
      backgroundColor: 'var(--veripass-ui-error-bg, #fff1f2)',
      color: colors.danger,
      fontSize: 13,
      lineHeight: '18px',
    }}
  >
    <ErrorOutlineOutlinedIcon aria-hidden="true" sx={{ fontSize: 16, marginTop: '1px', flex: 'none' }} />
    <span>{children}</span>
  </Box>
);

/** The recovery key in its groups, in a box that is easy to read aloud. */
export const VaultKeyBox = ({ label, value, colors }) => (
  <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '6px' }}>
    <Box component="span" sx={{ fontSize: 12, lineHeight: '16px', color: colors.soft }}>
      {label}
    </Box>
    <Box
      aria-label={label}
      sx={{
        padding: '12px',
        border: `1px solid ${colors.hair}`,
        borderRadius: '8px',
        backgroundColor: colors.subtle,
        fontFamily: VAULT_MONOSPACE,
        fontSize: 15,
        lineHeight: '22px',
        letterSpacing: '0.04em',
        color: colors.ink,
        textAlign: 'center',
        wordBreak: 'break-all',
      }}
    >
      {value}
    </Box>
  </Box>
);

export const VaultSpinner = ({ label = '', colors, size = 28 }) => (
  <Box role="status" aria-label={label || undefined} sx={{ display: 'flex', justifyContent: 'center' }}>
    <CircularProgress size={size} thickness={4} sx={{ color: colors.accent }} />
  </Box>
);

/** The way back to the list, as a link with an arrow. */
export const VaultBack = ({ children, onClick, colors }) => (
  <Box
    component="button"
    type="button"
    onClick={onClick}
    className="veripass-d-inline-flex veripass-align-items-center"
    sx={{
      alignSelf: 'flex-start',
      gap: '6px',
      padding: 0,
      border: 0,
      backgroundColor: 'transparent',
      fontFamily: 'inherit',
      fontSize: 13,
      fontWeight: 600,
      color: colors.link,
      cursor: 'pointer',
      '&:focus-visible': { outline: `2px solid ${colors.accent}`, outlineOffset: 2 },
    }}
  >
    <ArrowBackOutlinedIcon sx={{ fontSize: 16 }} />
    {children}
  </Box>
);

/** Something centred: a mark, a title and a sentence, for the states with nothing else to show. */
export const VaultCentre = ({ children, gap = 12 }) => (
  <Box className="veripass-d-flex veripass-flex-column veripass-align-items-center" sx={{ gap: `${gap}px`, textAlign: 'center' }}>
    {children}
  </Box>
);

/**
 * Copies a text and clears the clipboard after 30 seconds, when the page can still write to it.
 * Answers `copy(text)`; the host learns that something was copied, never what.
 */
export function useVaultClipboard({ onCopied = null } = {}) {
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  return useCallback(
    async (text) => {
      if (!text || !globalThis.navigator?.clipboard?.writeText) {
        return false;
      }

      try {
        await navigator.clipboard.writeText(text);
      } catch (error) {
        return false;
      }

      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        navigator.clipboard.writeText('').catch(() => null);
      }, CLIPBOARD_SECONDS * 1000);
      onCopied?.();

      return true;
    },
    [onCopied],
  );
}

/** Saves bytes as a file the person downloads, made on the device. */
export function saveFile({ bytes, name, type }) {
  const url = URL.createObjectURL(new Blob([bytes], { type }));
  const anchor = document.createElement('a');

  anchor.href = url;
  anchor.download = name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export const vaultFieldSx = (colors, { isMultiline = false, isMono = false } = {}) => ({
  '& .MuiOutlinedInput-root': {
    ...(isMultiline ? { minHeight: 46 } : { height: 46 }),
    borderRadius: '6px',
    fontFamily: isMono ? VAULT_MONOSPACE : 'inherit',
    fontSize: 15,
    color: colors.ink,
    backgroundColor: colors.surface,
    '& fieldset': { borderColor: colors.line },
    '&:hover fieldset': { borderColor: colors.soft },
    '&.Mui-focused fieldset': { borderColor: colors.accent },
    '&.Mui-error fieldset': { borderColor: colors.dangerLine },
  },
  '& .MuiInputBase-input.Mui-disabled': { WebkitTextFillColor: 'var(--veripass-ui-text-disabled, rgba(0, 0, 0, 0.38))' },
  '& .MuiInputLabel-root': { fontFamily: 'inherit', color: colors.soft },
  '& .MuiInputLabel-root.Mui-focused': { color: colors.accent },
  '& .MuiInputLabel-root.Mui-error, & .MuiFormHelperText-root.Mui-error': { color: colors.danger },
  '& .MuiFormHelperText-root': { margin: '6px 0 0', fontFamily: 'inherit', fontSize: 13, lineHeight: '18px', color: colors.soft },
});

/**
 * A field of the vault. As a secret (`isSecret`) it hides what it holds until «Mostrar»; `isShown`
 * and `onShownChange` let the screen show it, as «Sugerirme una frase» does.
 */
export const VaultField = ({
  id,
  label,
  error = '',
  hint = '',
  isSecret = false,
  isShown: shownFromProps = undefined,
  onShownChange = null,
  showLabel = '',
  hideLabel = '',
  isMono = false,
  colors,
  inputRef = null,
  inputProps = undefined,
  ...props
}) => {
  const [ownShown, setOwnShown] = useState(false);
  const isShown = shownFromProps ?? ownShown;
  const toggle = () => (onShownChange ? onShownChange(!isShown) : setOwnShown(!isShown));

  return (
    <TextField
      id={id}
      label={label}
      type={isSecret && !isShown ? 'password' : 'text'}
      error={Boolean(error)}
      helperText={error || hint || undefined}
      fullWidth
      variant="outlined"
      inputRef={inputRef}
      autoComplete="off"
      InputLabelProps={{ shrink: true }}
      FormHelperTextProps={error ? { role: 'alert' } : undefined}
      inputProps={{ spellCheck: false, autoCapitalize: 'off', ...inputProps }}
      InputProps={{
        endAdornment: isSecret ? (
          <InputAdornment position="end">
            <IconButton
              aria-label={isShown ? hideLabel : showLabel}
              onClick={toggle}
              onMouseDown={(event) => event.preventDefault()}
              edge="end"
              sx={{ width: 44, height: 44, color: colors.soft }}
            >
              {isShown ? <VisibilityOffOutlinedIcon fontSize="small" /> : <VisibilityOutlinedIcon fontSize="small" />}
            </IconButton>
          </InputAdornment>
        ) : undefined,
      }}
      sx={vaultFieldSx(colors, { isMultiline: Boolean(props.multiline), isMono })}
      {...props}
    />
  );
};

/** «Paso 1 de 3. …», the small line above a step. */
export const VaultStepLine = ({ children, colors }) => (
  <Box component="p" sx={{ margin: 0, fontSize: 13, lineHeight: '18px', color: colors.soft }}>
    {children}
  </Box>
);

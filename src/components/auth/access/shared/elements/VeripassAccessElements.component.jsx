import React, { useState } from 'react';
import { Box, Button, CircularProgress, IconButton, InputAdornment, TextField } from '@mui/material';
import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CheckOutlinedIcon from '@mui/icons-material/CheckOutlined';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import CircleOutlinedIcon from '@mui/icons-material/CircleOutlined';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';

import { ACCESS_TONES } from '../access-theme';
import { TYPE_WEIGHTS, lookOf } from '@constants/compact-look';

const TONE_ICONS = {
  error: ErrorOutlineIcon,
  warn: ScheduleOutlinedIcon,
  info: InfoOutlinedIcon,
  done: CheckCircleOutlineIcon,
  block: BlockOutlinedIcon,
};

/** Title of a screen and the sentence under it. The title takes the focus when the screen changes. */
export const AccessHeading = ({ title, lead = '', colors, headingRef = null }) => (
  <header>
    <Box
      component="h1"
      ref={headingRef}
      tabIndex={-1}
      sx={{ margin: 0, fontSize: 28, lineHeight: '34px', fontWeight: TYPE_WEIGHTS.title, color: colors.ink, outline: 'none' }}
    >
      {title}
    </Box>
    {lead && (
      <Box component="p" sx={{ margin: '8px 0 0', fontSize: 15, lineHeight: '22px', color: colors.soft }}>
        {lead}
      </Box>
    )}
  </header>
);

/** A field with its label always above, and its error under it. A password field can be shown and hidden. */
export const AccessField = ({ id, label, error = '', type = 'text', colors, copy, inputRef = null, ...props }) => {
  const [isShown, setIsShown] = useState(false);
  const isPassword = type === 'password';

  return (
    <TextField
      id={id}
      label={label}
      type={isPassword && isShown ? 'text' : type}
      error={Boolean(error)}
      helperText={error || undefined}
      fullWidth
      variant="outlined"
      inputRef={inputRef}
      InputLabelProps={{ shrink: true }}
      FormHelperTextProps={{ role: 'alert', sx: { margin: '6px 0 0', fontSize: 13, lineHeight: '18px' } }}
      InputProps={{
        endAdornment: isPassword ? (
          <InputAdornment position="end">
            <IconButton
              aria-label={isShown ? copy.common.hidePassword : copy.common.showPassword}
              onClick={() => setIsShown((shown) => !shown)}
              onMouseDown={(event) => event.preventDefault()}
              edge="end"
              sx={{ width: 44, height: lookOf('field', '44px'), color: colors.soft }}
            >
              {isShown ? <VisibilityOffOutlinedIcon fontSize="small" /> : <VisibilityOutlinedIcon fontSize="small" />}
            </IconButton>
          </InputAdornment>
        ) : undefined,
      }}
      sx={{
        '& .MuiOutlinedInput-root': {
          height: lookOf('field', '46px'),
          borderRadius: '6px',
          fontFamily: 'inherit',
          fontSize: lookOf('text', '15px'),
          color: colors.ink,
          backgroundColor: colors.surface,
          '& fieldset': { borderColor: colors.line },
          '&:hover fieldset': { borderColor: colors.soft },
          '&.Mui-focused fieldset': { borderColor: colors.accent },
          '&.Mui-error fieldset': { borderColor: colors.dangerLine },
        },
        '& .MuiInputBase-input.Mui-disabled': { WebkitTextFillColor: 'var(--veripass-ui-text-disabled, rgba(0, 0, 0, 0.38))' },
        '& .MuiInputAdornment-root .MuiTypography-root': { color: colors.soft },
        // The gap of the border answers to the label, not to the text of the field.
        '& .MuiOutlinedInput-notchedOutline legend': { fontSize: '0.75rem' },
        '& .MuiInputLabel-root': { fontFamily: 'inherit', color: colors.soft },
        '& .MuiInputLabel-root.Mui-focused': { color: colors.accent },
        '& .MuiInputLabel-root.Mui-error, & .MuiFormHelperText-root.Mui-error': { color: colors.danger },
      }}
      {...props}
    />
  );
};

const buttonBase = {
  width: '100%',
  borderRadius: '8px',
  textTransform: 'none',
  fontFamily: 'inherit',
  fontWeight: TYPE_WEIGHTS.strong,
  gap: '10px',
};

/** The one action a screen asks for. While it works it keeps its width and shows a spinner that can be seen. */
export const AccessPrimaryButton = ({ children, isBusy = false, disabled = false, colors, lead = null, sx = null, ...props }) => (
  <Button
    variant="contained"
    disableElevation
    disabled={disabled || isBusy}
    aria-busy={isBusy || undefined}
    sx={{
      ...buttonBase,
      height: lookOf('field', '48px'),
      fontSize: lookOf('text', '16px'),
      backgroundColor: colors.accent,
      color: colors.accentForeground,
      '&:hover': { backgroundColor: colors.accent, filter: 'brightness(1.15)' },
      '&.Mui-disabled': isBusy
        ? { backgroundColor: colors.accent, color: colors.accentForeground, opacity: 0.85 }
        : { backgroundColor: colors.disabled, color: colors.soft },
      ...sx,
    }}
    {...props}
  >
    {isBusy ? <CircularProgress size={18} thickness={5} sx={{ color: colors.accentForeground }} /> : lead}
    {children}
  </Button>
);

export const AccessSecondaryButton = ({
  children,
  isBusy = false,
  disabled = false,
  colors,
  lead = null,
  sx = null,
  ...props
}) => (
  <Button
    variant="outlined"
    disabled={disabled || isBusy}
    aria-busy={isBusy || undefined}
    sx={{
      ...buttonBase,
      height: 46,
      fontSize: 15,
      borderColor: colors.line,
      color: colors.ink,
      backgroundColor: colors.surface,
      '&:hover': { borderColor: colors.soft, backgroundColor: colors.subtle },
      '&.Mui-disabled': { borderColor: colors.hair, color: colors.soft },
      ...sx,
    }}
    {...props}
  >
    {isBusy ? <CircularProgress size={18} thickness={5} sx={{ color: colors.accent }} /> : lead}
    {children}
  </Button>
);

/** A link that acts in the screen is a button; one that leaves it is an anchor with its address. */
export const AccessLink = ({
  children,
  href = null,
  onClick = null,
  colors,
  size = lookOf('text', '14px'),
  disabled = false,
}) => {
  const sx = {
    // The text keeps its line; the padding only makes the target tall enough for a finger.
    padding: '4px 0',
    margin: '-4px 0',
    border: 0,
    background: 'none',
    font: 'inherit',
    fontSize: size,
    lineHeight: '20px',
    fontWeight: TYPE_WEIGHTS.strong,
    color: disabled ? colors.soft : colors.link,
    textDecoration: 'none',
    cursor: disabled ? 'default' : 'pointer',
    '&:hover': { textDecoration: disabled ? 'none' : 'underline' },
    '&:focus-visible': { outline: `2px solid ${colors.accent}`, outlineOffset: 2, borderRadius: '2px' },
  };

  if (href && !onClick) {
    return (
      <Box component="a" href={href} sx={sx}>
        {children}
      </Box>
    );
  }

  return (
    <Box component="button" type="button" onClick={onClick} disabled={disabled} sx={sx}>
      {children}
    </Box>
  );
};

export const AccessHint = ({ children, align = 'left', colors, ...props }) => (
  <Box component="p" sx={{ margin: 0, fontSize: 13, lineHeight: '18px', color: colors.soft, textAlign: align }} {...props}>
    {children}
  </Box>
);

export const AccessDivider = ({ children, colors }) => (
  <Box className="veripass-d-flex veripass-align-items-center" sx={{ gap: '12px' }} role="separator">
    <Box component="span" sx={{ flex: 1, height: '1px', backgroundColor: colors.hair }} />
    <Box component="span" sx={{ fontSize: 13, lineHeight: '18px', color: colors.soft }}>
      {children}
    </Box>
    <Box component="span" sx={{ flex: 1, height: '1px', backgroundColor: colors.hair }} />
  </Box>
);

/** What happened, said in the screen. An error or a wait is announced at once; the rest politely. */
export const AccessNotice = ({ tone = 'info', children }) => {
  const Icon = TONE_ICONS[tone] || InfoOutlinedIcon;
  const palette = ACCESS_TONES[tone] || ACCESS_TONES.info;
  const isUrgent = tone === 'error' || tone === 'warn';

  return (
    <Box
      role={isUrgent ? 'alert' : 'status'}
      className="veripass-d-flex"
      sx={{
        gap: '10px',
        padding: '12px 14px',
        borderRadius: '8px',
        backgroundColor: palette.background,
        color: palette.foreground,
        fontSize: lookOf('text', '14px'),
        lineHeight: lookOf('line', '20px'),
      }}
    >
      <Icon sx={{ fontSize: 18, marginTop: '1px', flex: 'none' }} aria-hidden="true" />
      <span>{children}</span>
    </Box>
  );
};

/** The mark above the title of a screen that only tells something. */
export const AccessMark = ({ tone = 'info', glyph = null }) => {
  const Icon = glyph || TONE_ICONS[tone] || InfoOutlinedIcon;
  const palette = ACCESS_TONES[tone] || ACCESS_TONES.info;

  return (
    <Box
      aria-hidden="true"
      className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
      sx={{ width: 48, height: 48, borderRadius: '12px', backgroundColor: palette.background, color: palette.foreground }}
    >
      <Icon sx={{ fontSize: 24 }} />
    </Box>
  );
};

/** Who is signing in, with the way to change it. */
export const AccessIdentityChip = ({ email, changeLabel, onChange, colors }) => (
  <Box
    className="veripass-d-flex veripass-align-items-center"
    sx={{
      gap: '12px',
      padding: '8px 12px',
      border: `1px solid ${colors.hair}`,
      borderRadius: '8px',
      backgroundColor: colors.subtle,
    }}
  >
    <Box
      aria-hidden="true"
      className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
      sx={{
        width: 28,
        height: 28,
        borderRadius: '50%',
        backgroundColor: colors.accent,
        color: colors.accentForeground,
        fontSize: 13,
        fontWeight: TYPE_WEIGHTS.strong,
        flex: 'none',
      }}
    >
      {String(email || '?')
        .charAt(0)
        .toUpperCase()}
    </Box>
    <Box
      component="span"
      sx={{
        flex: 1,
        // A line that never wraps would set the least width of the whole frame: it takes what is left instead.
        width: '0px',
        minWidth: 0,
        fontSize: 14,
        lineHeight: '20px',
        color: colors.ink,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
      }}
    >
      {email}
    </Box>
    {onChange && (
      <AccessLink onClick={onChange} colors={colors} size={13}>
        {changeLabel}
      </AccessLink>
    )}
  </Box>
);

/**
 * A choice among a few options that excludes the others, drawn as buttons side by side. It is a
 * radio group: the arrows move the choice and Tab leaves it. `onChange(value, { isPointer })` says
 * whether the choice was made with the pointer.
 */
export const AccessChoice = ({ id, label, options, value, onChange, disabled = false, colors }) => {
  const move = (event) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];

    if (!step) {
      return;
    }

    event.preventDefault();

    const index = options.findIndex((option) => option.value === value);
    const next = options[(index + step + options.length) % options.length];

    onChange(next.value);
    event.currentTarget.querySelector(`[data-value="${next.value}"]`)?.focus();
  };

  return (
    <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '8px' }}>
      <Box component="span" id={id} sx={{ fontSize: 12, lineHeight: '16px', color: colors.soft }}>
        {label}
      </Box>
      <Box
        role="radiogroup"
        aria-labelledby={id}
        onKeyDown={move}
        className="veripass-d-flex veripass-flex-wrap"
        sx={{ gap: '8px' }}
      >
        {options.map((option) => {
          const isChosen = option.value === value;

          return (
            <Box
              key={option.value}
              component="button"
              type="button"
              role="radio"
              aria-checked={isChosen}
              tabIndex={isChosen ? 0 : -1}
              data-value={option.value}
              disabled={disabled}
              onClick={() => onChange(option.value, { isPointer: true })}
              sx={{
                flex: '1 1 auto',
                minHeight: 44,
                padding: '0 12px',
                border: `1px solid ${isChosen ? colors.accent : colors.line}`,
                borderRadius: '8px',
                backgroundColor: isChosen ? colors.tint : colors.surface,
                color: colors.ink,
                font: 'inherit',
                fontSize: 14,
                fontWeight: isChosen ? TYPE_WEIGHTS.strong : 400,
                cursor: disabled ? 'default' : 'pointer',
                opacity: disabled ? 0.6 : 1,
                '&:hover': { borderColor: disabled || isChosen ? undefined : colors.soft },
                '&:focus-visible': { outline: `2px solid ${colors.accent}`, outlineOffset: 2 },
              }}
            >
              {option.label}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
};

/** One way to go on, as a row the whole of which can be pressed. */
export const AccessOption = ({ icon: Icon, title, hint, onClick, disabled = false, colors }) => (
  <Box
    component="button"
    type="button"
    onClick={onClick}
    disabled={disabled}
    className="veripass-d-flex veripass-align-items-center veripass-w-100"
    sx={{
      minHeight: lookOf('option', '56px'),
      padding: '8px 12px',
      gap: '12px',
      border: `1px solid ${colors.hair}`,
      borderRadius: '8px',
      backgroundColor: colors.surface,
      color: colors.ink,
      font: 'inherit',
      textAlign: 'left',
      cursor: disabled ? 'default' : 'pointer',
      opacity: disabled ? 0.6 : 1,
      '&:hover': { borderColor: disabled ? colors.hair : colors.line },
      '&:focus-visible': { outline: `2px solid ${colors.accent}`, outlineOffset: 2 },
    }}
  >
    <Box
      component="span"
      aria-hidden="true"
      className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
      sx={{ width: 36, height: 36, borderRadius: '8px', backgroundColor: colors.tint, color: colors.accent, flex: 'none' }}
    >
      <Icon sx={{ fontSize: 18 }} />
    </Box>
    <Box component="span" className="veripass-d-flex veripass-flex-column" sx={{ flex: 1, minWidth: 0 }}>
      <Box
        component="span"
        sx={{ fontSize: lookOf('text', '14px'), lineHeight: lookOf('line', '20px'), fontWeight: TYPE_WEIGHTS.strong }}
      >
        {title}
      </Box>
      <Box component="span" sx={{ fontSize: 13, lineHeight: '18px', color: colors.soft }}>
        {hint}
      </Box>
    </Box>
    <ChevronRightIcon sx={{ fontSize: 18, color: colors.soft }} aria-hidden="true" />
  </Box>
);

export const AccessStack = React.forwardRef(({ children, gap = 16, ...props }, ref) => (
  <Box ref={ref} className="veripass-d-flex veripass-flex-column" sx={{ gap: `${gap}px` }} {...props}>
    {children}
  </Box>
));
AccessStack.displayName = 'AccessStack';

export const AccessRow = ({ children, justify = 'space-between' }) => (
  <Box
    className="veripass-d-flex veripass-align-items-center veripass-flex-wrap"
    sx={{ justifyContent: justify === 'stretch' ? 'flex-start' : justify, gap: '12px' }}
  >
    {children}
  </Box>
);

const visuallyHidden = {
  position: 'absolute',
  // Lengths as text: in `sx` a bare 1 means the whole width.
  width: '1px',
  height: '1px',
  margin: '-1px',
  padding: 0,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  border: 0,
};

const ellipsis = { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' };

/** The rules a new password is asked to meet, each said as met or not yet. */
export const AccessRules = ({ items, colors, metLabel, pendingLabel }) => (
  <Box component="ul" sx={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '4px' }}>
    {items.map((item) => {
      const Glyph = item.isMet ? CheckOutlinedIcon : CircleOutlinedIcon;

      return (
        <Box
          component="li"
          key={item.text}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: 13,
            lineHeight: '18px',
            color: item.isMet ? ACCESS_TONES.done.foreground : colors.soft,
          }}
        >
          <Glyph aria-hidden="true" sx={{ fontSize: 16, flex: 'none' }} />
          <span>{item.text}</span>
          <Box component="span" sx={visuallyHidden}>
            {item.isMet ? metLabel : pendingLabel}
          </Box>
        </Box>
      );
    })}
  </Box>
);

/** A box to tick with its sentence, which can carry links. */
export const AccessCheckbox = ({ id, checked, onChange, children, error = '', colors }) => (
  <AccessStack gap={6}>
    <Box
      component="label"
      htmlFor={id}
      sx={{ display: 'flex', alignItems: 'flex-start', gap: '10px', fontSize: 13, lineHeight: '18px', color: colors.soft }}
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        style={{ width: 18, height: 18, margin: 0, flex: 'none', accentColor: colors.accent }}
      />
      <span>{children}</span>
    </Box>
    {error && (
      <Box id={`${id}-error`} role="alert" sx={{ fontSize: 13, lineHeight: '18px', color: colors.danger }}>
        {error}
      </Box>
    )}
  </AccessStack>
);

/** Something is being worked on and there is nothing to do but wait. */
export const AccessSpinner = ({ label, colors }) => (
  <Box role="status" aria-label={label} sx={{ display: 'flex' }}>
    <CircularProgress size={40} thickness={3.6} sx={{ color: colors.accent }} />
  </Box>
);

/** The person a screen is about: their letters, their name and their address. */
export const AccessPerson = ({ initials, name = '', email = '', colors }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
    <Box
      aria-hidden="true"
      sx={{
        width: 48,
        height: 48,
        borderRadius: '50%',
        flex: 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.accent,
        color: colors.accentForeground,
        fontSize: 18,
        fontWeight: TYPE_WEIGHTS.strong,
      }}
    >
      {initials}
    </Box>
    <Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
      {name && (
        <Box
          component="span"
          sx={{ fontSize: 16, lineHeight: '22px', fontWeight: TYPE_WEIGHTS.strong, color: colors.ink, ...ellipsis }}
        >
          {name}
        </Box>
      )}
      <Box component="span" sx={{ fontSize: 14, lineHeight: '20px', color: colors.soft, ...ellipsis }}>
        {email}
      </Box>
    </Box>
  </Box>
);

/**
 * What a link of a screen does when the host handles the navigation: `handler` first, then
 * `onNavigate(target)`. Null when the host handles nothing, and the link follows its address.
 */
export const leaveTo = ({ target, onNavigate = null, handler = null }) => {
  if (!handler && !onNavigate) {
    return null;
  }

  return (event) => {
    event.preventDefault();

    if (handler) {
      handler(event);
      return;
    }

    onNavigate(target, event);
  };
};

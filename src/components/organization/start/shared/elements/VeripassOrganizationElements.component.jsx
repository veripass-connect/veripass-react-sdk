import React from 'react';
import { Box, CircularProgress, Switch } from '@mui/material';
import CheckOutlinedIcon from '@mui/icons-material/CheckOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';

import { initialsOf } from '@components/auth/access/shared/access-flow';
import { ACCESS_TONES } from '@components/auth/access/shared/access-theme';

/** The small line above a title that says where the person is in a path of several steps. */
export const OrganizationOverline = ({ children, colors }) => (
  <Box
    component="p"
    sx={{
      margin: '0 0 -8px',
      fontSize: 12,
      lineHeight: '16px',
      fontWeight: 600,
      letterSpacing: '0.06em',
      textTransform: 'uppercase',
      color: colors.soft,
    }}
  >
    {children}
  </Box>
);

/** The letters of an organization in the place of its logo. */
export const OrganizationAvatar = ({ name, size = 40, radius = 10, colors }) => (
  <Box
    component="span"
    aria-hidden="true"
    className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
    sx={{
      width: size,
      height: size,
      borderRadius: `${radius}px`,
      backgroundColor: colors.accent,
      color: colors.accentForeground,
      fontSize: Math.round(size * 0.36),
      fontWeight: 700,
      flex: 'none',
    }}
  >
    {initialsOf({ name }) || '?'}
  </Box>
);

/** A group of choices of which one is taken. The arrow keys move between them, as in any group of radios. */
export const OrganizationChoices = ({ label, value, onChange, children }) => {
  const options = React.Children.toArray(children).filter(Boolean);
  const values = options.map((option) => option.props.value);

  const move = (event) => {
    // As with any group of radios in a form, Enter sends the form with the choice that is taken.
    if (event.key === 'Enter' && event.currentTarget.closest('form')) {
      event.preventDefault();
      event.currentTarget.closest('form').requestSubmit();
      return;
    }

    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];

    if (!step) {
      return;
    }

    event.preventDefault();

    const next = values[(values.indexOf(value) + step + values.length) % values.length];

    onChange(next);
    event.currentTarget.querySelector(`[data-choice="${next}"]`)?.focus();
  };

  return (
    <Box
      role="radiogroup"
      aria-label={label}
      onKeyDown={move}
      className="veripass-d-flex veripass-flex-column"
      sx={{ gap: '8px' }}
    >
      {options.map((option) =>
        React.cloneElement(option, { isSelected: option.props.value === value, onSelect: () => onChange(option.props.value) }),
      )}
    </Box>
  );
};

export const OrganizationChoice = ({ value, icon: Icon, title, hint, isSelected = false, onSelect = null, colors }) => (
  <Box
    component="button"
    type="button"
    role="radio"
    aria-checked={isSelected}
    tabIndex={isSelected ? 0 : -1}
    data-choice={value}
    onClick={onSelect}
    className="veripass-d-flex veripass-align-items-center veripass-w-100"
    sx={{
      minHeight: 64,
      padding: '10px 14px',
      gap: '12px',
      border: `1px solid ${colors.hair}`,
      boxShadow: `inset 0 0 0 2px ${isSelected ? colors.accent : 'transparent'}`,
      borderRadius: '10px',
      backgroundColor: colors.surface,
      color: colors.ink,
      font: 'inherit',
      textAlign: 'left',
      cursor: 'pointer',
      '&:hover': { borderColor: colors.line },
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
      <Box component="span" sx={{ fontSize: 15, lineHeight: '20px', fontWeight: 600 }}>
        {title}
      </Box>
      <Box component="span" sx={{ fontSize: 13, lineHeight: '18px', color: colors.soft }}>
        {hint}
      </Box>
    </Box>
    <Box
      component="span"
      aria-hidden="true"
      className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
      sx={{
        width: 20,
        height: 20,
        boxSizing: 'border-box',
        borderRadius: '50%',
        border: `2px solid ${isSelected ? colors.accent : 'var(--veripass-ui-border-strong, #94a3b8)'}`,
        flex: 'none',
      }}
    >
      <Box
        component="span"
        sx={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: isSelected ? colors.accent : 'transparent' }}
      />
    </Box>
  </Box>
);

/** The field that narrows a list while the person types. */
export const OrganizationSearch = ({ id, label, placeholder, value, onChange, colors }) => (
  <Box className="veripass-position-relative">
    <Box
      component="label"
      htmlFor={id}
      sx={{
        position: 'absolute',
        top: -9,
        left: 10,
        padding: '0 5px',
        backgroundColor: colors.surface,
        fontSize: 12,
        lineHeight: '16px',
        color: colors.soft,
      }}
    >
      {label}
    </Box>
    <SearchOutlinedIcon aria-hidden="true" sx={{ position: 'absolute', left: 14, top: 14, fontSize: 18, color: colors.soft }} />
    <Box
      component="input"
      id={id}
      type="search"
      value={value}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
      sx={{
        width: '100%',
        boxSizing: 'border-box',
        height: 46,
        border: `1px solid ${colors.line}`,
        borderRadius: '6px',
        padding: '0 14px 0 42px',
        font: 'inherit',
        fontSize: 15,
        color: colors.ink,
        backgroundColor: colors.surface,
        '&::placeholder': { color: colors.soft, opacity: 1 },
        '&:focus-visible': { outline: `2px solid ${colors.accent}`, outlineOffset: 1, borderColor: colors.accent },
      }}
    />
  </Box>
);

export const OrganizationList = ({ label, children, maxHeight = 296 }) => (
  <Box
    component="ul"
    aria-label={label}
    className="veripass-d-flex veripass-flex-column"
    sx={{ margin: 0, padding: 0, listStyle: 'none', gap: '8px', maxHeight, overflowY: 'auto' }}
  >
    {children}
  </Box>
);

/** One organization the person may join, with why and the action that takes it. */
export const OrganizationRow = ({ name, reason, action, actionLabel, onAction, isBusy = false, disabled = false, colors }) => (
  <Box
    component="li"
    className="veripass-d-flex veripass-align-items-center"
    sx={{ gap: '12px', padding: '10px 12px', border: `1px solid ${colors.hair}`, borderRadius: '10px' }}
  >
    <OrganizationAvatar name={name} colors={colors} />
    <Box component="span" className="veripass-d-flex veripass-flex-column" sx={{ flex: 1, minWidth: 0 }}>
      <Box
        component="span"
        sx={{
          fontSize: 15,
          lineHeight: '20px',
          fontWeight: 600,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {name}
      </Box>
      <Box component="span" sx={{ fontSize: 13, lineHeight: '18px', color: colors.soft }}>
        {reason}
      </Box>
    </Box>
    <Box
      component="button"
      type="button"
      aria-label={actionLabel}
      aria-busy={isBusy || undefined}
      disabled={disabled || isBusy}
      onClick={onAction}
      className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
      sx={{
        minWidth: 76,
        height: 36,
        padding: '0 14px',
        border: `1px solid ${colors.line}`,
        borderRadius: '8px',
        backgroundColor: colors.surface,
        color: colors.ink,
        font: 'inherit',
        fontSize: 14,
        fontWeight: 600,
        cursor: disabled || isBusy ? 'default' : 'pointer',
        flex: 'none',
        '&:hover': { borderColor: disabled || isBusy ? colors.line : colors.soft, backgroundColor: colors.subtle },
        '&:disabled': { color: colors.soft },
        '&:focus-visible': { outline: `2px solid ${colors.accent}`, outlineOffset: 2 },
      }}
    >
      {isBusy ? <CircularProgress size={16} thickness={5} sx={{ color: colors.accent }} /> : action}
    </Box>
  </Box>
);

export const OrganizationPill = ({ children, tone = 'done' }) => {
  const palette = ACCESS_TONES[tone] || ACCESS_TONES.info;

  return (
    <Box
      component="span"
      sx={{
        padding: '2px 8px',
        borderRadius: '999px',
        backgroundColor: palette.background,
        color: palette.foreground,
        fontSize: 12,
        lineHeight: '16px',
        fontWeight: 600,
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </Box>
  );
};

/** The organization the person just created or joined, with what they are in it. */
export const OrganizationCard = ({ name, slug = '', badge = '', colors }) => (
  <Box
    className="veripass-d-flex veripass-align-items-center"
    sx={{
      gap: '12px',
      padding: '12px',
      border: `1px solid ${colors.hair}`,
      borderRadius: '10px',
      backgroundColor: colors.subtle,
    }}
  >
    <OrganizationAvatar name={name} size={44} colors={colors} />
    <Box component="span" className="veripass-d-flex veripass-flex-column" sx={{ flex: 1, minWidth: 0 }}>
      <Box
        component="span"
        sx={{ fontSize: 16, lineHeight: '22px', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis' }}
      >
        {name}
      </Box>
      {slug && (
        <Box component="span" sx={{ fontSize: 13, lineHeight: '18px', color: colors.soft }}>
          {slug}
        </Box>
      )}
    </Box>
    {badge && <OrganizationPill>{badge}</OrganizationPill>}
  </Box>
);

export const PROGRESS_STATES = Object.freeze({ done: 'done', now: 'now', wait: 'wait' });

/** What is being done, step by step: what is finished, what is running and what waits. */
export const OrganizationProgress = ({ items, runningLabel, colors }) => (
  <Box
    component="ol"
    aria-live="polite"
    className="veripass-d-flex veripass-flex-column"
    sx={{ margin: 0, padding: 0, listStyle: 'none', gap: '10px' }}
  >
    {items.map((item) => (
      <Box
        component="li"
        key={item.text}
        className="veripass-d-flex veripass-align-items-center"
        sx={{
          gap: '10px',
          fontSize: 15,
          lineHeight: '22px',
          fontWeight: item.state === PROGRESS_STATES.now ? 600 : 400,
          color: item.state === PROGRESS_STATES.wait ? colors.soft : colors.ink,
        }}
      >
        {item.state === PROGRESS_STATES.done && (
          <Box
            component="span"
            aria-hidden="true"
            className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
            sx={{
              width: 22,
              height: 22,
              borderRadius: '50%',
              backgroundColor: ACCESS_TONES.done.background,
              color: ACCESS_TONES.done.foreground,
              flex: 'none',
            }}
          >
            <CheckOutlinedIcon sx={{ fontSize: 14 }} />
          </Box>
        )}
        {item.state === PROGRESS_STATES.now && (
          <Box
            component="span"
            role="status"
            aria-label={runningLabel}
            className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
            sx={{ width: 22, height: 22, flex: 'none' }}
          >
            <CircularProgress size={18} thickness={5} sx={{ color: colors.accent }} />
          </Box>
        )}
        {item.state === PROGRESS_STATES.wait && (
          <Box
            component="span"
            aria-hidden="true"
            className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
            sx={{ width: 22, height: 22, flex: 'none' }}
          >
            <Box
              component="span"
              sx={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'var(--veripass-ui-text-tertiary, #94a3b8)' }}
            />
          </Box>
        )}
        {item.text}
      </Box>
    ))}
  </Box>
);

/** A setting that is on or off, with what it does. */
export const OrganizationSwitch = ({ id, title, hint, checked, onChange, colors }) => (
  <Box
    className="veripass-d-flex veripass-align-items-center"
    sx={{ gap: '12px', padding: '12px 14px', border: `1px solid ${colors.hair}`, borderRadius: '10px' }}
  >
    <Box component="span" id={id} className="veripass-d-flex veripass-flex-column" sx={{ flex: 1, minWidth: 0 }}>
      <Box component="span" sx={{ fontSize: 15, lineHeight: '20px', fontWeight: 600 }}>
        {title}
      </Box>
      <Box component="span" sx={{ fontSize: 13, lineHeight: '18px', color: colors.soft }}>
        {hint}
      </Box>
    </Box>
    <Switch
      checked={checked}
      onChange={(event) => onChange(event.target.checked)}
      inputProps={{ 'aria-labelledby': id, role: 'switch' }}
      sx={{
        '& .MuiSwitch-track': { backgroundColor: 'var(--veripass-ui-text-tertiary, #000)' },
        '& .MuiSwitch-switchBase.Mui-checked': { color: colors.accentForeground },
        '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': { backgroundColor: colors.accent, opacity: 1 },
      }}
    />
  </Box>
);

/** What the service says about an identifier while it is typed. */
export const OrganizationSlugStatus = ({ tone, children, colors, action = null }) => {
  const isFree = tone === 'free';
  const isTaken = tone === 'taken';

  return (
    <Box
      component="p"
      role={isTaken ? 'alert' : 'status'}
      className="veripass-d-flex veripass-align-items-center veripass-flex-wrap"
      sx={{
        margin: 0,
        gap: '6px',
        minHeight: 18,
        fontSize: 13,
        lineHeight: '18px',
        color: isTaken ? colors.danger : isFree ? ACCESS_TONES.done.foreground : colors.soft,
      }}
    >
      {isFree && <CheckOutlinedIcon aria-hidden="true" sx={{ fontSize: 16 }} />}
      {children}
      {action}
    </Box>
  );
};

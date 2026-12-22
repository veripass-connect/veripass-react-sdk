import React, { useId } from 'react';
import { Box, Chip } from '@mui/material';
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined';

import { ACCESS_TONES } from '@components/auth/access/shared/access-theme';
import {
  SecurityButton,
  SecurityCopyButton,
} from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import {
  PEOPLE_DIALOG_NARROW,
  PeopleAutocomplete,
  PeopleField,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

const MONOSPACE = 'ui-monospace, SFMono-Regular, Menlo, monospace';

const tagsOf = ({ colors, labelOf, removeLabel }) =>
  function renderTags(selected, getTagProps) {
    return selected.map((option, index) => {
      const { key, ...tagProps } = getTagProps({ index });
      const label = labelOf(option);

      return (
        <Chip
          key={key}
          label={label}
          deleteIcon={<CloseOutlinedIcon aria-label={removeLabel ? removeLabel(label) : label} />}
          {...tagProps}
          sx={{
            height: 28,
            maxWidth: '100%',
            borderRadius: '6px',
            backgroundColor: colors.tint,
            color: colors.ink,
            fontFamily: 'inherit',
            fontSize: 13,
            fontWeight: 600,
            '& .MuiChip-deleteIcon': { fontSize: 16, color: colors.soft },
          }}
        />
      );
    });
  };

/** A field that picks one of a closed list. `options` are `{ value, label }`. */
export const OrganizationChoice = ({
  label,
  value,
  options,
  onChange,
  hint = '',
  error = '',
  disabled = false,
  colors,
  copy,
  ...props
}) => (
  <PeopleAutocomplete
    label={label}
    hint={hint}
    error={error}
    colors={colors}
    copy={copy}
    options={options}
    value={options.find((option) => option.value === value) || null}
    onChange={(event, chosen) => chosen && onChange(chosen.value)}
    getOptionLabel={(option) => option?.label || ''}
    isOptionEqualToValue={(option, chosen) => option.value === chosen.value}
    disableClearable
    openOnFocus
    disabled={disabled}
    {...props}
  />
);

/**
 * A field that holds several values as tags. With `options` (`{ value, label }`) it picks from that
 * list; without them the person writes each value and adds it with Enter or by leaving the field.
 */
export const OrganizationTags = ({
  label,
  values,
  options = null,
  onChange,
  placeholder = '',
  hint = '',
  error = '',
  removeLabel = null,
  disabled = false,
  colors,
  copy,
}) => {
  const isFree = !options;
  const byValue = new Map((options || []).map((option) => [option.value, option]));
  const labelOf = (option) => (isFree ? String(option) : option.label);
  const clean = (entries) => [...new Set(entries.map((entry) => String(entry).trim()).filter(Boolean))];

  return (
    <PeopleAutocomplete
      label={label}
      placeholder={values.length ? '' : placeholder}
      hint={hint}
      error={error}
      colors={colors}
      copy={copy}
      multiple
      freeSolo={isFree}
      autoSelect={isFree}
      clearOnBlur
      options={isFree ? [] : options}
      value={isFree ? values : values.map((value) => byValue.get(value) || { value, label: String(value) })}
      onChange={(event, chosen) => onChange(isFree ? clean(chosen) : chosen.map((option) => option.value))}
      getOptionLabel={labelOf}
      isOptionEqualToValue={isFree ? undefined : (option, chosen) => option.value === chosen.value}
      filterSelectedOptions={!isFree}
      openOnFocus={!isFree}
      forcePopupIcon={!isFree}
      disabled={disabled}
      renderTags={tagsOf({ colors, labelOf, removeLabel })}
    />
  );
};

/**
 * A secret. Stored, it is never shown: the field says it is kept and hidden, and only "Replace"
 * opens it to write another. Not stored yet, it is a field of a password.
 */
export const OrganizationSecret = ({ label, value, onChange, isStored, isReplacing, onReplace, error = '', colors, copy }) => {
  const texts = copy.organization.connector;

  if (isStored && !isReplacing) {
    return (
      <Box className="veripass-d-flex" sx={{ alignItems: 'flex-start', gap: '10px' }}>
        <PeopleField label={label} value={texts.stored} colors={colors} disabled inputProps={{ readOnly: true }} />
        <SecurityButton colors={colors} onClick={() => onReplace(true)} sx={{ height: 46 }}>
          {texts.replace}
        </SecurityButton>
      </Box>
    );
  }

  return (
    <Box className="veripass-d-flex" sx={{ alignItems: 'flex-start', gap: '10px' }}>
      <PeopleField
        label={label}
        type="password"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        error={error}
        autoComplete="new-password"
        autoFocus={isReplacing}
        colors={colors}
      />
      {isStored && (
        <SecurityButton
          colors={colors}
          onClick={() => {
            onChange('');
            onReplace(false);
          }}
          sx={{ height: 46 }}
        >
          {texts.keepStored}
        </SecurityButton>
      )}
    </Box>
  );
};

/** A datum the person copies somewhere else: its name, the value in the monospaced face and the button. */
export const OrganizationCopyLine = ({ label, value, colors, copy }) => (
  <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '6px' }}>
    <Box component="span" sx={{ fontSize: 13, lineHeight: '18px', fontWeight: 600, color: colors.soft }}>
      {label}
    </Box>
    <Box
      className="veripass-d-flex veripass-align-items-center"
      sx={{
        gap: '10px',
        padding: '8px 10px 8px 12px',
        border: `1px solid ${colors.hair}`,
        borderRadius: '8px',
        backgroundColor: colors.subtle,
        [PEOPLE_DIALOG_NARROW]: { flexWrap: 'wrap' },
      }}
    >
      <Box
        component="span"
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
  </Box>
);

/** One choice of a group where exactly one holds: a ring, a title and its sentence. */
export const OrganizationRadio = ({ name, title, summary, isOn, onChange, disabled = false, reason = '', colors }) => {
  const id = useId();

  return (
    <Box
      component="label"
      htmlFor={id}
      title={reason || undefined}
      className="veripass-d-flex"
      sx={{
        alignItems: 'flex-start',
        gap: '12px',
        padding: '10px 12px',
        border: `1px solid ${isOn ? colors.accent : colors.hair}`,
        borderRadius: '8px',
        backgroundColor: isOn ? colors.tint : colors.surface,
        cursor: disabled ? 'not-allowed' : 'pointer',
        '&:focus-within': { outline: `2px solid ${colors.accent}`, outlineOffset: 2 },
      }}
    >
      <Box
        component="input"
        type="radio"
        id={id}
        name={name}
        checked={isOn}
        disabled={disabled}
        onChange={() => onChange()}
        sx={{ width: 18, height: 18, margin: '2px 0 0', flex: 'none', accentColor: colors.accent }}
      />
      <Box component="span" className="veripass-d-flex veripass-flex-column" sx={{ minWidth: 0 }}>
        <Box component="span" sx={{ fontSize: 15, lineHeight: '20px', fontWeight: 600, color: colors.ink }}>
          {title}
        </Box>
        <Box component="span" sx={{ fontSize: 13, lineHeight: '18px', color: colors.soft }}>
          {summary}
        </Box>
      </Box>
    </Box>
  );
};

/** A word that says how something stands: proved, pending, off. Text only, never a pill. */
export const OrganizationState = ({ children, tone = 'soft', colors }) => (
  <Box
    component="span"
    sx={{
      flex: 'none',
      fontSize: 13,
      lineHeight: '18px',
      fontWeight: 600,
      color: { soft: colors.soft, done: ACCESS_TONES.done.foreground, warn: ACCESS_TONES.warn.foreground }[tone],
    }}
  >
    {children}
  </Box>
);

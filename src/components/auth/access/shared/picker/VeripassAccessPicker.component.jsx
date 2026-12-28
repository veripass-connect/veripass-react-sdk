import React from 'react';
import { Autocomplete, Box, Chip, TextField } from '@mui/material';
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined';
import ExpandMoreOutlinedIcon from '@mui/icons-material/ExpandMoreOutlined';

import { lookOf } from '@constants/compact-look';

import { floatingPaperOf } from '../access-theme';

const fieldStyleOf = (colors, isMultiple) => ({
  '& .MuiOutlinedInput-root': {
    minHeight: lookOf('field', '46px'),
    borderRadius: '6px',
    fontFamily: 'inherit',
    fontSize: lookOf('text', '15px'),
    color: colors.ink,
    backgroundColor: colors.surface,
    paddingTop: isMultiple ? '6px' : 0,
    paddingBottom: isMultiple ? '6px' : 0,
    '& fieldset': { borderColor: colors.line },
    '&:hover fieldset': { borderColor: colors.soft },
    '&.Mui-focused fieldset': { borderColor: colors.accent },
    '&.Mui-error fieldset': { borderColor: colors.dangerLine },
  },
  // The gap of the border answers to the label, not to the text of the field.
  '& .MuiOutlinedInput-notchedOutline legend': { fontSize: '0.75rem' },
  '& .MuiInputLabel-root': { fontFamily: 'inherit', color: colors.soft },
  '& .MuiInputLabel-root.Mui-focused': { color: colors.accent },
  '& .MuiInputLabel-root.Mui-error, & .MuiFormHelperText-root.Mui-error': { color: colors.danger },
  '& .MuiAutocomplete-popupIndicator': { color: colors.soft },
});

const listStyleOf = (colors) => ({
  paper: {
    sx: {
      marginTop: '4px',
      borderRadius: '8px',
      border: `1px solid ${colors.hair}`,
      boxShadow: '0 12px 32px rgba(15, 23, 42, 0.16)',
      fontFamily: 'inherit',
      ...floatingPaperOf(colors),
      '& .MuiAutocomplete-option': { minHeight: 40, fontSize: 14, color: colors.ink },
      '& .MuiAutocomplete-option.Mui-focused': { backgroundColor: 'var(--veripass-ui-bg-hover, rgba(0, 0, 0, 0.04))' },
      '& .MuiAutocomplete-noOptions': { fontSize: 14, color: colors.soft },
    },
  },
});

/**
 * A field that chooses from a list. Always an autocomplete: the person can type to find an option.
 * One value by default; with `multiple` the value is a list and each choice is a tag that can be removed.
 */
export const AccessPicker = ({
  id,
  label,
  value,
  options = [],
  onChange,
  hint = '',
  error = '',
  colors,
  disabled = false,
  multiple = false,
  placeholder = '',
  noOptionsText = '',
  removeLabel = (option) => option,
  inputRef = null,
}) => {
  const byValue = new Map(options.map((option) => [option.value, option]));
  const chosen = multiple
    ? (Array.isArray(value) ? value : []).map((entry) => byValue.get(entry)).filter(Boolean)
    : byValue.get(value) || null;

  const handleChange = (_event, next) => {
    if (multiple) {
      onChange((next || []).map((option) => option.value));
      return;
    }

    if (next) {
      onChange(next.value);
    }
  };

  return (
    <Autocomplete
      id={id}
      multiple={multiple}
      options={options}
      value={chosen}
      onChange={handleChange}
      disabled={disabled}
      disableClearable={!multiple}
      autoHighlight
      openOnFocus
      fullWidth
      filterSelectedOptions={multiple}
      getOptionLabel={(option) => option?.label || ''}
      isOptionEqualToValue={(option, selected) => option.value === selected.value}
      noOptionsText={noOptionsText}
      popupIcon={<ExpandMoreOutlinedIcon fontSize="small" />}
      slotProps={listStyleOf(colors)}
      renderTags={(selected, getTagProps) =>
        selected.map((option, index) => {
          const { key, ...tagProps } = getTagProps({ index });

          return (
            <Chip
              key={key}
              label={option.label}
              deleteIcon={<CloseOutlinedIcon aria-label={removeLabel(option.label)} />}
              {...tagProps}
              sx={{
                height: 28,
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
        })
      }
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          variant="outlined"
          error={Boolean(error)}
          placeholder={placeholder}
          inputRef={inputRef}
          helperText={error || hint || undefined}
          InputLabelProps={{ ...params.InputLabelProps, shrink: true }}
          FormHelperTextProps={{
            role: error ? 'alert' : undefined,
            sx: { margin: '6px 0 0', fontSize: 13, lineHeight: '18px', color: error ? colors.danger : colors.soft },
          }}
          sx={fieldStyleOf(colors, multiple)}
        />
      )}
      renderOption={(optionProps, option) => {
        const { key, ...rest } = optionProps;

        return (
          <Box component="li" key={key} {...rest}>
            {option.label}
          </Box>
        );
      }}
    />
  );
};

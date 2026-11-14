import React from 'react';
import { Autocomplete, TextField } from '@mui/material';
import { normalizeSearchText } from '../isic-catalog';

const matches = (option, inputValue) => {
  const words = normalizeSearchText(inputValue).split(/\s+/).filter(Boolean);
  const haystack = normalizeSearchText(`${option.label} ${option.code} ${option.keywords || ''}`);

  return words.every((word) => haystack.includes(word));
};

/**
 * An autocomplete over `{ code, label }` options whose value is the code (house rule: every list is an autocomplete).
 * `freeSolo` keeps typed text as the value (e.g. a role not in the suggestions).
 */
export const KybSelect = ({
  id,
  label,
  placeholder,
  options,
  value,
  onChange,
  onBlur,
  error,
  helperText,
  freeSolo = false,
  noOptionsText,
  size = 'medium',
  disabled = false,
  renderOption,
  groupBy,
  filterOptions,
  autoFocus = false,
  inputProps = {},
  openOnFocus = true,
}) => {
  const selected = options.find((option) => option.code === value) || (freeSolo && value ? value : null);

  return (
    <Autocomplete
      id={id}
      options={options}
      value={selected}
      autoHighlight
      openOnFocus={openOnFocus}
      freeSolo={freeSolo}
      disabled={disabled}
      groupBy={groupBy}
      noOptionsText={noOptionsText}
      getOptionLabel={(option) => (typeof option === 'string' ? option : option?.label || '')}
      isOptionEqualToValue={(option, candidate) => option.code === (candidate?.code ?? candidate)}
      filterOptions={filterOptions || ((list, state) => list.filter((option) => matches(option, state.inputValue)))}
      onChange={(event, next) => onChange(typeof next === 'string' ? next : next?.code || '')}
      onInputChange={freeSolo ? (event, next, reason) => reason === 'input' && onChange(next) : undefined}
      onBlur={onBlur}
      renderOption={renderOption}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          placeholder={placeholder}
          error={Boolean(error)}
          helperText={helperText}
          size={size}
          autoFocus={autoFocus}
          inputProps={{ ...params.inputProps, ...inputProps, autoComplete: 'off' }}
        />
      )}
    />
  );
};

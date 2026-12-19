import React from 'react';

import { PeopleAutocomplete } from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import { normalizeSearchText } from '../isic-catalog';

const matches = (option, inputValue) => {
  const words = normalizeSearchText(inputValue).split(/\s+/).filter(Boolean);
  const haystack = normalizeSearchText(`${option.label} ${option.code} ${option.keywords || ''}`);

  return words.every((word) => haystack.includes(word));
};

/**
 * A field that picks from `{ code, label }` options and whose value is the code (every list is an autocomplete).
 * `freeSolo` keeps typed text as the value (a role that is not among the suggestions).
 */
export const KybSelect = ({
  id,
  label,
  placeholder = '',
  options,
  value,
  onChange,
  onBlur = undefined,
  error = '',
  hint = '',
  freeSolo = false,
  noOptionsText = '',
  renderOption = undefined,
  filterOptions = null,
  openOnFocus = true,
  look,
}) => {
  const selected = options.find((option) => option.code === value) || (freeSolo && value ? value : null);

  return (
    <PeopleAutocomplete
      id={id}
      label={label}
      placeholder={placeholder}
      hint={hint}
      error={error}
      colors={look.colors}
      copy={look.copy}
      options={options}
      value={selected}
      openOnFocus={openOnFocus}
      freeSolo={freeSolo}
      getOptionLabel={(option) => (typeof option === 'string' ? option : option?.label || '')}
      isOptionEqualToValue={(option, candidate) => option.code === (candidate?.code ?? candidate)}
      filterOptions={filterOptions || ((list, state) => list.filter((option) => matches(option, state.inputValue)))}
      onChange={(event, next) => onChange(typeof next === 'string' ? next : next?.code || '')}
      onInputChange={freeSolo ? (event, next, reason) => reason === 'input' && onChange(next) : undefined}
      onBlur={onBlur}
      renderOption={renderOption}
      {...(noOptionsText ? { noOptionsText } : {})}
    />
  );
};

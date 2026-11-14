import React, { useMemo } from 'react';
import { KybSelect } from './KybSelect.component';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
// Groupings, reserved and withdrawn ISO codes (Intl names a withdrawn code after its successor: BU → Myanmar).
const NON_COUNTRIES = new Set([
  'EU',
  'EZ',
  'UN',
  'XA',
  'XB',
  'XK',
  'ZZ',
  'QO',
  'AC',
  'CP',
  'DG',
  'EA',
  'IC',
  'TA',
  'AN',
  'BU',
  'CS',
  'DD',
  'DY',
  'FX',
  'HV',
  'NH',
  'RH',
  'SU',
  'TP',
  'UK',
  'VD',
  'YD',
  'YU',
  'ZR',
]);

/** Every ISO 3166-1 alpha-2 region the browser can name, in the person's language. */
const countryOptionsOf = (locale) => {
  let names;
  try {
    names = new Intl.DisplayNames([locale], { type: 'region', fallback: 'none' });
  } catch (error) {
    return [];
  }

  const options = [];
  for (const first of LETTERS) {
    for (const second of LETTERS) {
      const code = `${first}${second}`;
      const label = NON_COUNTRIES.has(code) ? null : names.of(code);
      if (label && label !== code) {
        options.push({ code, label });
      }
    }
  }

  return options.sort((left, right) => left.label.localeCompare(right.label, locale));
};

const Flag = ({ code }) => (
  <img
    loading="lazy"
    width="20"
    height="14"
    src={`https://flagcdn.com/w20/${code.toLowerCase()}.png`}
    alt=""
    style={{ borderRadius: 2, flexShrink: 0 }}
  />
);

/** The country of registration: an autocomplete with flags whose value is the ISO alpha-2 code. */
export const KybCountrySelect = ({ id, label, value, onChange, locale = 'en', size, error, helperText }) => {
  const options = useMemo(() => countryOptionsOf(locale), [locale]);

  return (
    <KybSelect
      id={id}
      label={label}
      options={options}
      value={value}
      onChange={(code) => onChange(String(code || '').toUpperCase())}
      size={size}
      openOnFocus={false}
      error={error}
      helperText={helperText}
      renderOption={(props, option) => {
        const { key, ...rest } = props;
        return (
          <li key={key} {...rest} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <Flag code={option.code} />
            {option.label}
          </li>
        );
      }}
    />
  );
};

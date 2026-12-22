import React, { useMemo } from 'react';
import { intlLocaleOf } from '../../../../../i18n/locale.js';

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
    names = new Intl.DisplayNames([intlLocaleOf(locale)], { type: 'region', fallback: 'none' });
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

  return options.sort((left, right) => left.label.localeCompare(right.label, intlLocaleOf(locale)));
};

/** A country: an autocomplete whose value is the ISO alpha-2 code, named in the person's language. */
export const KybCountrySelect = ({ id, label, value, onChange, locale = 'en', error = '', look }) => {
  const options = useMemo(() => countryOptionsOf(locale), [locale]);

  return (
    <KybSelect
      id={id}
      label={label}
      options={options}
      value={value}
      onChange={(code) => onChange(String(code || '').toUpperCase())}
      openOnFocus={false}
      error={error}
      look={look}
    />
  );
};

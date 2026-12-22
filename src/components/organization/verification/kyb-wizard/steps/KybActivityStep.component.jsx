import React, { useMemo } from 'react';
import { Box } from '@mui/material';

import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { PeopleField } from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import { languageOf } from '../../../../../i18n/locale.js';

import { KybGrid, KybWhy } from '../shared/KybElements.component';
import { KybSelect } from '../shared/KybSelect.component';
import { ISIC_DIVISIONS, searchIsicDivisions, findIsicEntry } from '../isic-catalog';
import { localize, filled, isPastDate, todayIso, SIZE_OPTIONS, INFORMAL_LEGAL_FORM } from '../kyb-wizard.helpers';
import { countryNameOf } from './KybCompanyStep.component';

const labelIn = (entry, locale) => entry[languageOf(locale)] || entry.en;

export const isicOptionsFor = (locale) =>
  ISIC_DIVISIONS.map((item) => ({
    code: item.code,
    digits: item.digits,
    label: labelIn(item, locale),
    keywords: `${item.en} ${item.es} ${item.zh} ${item.keywords}`,
  }));

export const KybActivityStep = ({ draft, update, pack, locale, t, showErrors, touched, touch, look }) => {
  const { colors } = look;
  const activity = draft.activity;
  const shows = (key) => showErrors || touched.has(key);
  const isicOptions = useMemo(() => isicOptionsFor(locale), [locale]);
  const legalFormOptions = (pack?.legal_forms || []).map((form) => ({ code: form.code, label: localize(form.label, locale) }));
  const sizeOptions = SIZE_OPTIONS.map((option) => ({ code: option.code, label: t(option.copyKey) }));
  const isInformal = activity.legal_form === INFORMAL_LEGAL_FORM;
  const isicEntry = findIsicEntry(activity.isic_code);

  const isicError = shows('isic_code') && !isicEntry;
  const legalFormError = shows('legal_form') && !legalFormOptions.some((option) => option.code === activity.legal_form);
  const isDateWrong = filled(activity.incorporated_on) && !isPastDate(activity.incorporated_on);
  const dateError = shows('incorporated_on') && (isDateWrong || (!isInformal && !filled(activity.incorporated_on)));

  const localNote =
    !isicEntry || !pack?.activity_local
      ? ''
      : pack.activity_local === 'CIIU' && isicEntry.digits
        ? t('isicLocalNote', {
            system: 'CIIU',
            code: isicEntry.digits,
            country: countryNameOf(draft.location.country_code, locale),
          })
        : t('isicLocalMappedNote', { system: pack.activity_local });

  return (
    <>
      <KybSelect
        id="kyb-isic"
        label={t('isicLabel')}
        placeholder={t('isicPlaceholder')}
        options={isicOptions}
        value={isicEntry?.code || ''}
        onChange={(code) => update('activity', { isic_code: code })}
        onBlur={() => touch('isic_code')}
        noOptionsText={t('isicNoOptions')}
        filterOptions={(options, state) => {
          const codes = new Set(searchIsicDivisions(state.inputValue).map((item) => item.code));
          return options.filter((option) => codes.has(option.code));
        }}
        renderOption={(props, option) => {
          const { key, ...rest } = props;
          return (
            <li key={key} {...rest}>
              <Box component="span" sx={{ minWidth: 34, fontVariantNumeric: 'tabular-nums', color: colors.soft }}>
                {option.code}
              </Box>
              <span>{option.label}</span>
            </li>
          );
        }}
        error={isicError ? t('isicError') : ''}
        hint={localNote}
        look={look}
      />

      <KybGrid>
        <KybSelect
          id="kyb-legal-form"
          label={t('legalFormLabel')}
          options={legalFormOptions}
          value={activity.legal_form}
          onChange={(code) => update('activity', { legal_form: code })}
          onBlur={() => touch('legal_form')}
          error={legalFormError ? t('legalFormError') : ''}
          look={look}
        />
        <PeopleField
          id="kyb-incorporated-on"
          type="date"
          label={t('incorporatedOnLabel')}
          value={activity.incorporated_on}
          error={dateError ? t('incorporatedOnError') : ''}
          colors={colors}
          onChange={(event) => update('activity', { incorporated_on: event.target.value })}
          onBlur={() => touch('incorporated_on')}
          inputProps={{ max: todayIso() }}
        />
      </KybGrid>

      <KybGrid>
        <KybSelect
          id="kyb-size"
          label={t('sizeLabel')}
          options={sizeOptions}
          value={activity.size}
          onChange={(code) => update('activity', { size: code })}
          look={look}
        />
      </KybGrid>

      {isInformal && <AccessNotice tone="info">{t('legalFormInformalNotice')}</AccessNotice>}

      <KybWhy colors={colors}>{t('activityWhy')}</KybWhy>
    </>
  );
};

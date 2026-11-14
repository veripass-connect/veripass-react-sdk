import React, { useMemo } from 'react';
import { TextField } from '@mui/material';
import { InfoOutlined } from '@mui/icons-material';
import { THEME_COLORS } from '@constants/theme';
import { KybField } from '../shared/KybField.component';
import { KybSelect } from '../shared/KybSelect.component';
import { FieldStack, FieldRow, Notice } from '../kyb-wizard.styles';
import { ISIC_DIVISIONS, ISIC_SECTIONS, searchIsicDivisions, findIsicEntry } from '../isic-catalog';
import { localize, filled, isPastDate, todayIso, SIZE_OPTIONS, INFORMAL_LEGAL_FORM } from '../kyb-wizard.helpers';

const labelIn = (entry, locale) => (String(locale).startsWith('es') ? entry.es : entry.en);

export const isicOptionsFor = (locale) =>
  ISIC_DIVISIONS.map((item) => ({
    code: item.code,
    digits: item.digits,
    label: labelIn(item, locale),
    keywords: `${item.en} ${item.es} ${item.keywords}`,
    group: labelIn(
      ISIC_SECTIONS.find((section) => section.code === item.section),
      locale,
    ),
  }));

export const KybActivityStep = ({ draft, update, pack, locale, t, showErrors, touched, touch, size }) => {
  const activity = draft.activity;
  const shows = (key) => showErrors || touched.has(key);
  const isicOptions = useMemo(() => isicOptionsFor(locale), [locale]);
  const legalFormOptions = (pack?.legal_forms || []).map((form) => ({ code: form.code, label: localize(form.label, locale) }));
  const sizeOptions = SIZE_OPTIONS.map((option) => ({ code: option.code, label: t(option.copyKey) }));
  const isInformal = activity.legal_form === INFORMAL_LEGAL_FORM;
  const isicEntry = findIsicEntry(activity.isic_code);

  const isicError = shows('isic_code') && !isicEntry;
  const legalFormError = shows('legal_form') && !legalFormOptions.some((option) => option.code === activity.legal_form);
  const dateError =
    !isInformal && shows('incorporated_on') && (!filled(activity.incorporated_on) || !isPastDate(activity.incorporated_on));

  const localNote =
    !isicEntry || !pack?.activity_local
      ? ''
      : pack.activity_local === 'CIIU' && isicEntry.digits
        ? t('isicLocalNote', { system: 'CIIU', code: isicEntry.digits })
        : t('isicLocalMappedNote', { system: pack.activity_local });

  return (
    <FieldStack>
      <KybField why={t('isicWhy')} help={t('isicHelp')}>
        <KybSelect
          id="kyb-isic"
          label={t('isicLabel')}
          placeholder={t('isicPlaceholder')}
          options={isicOptions}
          value={isicEntry?.code || ''}
          onChange={(code) => update('activity', { isic_code: code })}
          onBlur={() => touch('isic_code')}
          groupBy={(option) => option.group}
          noOptionsText={t('isicNoOptions')}
          filterOptions={(options, state) => {
            const codes = new Set(searchIsicDivisions(state.inputValue).map((item) => item.code));
            return options.filter((option) => codes.has(option.code));
          }}
          renderOption={(props, option) => {
            const { key, ...rest } = props;
            return (
              <li key={key} {...rest} style={{ ...(rest.style || {}), display: 'flex', gap: 10, alignItems: 'baseline' }}>
                <span
                  style={{ fontVariantNumeric: 'tabular-nums', fontSize: '0.75rem', color: THEME_COLORS.textMuted, minWidth: 30 }}
                >
                  {option.code}
                </span>
                <span>{option.label}</span>
              </li>
            );
          }}
          error={isicError}
          helperText={isicError ? t('isicError') : localNote}
          size={size}
        />
      </KybField>

      <KybField why={t('legalFormWhy')} help={t('legalFormHelp')}>
        <KybSelect
          id="kyb-legal-form"
          label={t('legalFormLabel')}
          placeholder={t('legalFormPlaceholder')}
          options={legalFormOptions}
          value={activity.legal_form}
          onChange={(code) => update('activity', { legal_form: code })}
          onBlur={() => touch('legal_form')}
          error={legalFormError}
          helperText={legalFormError ? t('legalFormError') : ''}
          size={size}
        />
      </KybField>

      {isInformal && (
        <Notice>
          <InfoOutlined sx={{ fontSize: 18 }} />
          <span>{t('legalFormInformalNotice')}</span>
        </Notice>
      )}

      <FieldRow>
        {!isInformal && (
          <KybField why={t('incorporatedOnWhy')} help={t('incorporatedOnHelp')}>
            <TextField
              fullWidth
              size={size}
              type="date"
              label={t('incorporatedOnLabel')}
              value={activity.incorporated_on}
              onChange={(event) => update('activity', { incorporated_on: event.target.value })}
              onBlur={() => touch('incorporated_on')}
              error={dateError}
              helperText={dateError ? t('incorporatedOnError') : ''}
              InputLabelProps={{ shrink: true }}
              inputProps={{ max: todayIso() }}
            />
          </KybField>
        )}
        <KybField why={t('sizeWhy')}>
          <KybSelect
            id="kyb-size"
            label={t('sizeLabel')}
            placeholder={t('sizePlaceholder')}
            options={sizeOptions}
            value={activity.size}
            onChange={(code) => update('activity', { size: code })}
            size={size}
          />
        </KybField>
      </FieldRow>
    </FieldStack>
  );
};

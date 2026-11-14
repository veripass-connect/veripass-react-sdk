import React from 'react';
import { TextField } from '@mui/material';
import { InfoOutlined } from '@mui/icons-material';
import { KybField } from '../shared/KybField.component';
import { KybCountrySelect } from '../shared/KybCountrySelect.component';
import { FieldStack, FieldRow, Notice } from '../kyb-wizard.styles';
import { localize, taxIdProblem, formatTaxId, filled, INFORMAL_LEGAL_FORM } from '../kyb-wizard.helpers';

export const countryNameOf = (countryCode, locale = 'en') => {
  if (!countryCode) {
    return '';
  }

  try {
    return new Intl.DisplayNames([locale], { type: 'region' }).of(countryCode) || countryCode;
  } catch (error) {
    return countryCode;
  }
};

export const KybCompanyStep = ({ draft, update, pack, locale, t, showErrors, touched, touch, size }) => {
  const countryCode = draft.location.country_code;
  const countryName = countryNameOf(countryCode, locale);
  const taxIdType = pack?.tax_id?.type || t('taxIdLabelFallback');
  const allowsInformal = (pack?.legal_forms || []).some((form) => form.code === INFORMAL_LEGAL_FORM);
  const isInformal = draft.activity.legal_form === INFORMAL_LEGAL_FORM;

  const legalNameError = (showErrors || touched.has('legal_name')) && !filled(draft.company.legal_name);
  const taxIssue = taxIdProblem(countryCode, draft.company.tax_id);
  const showTaxIssue =
    (showErrors || touched.has('tax_id')) && taxIssue && !(taxIssue === 'tax_id_missing' && (isInformal || !showErrors));
  const taxErrorText = !showTaxIssue
    ? ''
    : taxIssue === 'tax_id_prefix'
      ? t('taxIdErrorPrefix')
      : taxIssue === 'tax_id_check_digit'
        ? t('taxIdErrorCheckDigit', { type: taxIdType })
        : taxIssue === 'tax_id_missing'
          ? t('checks').tax_id_missing
          : t('taxIdErrorFormat', { type: taxIdType, placeholder: pack?.tax_id?.placeholder || '' });

  return (
    <FieldStack>
      <FieldRow>
        <KybField why={t('countryOfRegistrationWhy')} help={t('countryOfRegistrationHelp')}>
          <KybCountrySelect
            id="kyb-country"
            label={t('countryOfRegistrationLabel')}
            value={countryCode}
            locale={locale}
            size={size}
            onChange={(code) => update('location', { country_code: code })}
          />
        </KybField>
        <KybField
          why={t('taxIdWhy')}
          help={[localize(pack?.tax_id?.hint, locale) || t('taxIdHelpFallback'), allowsInformal ? t('taxIdInformalHint') : '']
            .filter(Boolean)
            .join(' ')}
        >
          <TextField
            fullWidth
            size={size}
            id="kyb-tax-id"
            label={localize(pack?.tax_id?.label, locale) || t('taxIdLabelFallback')}
            placeholder={pack?.tax_id?.placeholder || ''}
            value={draft.company.tax_id}
            error={Boolean(taxErrorText)}
            onChange={(event) => update('company', { tax_id: event.target.value.replace(/[^0-9A-Za-z.\- ]/g, '') })}
            onBlur={() => {
              touch('tax_id');
              if (draft.company.tax_id && !taxIdProblem(countryCode, draft.company.tax_id)) {
                update('company', { tax_id: formatTaxId(countryCode, draft.company.tax_id) });
              }
            }}
            inputProps={{ autoComplete: 'off', spellCheck: false }}
          />
          {taxErrorText && (
            <p role="alert" style={{ margin: '6px 14px 0', fontSize: '0.75rem', color: '#d32f2f', lineHeight: 1.45 }}>
              {taxErrorText}
            </p>
          )}
        </KybField>
      </FieldRow>

      {countryCode && !pack && (
        <Notice>
          <InfoOutlined sx={{ fontSize: 18 }} />
          <span>{t('unsupportedCountryNotice', { country: countryName })}</span>
        </Notice>
      )}

      <KybField why={t('legalNameWhy')} help={t('legalNameHelp')} id="kyb-legal-name">
        <TextField
          fullWidth
          size={size}
          id="kyb-legal-name"
          label={t('legalNameLabel')}
          placeholder={t('legalNamePlaceholder')}
          value={draft.company.legal_name}
          onChange={(event) => update('company', { legal_name: event.target.value })}
          onBlur={() => touch('legal_name')}
          error={legalNameError}
          helperText={legalNameError ? t('legalNameError') : ''}
          autoComplete="organization"
          inputProps={{ 'aria-describedby': 'kyb-legal-name-why' }}
        />
      </KybField>
    </FieldStack>
  );
};

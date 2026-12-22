import React from 'react';

import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { PeopleField } from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import { intlLocaleOf } from '../../../../../i18n/locale.js';

import { KybCountrySelect } from '../shared/KybCountrySelect.component';
import { KybGrid, KybWhy } from '../shared/KybElements.component';
import { localize, taxIdProblem, formatTaxId, filled, INFORMAL_LEGAL_FORM } from '../kyb-wizard.helpers';

export const countryNameOf = (countryCode, locale = 'en') => {
  if (!countryCode) {
    return '';
  }

  try {
    return new Intl.DisplayNames([intlLocaleOf(locale)], { type: 'region' }).of(countryCode) || countryCode;
  } catch (error) {
    return countryCode;
  }
};

/** The countries Veripass verifies today, as a sentence reads them ("Colombia and the United States"). */
const verifiedCountriesOf = (packs, locale) => {
  const names = (packs || []).map((item) => countryNameOf(item.country_code, locale)).filter(Boolean);

  try {
    return new Intl.ListFormat([intlLocaleOf(locale)], { style: 'long', type: 'conjunction' }).format(names);
  } catch (error) {
    return names.join(', ');
  }
};

export const KybCompanyStep = ({ draft, update, pack, packs, locale, t, showErrors, touched, touch, look }) => {
  const { colors } = look;
  const countryCode = draft.location.country_code;
  const countryName = countryNameOf(countryCode, locale);
  const taxIdType = pack?.tax_id?.type || t('taxIdLabelFallback');
  const taxIdLabel = localize(pack?.tax_id?.label, locale) || t('taxIdLabelFallback');
  const allowsInformal = (pack?.legal_forms || []).some((form) => form.code === INFORMAL_LEGAL_FORM);
  const isInformal = draft.activity.legal_form === INFORMAL_LEGAL_FORM;
  const isUnsupported = Boolean(countryCode) && !pack;
  const verifiedCountries = verifiedCountriesOf(packs, locale);

  const legalNameError = (showErrors || touched.has('legal_name')) && !filled(draft.company.legal_name);
  const taxIssue = taxIdProblem(countryCode, draft.company.tax_id);
  const isTaxIdOptional = taxIssue === 'tax_id_missing' && (isInformal || allowsInformal || !showErrors);
  const showTaxIssue = (showErrors || touched.has('tax_id')) && taxIssue && !isTaxIdOptional;
  const taxErrorText = !showTaxIssue
    ? ''
    : taxIssue === 'tax_id_prefix'
      ? t('taxIdErrorPrefix')
      : taxIssue === 'tax_id_check_digit'
        ? t('taxIdErrorCheckDigit', { type: taxIdType })
        : taxIssue === 'tax_id_missing'
          ? `${t('checks').tax_id_missing}.`
          : t('taxIdErrorFormat', { type: taxIdType, placeholder: pack?.tax_id?.placeholder || '' });

  return (
    <>
      <KybGrid>
        <KybCountrySelect
          id="kyb-country"
          label={t('countryOfRegistrationLabel')}
          value={countryCode}
          locale={locale}
          look={look}
          onChange={(code) => update('location', { country_code: code })}
        />
        <PeopleField
          id="kyb-tax-id"
          label={taxIdLabel}
          placeholder={pack?.tax_id?.placeholder || ''}
          value={draft.company.tax_id}
          error={taxErrorText}
          colors={colors}
          onChange={(event) => update('company', { tax_id: event.target.value.replace(/[^0-9A-Za-z.\- ]/g, '') })}
          onBlur={() => {
            touch('tax_id');
            if (draft.company.tax_id && !taxIdProblem(countryCode, draft.company.tax_id)) {
              update('company', { tax_id: formatTaxId(countryCode, draft.company.tax_id) });
            }
          }}
          inputProps={{ autoComplete: 'off', spellCheck: false }}
        />
      </KybGrid>

      <PeopleField
        id="kyb-legal-name"
        label={t('legalNameLabel')}
        placeholder={t('legalNamePlaceholder')}
        value={draft.company.legal_name}
        error={legalNameError ? t('legalNameError') : ''}
        colors={colors}
        onChange={(event) => update('company', { legal_name: event.target.value })}
        onBlur={() => touch('legal_name')}
        autoComplete="organization"
      />

      {isUnsupported ? (
        <AccessNotice tone="warn">
          {verifiedCountries
            ? t('unsupportedCountryNotice', { country: countryName, countries: verifiedCountries })
            : t('unsupportedCountryNoticePlain', { country: countryName })}
        </AccessNotice>
      ) : (
        <KybWhy colors={colors}>{t('companyWhy')}</KybWhy>
      )}

      {allowsInformal && !filled(draft.company.tax_id) && (
        <AccessNotice tone="info">{t('taxIdInformalNotice', { type: taxIdType })}</AccessNotice>
      )}
    </>
  );
};

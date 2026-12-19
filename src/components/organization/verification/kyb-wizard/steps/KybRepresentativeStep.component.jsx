import React from 'react';
import { Box } from '@mui/material';

import { SecurityHint } from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { PeopleField } from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import { KybBlock, KybGrid } from '../shared/KybElements.component';
import { KybSelect } from '../shared/KybSelect.component';
import {
  filled,
  isDocumentNumberValid,
  documentTypesFor,
  ROLE_OPTIONS,
  FUNDS_ORIGIN_OPTIONS,
  volumeOptionsFor,
} from '../kyb-wizard.helpers';

/** The type of document and its number: the pair the representative and each owner share. */
export const KybPersonDocument = ({ value, onChange, countryCode, t, look, errors, onBlur, idPrefix }) => {
  const typeOptions = documentTypesFor(countryCode).map((option) => ({ code: option.code, label: t(option.copyKey) }));

  return (
    <>
      <KybSelect
        id={`${idPrefix}-document-type`}
        label={t('documentTypeLabel')}
        options={typeOptions}
        value={value.document_type}
        onChange={(code) => onChange({ document_type: code })}
        onBlur={() => onBlur('document_type')}
        error={errors.document_type ? t('documentTypeError') : ''}
        look={look}
      />
      <PeopleField
        id={`${idPrefix}-document-number`}
        label={t('documentNumberLabel')}
        placeholder={t('documentNumberPlaceholder')}
        value={value.document_number}
        error={errors.document_number ? t('documentNumberError') : ''}
        colors={look.colors}
        onChange={(event) => onChange({ document_number: event.target.value.replace(/[\s.]/g, '') })}
        onBlur={() => onBlur('document_number')}
        autoComplete="off"
      />
    </>
  );
};

export const KybRepresentativeStep = ({ draft, update, pack, locale, t, showErrors, touched, touch, look }) => {
  const { colors } = look;
  const representative = draft.representative;
  const shows = (key) => showErrors || touched.has(`representative.${key}`);
  const touchField = (key) => touch(`representative.${key}`);
  const set = (patch) => update('representative', patch);
  const roleOptions = ROLE_OPTIONS.map((copyKey) => ({ code: t(copyKey), label: t(copyKey) }));
  const fundsOptions = FUNDS_ORIGIN_OPTIONS.map((option) => ({ code: option.code, label: t(option.copyKey) }));
  const volumeOptions = volumeOptionsFor({ currency: pack?.currency_code || 'USD', locale, t });

  const errors = {
    first_name: shows('first_name') && !filled(representative.first_name),
    last_name: shows('last_name') && !filled(representative.last_name),
    document_type: shows('document_type') && !filled(representative.document_type),
    document_number: shows('document_number') && !isDocumentNumberValid(representative.document_number),
    role: shows('role') && !filled(representative.role),
    funds_origin: shows('funds_origin') && !filled(representative.funds_origin),
    monthly_volume: shows('monthly_volume') && !filled(representative.monthly_volume),
  };

  return (
    <>
      <KybGrid>
        <PeopleField
          id="kyb-representative-first-name"
          label={t('firstNameLabel')}
          value={representative.first_name}
          error={errors.first_name ? t('nameError') : ''}
          colors={colors}
          onChange={(event) => set({ first_name: event.target.value })}
          onBlur={() => touchField('first_name')}
          autoComplete="given-name"
        />
        <PeopleField
          id="kyb-representative-last-name"
          label={t('lastNameLabel')}
          value={representative.last_name}
          error={errors.last_name ? t('nameError') : ''}
          colors={colors}
          onChange={(event) => set({ last_name: event.target.value })}
          onBlur={() => touchField('last_name')}
          autoComplete="family-name"
        />
      </KybGrid>

      <KybGrid>
        <KybPersonDocument
          idPrefix="kyb-representative"
          value={representative}
          onChange={set}
          countryCode={draft.location.country_code}
          t={t}
          look={look}
          errors={errors}
          onBlur={touchField}
        />
      </KybGrid>

      <KybGrid>
        <KybSelect
          id="kyb-representative-role"
          label={t('roleLabel')}
          options={roleOptions}
          value={representative.role}
          onChange={(role) => set({ role })}
          onBlur={() => touchField('role')}
          error={errors.role ? t('roleError') : ''}
          freeSolo
          look={look}
        />
      </KybGrid>

      <KybBlock as="section" colors={colors} sx={{ padding: '14px' }} aria-labelledby="kyb-declarations-title">
        <Box
          component="h2"
          id="kyb-declarations-title"
          sx={{
            margin: 0,
            fontSize: 12,
            lineHeight: '16px',
            fontWeight: 600,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            color: colors.soft,
          }}
        >
          {t('declarationsTitle')}
        </Box>
        <KybGrid>
          <KybSelect
            id="kyb-funds-origin"
            label={t('fundsOriginLabel')}
            options={fundsOptions}
            value={representative.funds_origin}
            onChange={(code) => set({ funds_origin: code })}
            onBlur={() => touchField('funds_origin')}
            error={errors.funds_origin ? t('fundsOriginError') : ''}
            look={look}
          />
          <KybSelect
            id="kyb-monthly-volume"
            label={t('monthlyVolumeLabel')}
            options={volumeOptions}
            value={representative.monthly_volume}
            onChange={(code) => set({ monthly_volume: code })}
            onBlur={() => touchField('monthly_volume')}
            error={errors.monthly_volume ? t('monthlyVolumeError') : ''}
            look={look}
          />
        </KybGrid>
        <SecurityHint colors={colors}>{t('declarationsWhy')}</SecurityHint>
      </KybBlock>
    </>
  );
};

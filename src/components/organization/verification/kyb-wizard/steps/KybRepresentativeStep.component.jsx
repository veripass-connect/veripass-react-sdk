import React from 'react';
import { TextField } from '@mui/material';
import { KybField } from '../shared/KybField.component';
import { KybSelect } from '../shared/KybSelect.component';
import { FieldStack, FieldRow, SectionLabel } from '../kyb-wizard.styles';
import {
  filled,
  isDocumentNumberValid,
  documentTypesFor,
  ROLE_OPTIONS,
  FUNDS_ORIGIN_OPTIONS,
  volumeOptionsFor,
} from '../kyb-wizard.helpers';

/** The ID type + number pair shared by the representative and each owner. */
export const KybPersonDocument = ({ value, onChange, countryCode, t, size, errors, onBlur, idPrefix }) => {
  const typeOptions = documentTypesFor(countryCode).map((option) => ({ code: option.code, label: t(option.copyKey) }));

  return (
    <FieldRow>
      <KybSelect
        id={`${idPrefix}-document-type`}
        label={t('documentTypeLabel')}
        placeholder={t('documentTypePlaceholder')}
        options={typeOptions}
        value={value.document_type}
        onChange={(code) => onChange({ document_type: code })}
        onBlur={() => onBlur('document_type')}
        error={errors.document_type}
        helperText={errors.document_type ? t('documentTypeError') : ''}
        size={size}
      />
      <TextField
        size={size}
        label={t('documentNumberLabel')}
        value={value.document_number}
        onChange={(event) => onChange({ document_number: event.target.value.replace(/[\s.]/g, '') })}
        onBlur={() => onBlur('document_number')}
        error={errors.document_number}
        helperText={errors.document_number ? t('documentNumberError') : ''}
        autoComplete="off"
      />
    </FieldRow>
  );
};

export const KybRepresentativeStep = ({ draft, update, pack, locale, t, showErrors, touched, touch, size }) => {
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
    <FieldStack>
      <KybField why={t('representativeWhy')}>
        <FieldRow>
          <TextField
            size={size}
            label={t('firstNameLabel')}
            value={representative.first_name}
            onChange={(event) => set({ first_name: event.target.value })}
            onBlur={() => touchField('first_name')}
            error={errors.first_name}
            helperText={errors.first_name ? t('nameError') : ''}
            autoComplete="given-name"
          />
          <TextField
            size={size}
            label={t('lastNameLabel')}
            value={representative.last_name}
            onChange={(event) => set({ last_name: event.target.value })}
            onBlur={() => touchField('last_name')}
            error={errors.last_name}
            helperText={errors.last_name ? t('nameError') : ''}
            autoComplete="family-name"
          />
        </FieldRow>
      </KybField>

      <KybPersonDocument
        idPrefix="kyb-representative"
        value={representative}
        onChange={set}
        countryCode={draft.location.country_code}
        t={t}
        size={size}
        errors={errors}
        onBlur={touchField}
      />

      <KybSelect
        id="kyb-representative-role"
        label={t('roleLabel')}
        placeholder={t('rolePlaceholder')}
        options={roleOptions}
        value={representative.role}
        onChange={(role) => set({ role })}
        onBlur={() => touchField('role')}
        error={errors.role}
        helperText={errors.role ? t('roleError') : ''}
        freeSolo
        size={size}
      />

      <SectionLabel>{t('declarationsTitle')}</SectionLabel>
      <KybField why={t('declarationsWhy')}>
        <FieldStack style={{ gap: 16 }}>
          <KybSelect
            id="kyb-funds-origin"
            label={t('fundsOriginLabel')}
            placeholder={t('fundsOriginPlaceholder')}
            options={fundsOptions}
            value={representative.funds_origin}
            onChange={(code) => set({ funds_origin: code })}
            onBlur={() => touchField('funds_origin')}
            error={errors.funds_origin}
            helperText={errors.funds_origin ? t('fundsOriginError') : ''}
            size={size}
          />
          <KybSelect
            id="kyb-monthly-volume"
            label={t('monthlyVolumeLabel')}
            placeholder={t('monthlyVolumePlaceholder')}
            options={volumeOptions}
            value={representative.monthly_volume}
            onChange={(code) => set({ monthly_volume: code })}
            onBlur={() => touchField('monthly_volume')}
            error={errors.monthly_volume}
            helperText={errors.monthly_volume ? t('monthlyVolumeError') : ''}
            size={size}
          />
        </FieldStack>
      </KybField>
    </FieldStack>
  );
};

import React from 'react';
import { TextField, InputAdornment } from '@mui/material';
import { LanguageOutlined, MailOutlineOutlined } from '@mui/icons-material';
import { PhoneCountrySelector } from '@link-loom/react-sdk';
import { KybField } from '../shared/KybField.component';
import { FieldStack, FieldRow, SectionLabel, SelectorFrame } from '../kyb-wizard.styles';
import { filled, isWebsiteValid, isEmailValid } from '../kyb-wizard.helpers';

export const KybLocationStep = ({ draft, update, t, showErrors, touched, touch, size }) => {
  const location = draft.location;
  const address = location.address;
  const shows = (key) => showErrors || touched.has(key);
  const updateAddress = (patch) => update('location', { address: { ...address, ...patch } });

  const line1Error = shows('line1') && !filled(address.line1);
  const cityError = shows('city') && !filled(address.city);
  const websiteError = shows('website') && !isWebsiteValid(location.website);
  const emailError = shows('email') && !isEmailValid(location.email);
  const contactError = showErrors && !filled(location.website) && !filled(location.phone?.phone_number);

  return (
    <FieldStack>
      <KybField why={t('addressLine1Why')} help={t('addressLine1Help')}>
        <TextField
          fullWidth
          size={size}
          label={t('addressLine1Label')}
          placeholder={t('addressLine1Placeholder')}
          value={address.line1}
          onChange={(event) => updateAddress({ line1: event.target.value })}
          onBlur={() => touch('line1')}
          error={line1Error}
          helperText={line1Error ? t('addressLine1Error') : ''}
          autoComplete="address-line1"
        />
      </KybField>

      <TextField
        fullWidth
        size={size}
        label={t('addressLine2Label')}
        value={address.line2}
        onChange={(event) => updateAddress({ line2: event.target.value })}
        autoComplete="address-line2"
      />

      <FieldRow $columns="1.2fr 1fr 0.8fr">
        <TextField
          size={size}
          label={t('cityLabel')}
          value={address.city}
          onChange={(event) => updateAddress({ city: event.target.value })}
          onBlur={() => touch('city')}
          error={cityError}
          helperText={cityError ? t('cityError') : ''}
          autoComplete="address-level2"
        />
        <TextField
          size={size}
          label={t('regionLabel')}
          value={address.region}
          onChange={(event) => updateAddress({ region: event.target.value })}
          autoComplete="address-level1"
        />
        <TextField
          size={size}
          label={t('postalCodeLabel')}
          value={address.postal_code}
          onChange={(event) => updateAddress({ postal_code: event.target.value })}
          autoComplete="postal-code"
        />
      </FieldRow>

      <SectionLabel>{t('phoneLabel')}</SectionLabel>
      <KybField why={t('phoneWhy')}>
        <SelectorFrame>
          <PhoneCountrySelector
            label={t('phoneLabel')}
            value={location.phone || undefined}
            onPhoneChange={(event) => update('location', { phone: event })}
            ui={{ inputSize: size }}
          />
        </SelectorFrame>
        {contactError && (
          <p role="alert" style={{ margin: '6px 14px 0', fontSize: '0.75rem', color: '#d32f2f' }}>
            {t('contactError')}
          </p>
        )}
      </KybField>

      <KybField help={t('websiteHelp')}>
        <TextField
          fullWidth
          size={size}
          label={t('websiteLabel')}
          placeholder={t('websitePlaceholder')}
          value={location.website}
          onChange={(event) => update('location', { website: event.target.value })}
          onBlur={() => touch('website')}
          error={websiteError}
          helperText={websiteError ? t('websiteError') : ''}
          autoComplete="url"
          inputProps={{ inputMode: 'url' }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <LanguageOutlined fontSize="small" />
              </InputAdornment>
            ),
          }}
        />
      </KybField>

      <TextField
        fullWidth
        size={size}
        label={t('emailLabel')}
        placeholder={t('emailPlaceholder')}
        value={location.email}
        onChange={(event) => update('location', { email: event.target.value })}
        onBlur={() => touch('email')}
        error={emailError}
        helperText={emailError ? t('emailError') : ''}
        autoComplete="email"
        inputProps={{ inputMode: 'email' }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <MailOutlineOutlined fontSize="small" />
            </InputAdornment>
          ),
        }}
      />
    </FieldStack>
  );
};

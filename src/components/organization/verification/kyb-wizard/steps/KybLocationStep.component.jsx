import React, { useState } from 'react';

import { PeopleField } from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';
import { phoneOfText } from '@components/user/user-management/manager/user-manager-flow';
import { phoneTextOf } from '@components/user/user-management/shared/people-flow';

import { KybCountrySelect } from '../shared/KybCountrySelect.component';
import { KybGrid, KybWhy } from '../shared/KybElements.component';
import { filled, isEmailValid, isWebsiteValid } from '../kyb-wizard.helpers';

export const KybLocationStep = ({ draft, update, locale, t, showErrors, touched, touch, look }) => {
  const { colors } = look;
  const location = draft.location;
  const address = location.address;
  const [phoneText, setPhoneText] = useState(() => phoneTextOf(location.phone));
  // The email is not asked any more; a stored one that is wrong still has to be fixable.
  const [hasEmailToFix] = useState(() => filled(location.email) && !isEmailValid(location.email));
  const shows = (key) => showErrors || touched.has(key);
  const updateAddress = (patch) => update('location', { address: { ...address, ...patch } });

  const line1Error = shows('line1') && !filled(address.line1);
  const cityError = shows('city') && !filled(address.city);
  const websiteError = shows('website') && !isWebsiteValid(location.website);
  const contactError = showErrors && !filled(location.website) && !filled(location.phone?.phone_number);

  return (
    <>
      <KybGrid>
        <KybCountrySelect
          id="kyb-location-country"
          label={t('countryLabel')}
          value={location.country_code}
          locale={locale}
          look={look}
          onChange={(code) => update('location', { country_code: code })}
        />
        <PeopleField
          id="kyb-city"
          label={t('cityLabel')}
          value={address.city}
          error={cityError ? t('cityError') : ''}
          colors={colors}
          onChange={(event) => updateAddress({ city: event.target.value })}
          onBlur={() => touch('city')}
          autoComplete="address-level2"
        />
      </KybGrid>

      <PeopleField
        id="kyb-address"
        label={t('addressLine1Label')}
        placeholder={t('addressLine1Placeholder')}
        value={address.line1}
        error={line1Error ? t('addressLine1Error') : ''}
        colors={colors}
        onChange={(event) => updateAddress({ line1: event.target.value })}
        onBlur={() => touch('line1')}
        autoComplete="address-line1"
      />

      <KybGrid>
        <PeopleField
          id="kyb-address-more"
          label={t('addressLine2Label')}
          value={address.line2}
          colors={colors}
          onChange={(event) => updateAddress({ line2: event.target.value })}
          autoComplete="address-line2"
        />
        <PeopleField
          id="kyb-region"
          label={t('regionLabel')}
          value={address.region}
          colors={colors}
          onChange={(event) => updateAddress({ region: event.target.value })}
          autoComplete="address-level1"
        />
      </KybGrid>

      <KybGrid>
        <PeopleField
          id="kyb-phone"
          label={t('phoneLabel')}
          placeholder={t('phonePlaceholder')}
          value={phoneText}
          colors={colors}
          onChange={(event) => {
            setPhoneText(event.target.value);
            update('location', { phone: phoneOfText(event.target.value, location.phone) });
          }}
          autoComplete="tel"
          inputProps={{ inputMode: 'tel' }}
        />
        <PeopleField
          id="kyb-website"
          label={t('websiteLabel')}
          placeholder={t('websitePlaceholder')}
          value={location.website}
          error={contactError ? t('contactError') : websiteError ? t('websiteError') : ''}
          colors={colors}
          onChange={(event) => update('location', { website: event.target.value })}
          onBlur={() => touch('website')}
          autoComplete="url"
          inputProps={{ inputMode: 'url' }}
        />
      </KybGrid>

      {hasEmailToFix && (
        <PeopleField
          id="kyb-email"
          type="email"
          label={t('emailLabel')}
          value={location.email}
          error={isEmailValid(location.email) ? '' : t('emailError')}
          colors={colors}
          onChange={(event) => update('location', { email: event.target.value })}
          autoComplete="email"
        />
      )}

      <KybWhy colors={colors}>{t('locationWhy')}</KybWhy>
    </>
  );
};

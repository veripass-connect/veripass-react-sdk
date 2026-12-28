import React, { useState, useEffect } from 'react';
import { VeripassLayout } from '@components/shared/layouts/VeripassLayout';

import { UserInformationService } from '@services';
import { TextField, FormHelperText, Button } from '@mui/material';
import { CountrySelector } from '@link-loom/react-sdk';
import dayjs from 'dayjs';

async function emitEvent({ action, payload, error, eventHandler }) {
  if (eventHandler) {
    eventHandler({ action, namespace: 'veripass', payload, error });
  }
}

async function updateEntity({ payload, Service, apiKey, environment = 'production' }) {
  const entityService = new Service({ apiKey, settings: { environment } });
  const entityResponse = await entityService.update(payload);

  if (!entityResponse || !entityResponse.result) {
    console.error(entityResponse);
    return null;
  }

  return entityResponse;
}

const initialState = {
  principal_nationality: '',
  birthdate: '',
  residence: {
    address_line_1: '',
    address_line_2: '',
    city: '',
    region: '',
    postal_code: '',
    country: '',
    country_code: '',
  },
};

export const VeripassQuickUserKyc = ({
  ui,
  entity,
  onEvent,
  setIsOpen,
  isPopupContext = false,
  environment = 'production',
  apiKey = '',
}) => {
  // Models
  const [userData, setUserData] = useState(entity || { information: initialState });

  // UI States
  const [isMinor, setIsMinor] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showHeader, setShowHeader] = useState(true);

  // Validate if the user is a minor based on birthdate
  useEffect(() => {
    if (userData.birthdate) {
      const age = dayjs().diff(userData.birthdate, 'year');
      setIsMinor(age < 18);
    }
  }, [userData.birthdate]);

  const handleDataChange = (field, value) => {
    setUserData((prevData) => ({
      ...prevData,
      information: {
        ...prevData.information,
        [field]: value,
      },
    }));
  };

  const handleAddressChange = (field, value) => {
    setUserData((prevData) => ({
      ...prevData,
      information: {
        ...prevData.information,
        residence: {
          ...(prevData.information?.residence || {}),
          [field]: value,
        },
      },
    }));
  };

  const handleSubmit = async (event) => {
    try {
      event.preventDefault();
      setIsLoading(true);

      var updatedEntity = userData?.information || {};
      updatedEntity.id = userData.id;

      const entityResponse = await updateEntity({ payload: updatedEntity, Service: UserInformationService, environment, apiKey });

      setIsLoading(false);

      if (!entityResponse || !entityResponse.success) {
        emitEvent({ action: 'veripass-quick-user-kyc::error', error: entityResponse, eventHandler: onEvent });
        return null;
      }

      // Update parent states
      emitEvent({ action: 'veripass-quick-user-kyc::updated', payload: entityResponse, eventHandler: onEvent });
    } catch (error) {
      console.error(error);
      setIsLoading(false);

      emitEvent({ action: 'veripass-quick-user-kyc::error', error, eventHandler: onEvent });
    }
  };

  useEffect(() => {
    if (ui?.showHeader !== undefined || ui?.showHeader !== null) {
      setShowHeader(ui?.showHeader);
    }
  }, [ui]);

  // Update form data with the provided entity on load
  useEffect(() => {
    if (entity) {
      if (!entity.information) {
        entity.information = initialState;
      }

      setUserData(entity);
    }
  }, [entity]);

  return (
    <VeripassLayout isPopupContext={isPopupContext}>
      <section className="veripass-mb-0">
        {showHeader && (
          <header className="veripass-row">
            <article className="veripass-col-12">
              <h4 className="header-title">{ui?.title || 'User quick KYC'}</h4>
              <p className="sub-header">
                {ui?.subtitle ||
                  "Quickly provide the user's nationality, date of birth, and residential address to complete the KYC process."}
              </p>
            </article>
          </header>
        )}

        <section>
          <form
            onSubmit={(event) => event.preventDefault()}
            autoComplete="off"
            name={`veripass-user-kyc-${Math.random().toString(36).slice(2, 10)}`}
          >
            <article className="veripass-row veripass-g-3">
              {/* Nationality */}
              <section className="veripass-col-12 veripass-col-md-6">
                <CountrySelector
                  label="Nationality"
                  value={userData?.information?.principal_nationality}
                  onChange={(event) => handleDataChange('principal_nationality', event)}
                />
                <FormHelperText>Country associated with the user's nationality.</FormHelperText>
              </section>
              {/* Birthdate */}
              <section className="veripass-col-12 veripass-col-md-6">
                <TextField
                  label="Date of Birth"
                  type="date"
                  name="vp-dob"
                  value={userData?.information?.birthdate}
                  onChange={(event) => handleDataChange('birthdate', event.target.value)}
                  fullWidth
                  required
                  InputLabelProps={{ shrink: true }}
                  autoComplete="off"
                  inputProps={{ autoComplete: 'off' }}
                />
                <FormHelperText>Date used to verify the user's age.</FormHelperText>
              </section>
              {/* Address field principal */}
              <section className="veripass-col-12 veripass-col-md-6">
                <TextField
                  label="Residence Address"
                  name="vp-addr1"
                  value={userData?.information?.residence?.address_line_1}
                  onChange={(event) => handleAddressChange('address_line_1', event.target.value)}
                  fullWidth
                  required
                  autoComplete="off"
                  inputProps={{ autoComplete: 'off' }}
                />
                <FormHelperText>Primary address where the user lives.</FormHelperText>
              </section>
              {/* Address field 2 */}
              <section className="veripass-col-12 veripass-col-md-6">
                <TextField
                  label="Residence Address 2"
                  name="vp-addr2"
                  value={userData?.information?.residence?.address_line_2}
                  onChange={(event) => handleAddressChange('address_line_2', event.target.value)}
                  fullWidth
                  autoComplete="off"
                  inputProps={{ autoComplete: 'off' }}
                />
                <FormHelperText>Additional address details (e.g., apartment or suite).</FormHelperText>
              </section>
              {/* City */}
              <section className="veripass-col-12 veripass-col-md-6">
                <TextField
                  label="Residence city"
                  name="vp-city"
                  value={userData?.information?.residence?.city}
                  onChange={(event) => handleAddressChange('city', event.target.value)}
                  fullWidth
                  required
                  autoComplete="off"
                  inputProps={{ autoComplete: 'off' }}
                />
                <FormHelperText>City where the user currently resides.</FormHelperText>
              </section>
              {/* State/Province */}
              <section className="veripass-col-12 veripass-col-md-6">
                <TextField
                  label="Residence State/Province"
                  name="vp-region"
                  value={userData?.information?.residence?.region}
                  onChange={(event) => handleAddressChange('region', event.target.value)}
                  fullWidth
                  required
                  autoComplete="off"
                  inputProps={{ autoComplete: 'off' }}
                />
                <FormHelperText>State or province of the user's residence.</FormHelperText>
              </section>
              {/* Postal Code */}
              <section className="veripass-col-12 veripass-col-md-6">
                <TextField
                  label="Residence postal code"
                  name="vp-postal"
                  value={userData?.information?.residence?.postal_code}
                  onChange={(event) => handleAddressChange('postal_code', event.target.value)}
                  fullWidth
                  required
                  autoComplete="off"
                  inputProps={{ autoComplete: 'off' }}
                />
                <FormHelperText>Postal code for the residence address.</FormHelperText>
              </section>
              {/* Country of Residence */}
              <section className="veripass-col-12 veripass-col-md-6">
                <CountrySelector
                  label="Country of Residence"
                  value={userData?.information?.residence?.country}
                  onChange={(event) => handleAddressChange('country', event)}
                />
                <FormHelperText>Country where the user resides.</FormHelperText>
              </section>
            </article>

            {/* Submit button */}
            <footer className="veripass-d-flex veripass-justify-content-end veripass-mt-3">
              <Button
                type="button"
                variant="contained"
                size="large"
                onClick={handleSubmit}
                disabled={!entity || isLoading}
                sx={{
                  textTransform: 'none',
                  fontWeight: 600,
                  fontSize: '0.9375rem',
                  py: 1.1,
                  px: 3,
                  borderRadius: '0.75rem',
                  boxShadow: 'none',
                  color: 'var(--veripass-ui-accent-fg, #ffffff)',
                  backgroundColor: !entity ? 'var(--veripass-ui-border-strong, #cbd5e1)' : 'var(--veripass-ui-accent, #344898)',
                  '&:hover': {
                    backgroundColor: !entity ? 'var(--veripass-ui-border-strong, #cbd5e1)' : 'var(--veripass-ui-accent, #2a3a7d)',
                    boxShadow: '0 8px 24px rgba(52, 72, 152, 0.18)',
                  },
                  '&.Mui-disabled': {
                    color: '#ffffff',
                    backgroundColor: 'var(--veripass-ui-border-strong, #cbd5e1)',
                  },
                }}
              >
                {isLoading ? 'Saving...' : 'Next'}
              </Button>
            </footer>
          </form>
        </section>
      </section>
    </VeripassLayout>
  );
};

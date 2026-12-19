import React, { useEffect, useState, useCallback, useMemo } from 'react';

import { VeripassLayout } from '@components/shared/layouts/VeripassLayout';

import { TextField, FormHelperText, Button, InputAdornment } from '@mui/material';
import { NationalIdentificationSelector, PhoneCountrySelector } from '@link-loom/react-sdk';
import { OrganizationManagementService } from '@services';

async function emitEvent({ action, payload, error, eventHandler }) {
  if (eventHandler) {
    eventHandler({ action, namespace: 'veripass', payload, error });
  }
}

async function createEntity({ Service, payload, apiKey, environment = 'production' }) {
  const entityService = new Service({ apiKey, settings: { environment } });
  const entityResponse = await entityService.create(payload);

  if (!entityResponse || !entityResponse.result) {
    console.error(entityResponse);
    return null;
  }

  return entityResponse;
}

const initialState = {
  primary_national_id: {
    type: '',
    identification: '',
    issuing_country: {
      iso_code: '',
      country_name: '',
    },
  },
  primary_email_address: '',
  display_name: '',
  primary_phone_number: {
    country: {
      iso_code: '',
      dial_code: '',
      name: '',
    },
    international_phone_number: '',
    phone_number: '',
  },
  first_name: '',
  last_name: '',
  profile_ui_settings: {},
  password: '',
};

export const VeripassOrganizationQuickStandardCreate = ({
  ui = { showHeader: false },
  entity,
  onEvent,
  setIsOpen,
  isPopupContext = false,
  environment = 'production',
  apiKey = '',
}) => {
  // Models
  const [organizationProfileData, setOrganizationProfileData] = useState(initialState);

  // UI States
  const [isLoading, setIsLoading] = useState(false);

  // Memos
  const inputLabelShrink = useMemo(() => ({ shrink: true }), []);
  const slugAdornment = useMemo(() => <InputAdornment position="start">@</InputAdornment>, []);
  const slugInputProps = useMemo(() => ({ startAdornment: slugAdornment }), [slugAdornment]);

  // Callbacks
  const handleDataChange = useCallback((fieldPath, value) => {
    setOrganizationProfileData((previousData) => {
      const keys = fieldPath.split('.');
      keys.reduce((currentLevel, currentKey, index) => {
        currentLevel[currentKey] = index === keys.length - 1 ? value : currentLevel[currentKey] || {};
        return currentLevel[currentKey];
      }, previousData);
      return { ...previousData };
    });
  }, []);

  const handlePhoneChange = useCallback(
    (payload) => {
      handleDataChange('primary_phone_number', payload);
    },
    [handleDataChange],
  );

  const resetForm = () => {
    setOrganizationProfileData(initialState);
  };

  const handleSubmit = async (event) => {
    try {
      if (event) {
        event.preventDefault();
      }
      setIsLoading(true);

      const organization = {
        profile: organizationProfileData,
      };
      const response = await createEntity({ payload: organization, Service: OrganizationManagementService, environment, apiKey });

      // Update parent states
      setIsLoading(false);

      emitEvent({ action: 'veripass-organization-quick-standard::created', payload: response, eventHandler: onEvent });

      if (setIsOpen) {
        setIsOpen(false);
      }
    } catch (error) {
      console.error(error);

      setIsLoading(false);
      emitEvent({ action: 'veripass-organization-quick-standard::error', error, eventHandler: onEvent });

      if (setIsOpen) {
        setIsOpen(false);
      }
    }
  };

  return (
    <VeripassLayout isPopupContext={isPopupContext}>
      <section className="veripass-mb-0">
        {ui?.showHeader === true && (
          <header className="veripass-row veripass-mb-4">
            <article className="veripass-col-12">
              <h4 className="header-title">{ui?.title || 'Create organization'}</h4>
              <p className="sub-header">
                {ui?.subtitle || "To get started, fill out some basic information about new organization."}
              </p>
            </article>
          </header>
        )}

        <section>
          <form onSubmit={(event) => event.preventDefault()}>
            {/* Display name, Slug */}
            <article className="veripass-row">
              <section className="veripass-mb-3 veripass-col-12 veripass-col-md-6">
                <TextField
                  className="veripass-w-100"
                  type="text"
                  id="name-input"
                  label="Display name"
                  value={organizationProfileData.display_name}
                  placeholder=""
                  helperText="This is the app name"
                  required
                  onChange={(event) => {
                    handleDataChange('display_name', event.target.value);
                  }}
                  autoComplete="off"
                />
              </section>
              <section className="veripass-mb-3 veripass-col-12 veripass-col-md-6">
                <TextField
                  className="veripass-w-100"
                  type="text"
                  id="slug-input"
                  label="Slug"
                  InputProps={slugInputProps}
                  InputLabelProps={inputLabelShrink}
                  placeholder=""
                  helperText="This is a unique app slug"
                  required
                  onChange={(event) => {
                    handleDataChange('slug', event.target.value);
                  }}
                  autoComplete="off"
                />
              </section>
            </article>

            {/* National identification */}
            <article className="veripass-row">
              <section className="veripass-mb-3 veripass-col-12 veripass-col-md-12">
                <NationalIdentificationSelector
                  label="National identification number"
                  defaultDocumentType="Passport"
                  onChange={(event) => {
                    handleDataChange('primary_national_id', event);
                  }}
                />
                <FormHelperText>Please write the primary legal national id.</FormHelperText>
              </section>
            </article>

            {/* Email, Phone */}
            <article className="veripass-row">
              <section className="veripass-mb-3 veripass-col-12 veripass-col-md-6">
                <TextField
                  className="veripass-w-100"
                  type="email"
                  id="email-input"
                  label="Primary email address"
                  value={organizationProfileData.primary_email_address}
                  placeholder="jhondoe@domain.com"
                  helperText="This is the email most used by user"
                  required
                  onChange={(event) => {
                    handleDataChange('primary_email_address', event.target.value);
                  }}
                  autoComplete="veripass-email"
                />
              </section>
              <section className="veripass-mb-3 veripass-col-12 veripass-col-md-6">
                <PhoneCountrySelector
                  label="Phone number"
                  onPhoneChange={handlePhoneChange}
                  disabled={false}
                  variant="outlined"
                />
                <FormHelperText>Principal phone number and or used with WhatsApp</FormHelperText>
              </section>
            </article>

            <footer className="veripass-row">
              <section className="veripass-mb-0 veripass-h-25 veripass-d-flex veripass-justify-content-end veripass-align-items-end">
                <Button
                  type="button"
                  variant="contained"
                  className="veripass-my-2"
                  onClick={handleSubmit}
                  disabled={!organizationProfileData?.primary_national_id?.identification}
                  sx={{
                    backgroundColor: '#323a46',
                    borderColor: '#323a46',
                    '&:hover': {
                      backgroundColor: '#404651',
                      borderColor: '#404651',
                    },
                  }}
                >
                  {isLoading ? 'Saving...' : 'Next'}
                </Button>
              </section>
            </footer>
          </form>
        </section>
      </section>
    </VeripassLayout>
  );
};

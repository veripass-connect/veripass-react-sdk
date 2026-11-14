import React, { useEffect, useMemo, useState } from 'react';
import { Button } from '@mui/material';
import { action } from '@storybook/addon-actions';
import { VeripassKybWizard } from '@components/organization/verification/kyb-wizard/VeripassKybWizard.component';
import { VERIFICATION_EVENTS } from '@components/organization/verification/kyb-wizard/kyb-wizard.helpers';
import {
  createMockKybServices,
  MOCK_SIGNED_IN_USER_US,
  MOCK_SIGNED_IN_USER_CO,
  MOCK_CASE_CO_INFORMAL_SKIPPED,
  MOCK_CASE_US_ALMOST_VERIFIED,
} from './_mocks/mock-kyb-services';
import { KYB_COPY_ES } from './_mocks/kyb-copy-es';

export default {
  title: 'Organization/Verification/VeripassKybWizard',
  component: VeripassKybWizard,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 1040, margin: '0 auto', padding: '24px 0', background: '#f8fafc' }}>
        <Story />
      </div>
    ),
  ],
};

const THEME = { brandPrimary: '#3A2E4F', brandPrimaryForeground: '#ffffff' };

/** Logs the two window events the host listens to. */
const useWindowEvents = () => {
  useEffect(() => {
    const onSubmitted = (event) => action(VERIFICATION_EVENTS.submitted)(event.detail);
    const onDecided = (event) => action(VERIFICATION_EVENTS.decided)(event.detail);
    window.addEventListener(VERIFICATION_EVENTS.submitted, onSubmitted);
    window.addEventListener(VERIFICATION_EVENTS.decided, onDecided);

    return () => {
      window.removeEventListener(VERIFICATION_EVENTS.submitted, onSubmitted);
      window.removeEventListener(VERIFICATION_EVENTS.decided, onDecided);
    };
  }, []);
};

const WizardStory = ({ initialCase, failLoad, ...props }) => {
  useWindowEvents();
  const services = useMemo(
    () => createMockKybServices({ initialCase, failLoad, log: action('service') }),
    [initialCase, failLoad],
  );

  return (
    <VeripassKybWizard
      organizationId="org-demo"
      services={services}
      onEvent={action('onEvent')}
      ui={{ theme: THEME }}
      {...props}
    />
  );
};

/** A new US business from the first step: the country comes from the host (VCA knows the currency). */
export const UnitedStatesFromScratch = {
  render: () => <WizardStory user={MOCK_SIGNED_IN_USER_US} defaultCountryCode="US" />,
};

/** The country is not known yet: the first step asks for it before the tax id. */
export const CountryNotKnownYet = {
  render: () => <WizardStory user={MOCK_SIGNED_IN_USER_US} />,
};

/** A Colombian business, in Spanish, as VCA shows it. */
export const ColombiaInSpanish = {
  render: () => (
    <WizardStory user={MOCK_SIGNED_IN_USER_CO} defaultCountryCode="CO" locale="es" ui={{ theme: THEME, copy: KYB_COPY_ES }} />
  ),
};

/** An informal Colombian business that skipped owners and documents: it resumes at the review as "registered, not verified". */
export const ColombiaInformalSkippedDocuments = {
  render: () => <WizardStory initialCase={MOCK_CASE_CO_INFORMAL_SKIPPED} locale="es" ui={{ theme: THEME, copy: KYB_COPY_ES }} />,
};

/** A US company one document away from verified: upload the IRS letter and send. */
export const UnitedStatesOneDocumentAway = {
  render: () => <WizardStory initialCase={MOCK_CASE_US_ALMOST_VERIFIED} initialStep="documents" />,
};

/** Dialog mode, as the VCA welcome opens it. */
export const DialogMode = {
  render: () => {
    const DialogStory = () => {
      const [open, setOpen] = useState(true);
      useWindowEvents();
      const services = useMemo(() => createMockKybServices({ log: action('service') }), []);

      return (
        <>
          <Button
            variant="contained"
            onClick={() => setOpen(true)}
            sx={{ textTransform: 'none', backgroundColor: THEME.brandPrimary }}
          >
            Verificar mi empresa
          </Button>
          <VeripassKybWizard
            mode="dialog"
            open={open}
            onClose={() => setOpen(false)}
            organizationId="org-demo"
            services={services}
            user={MOCK_SIGNED_IN_USER_CO}
            defaultCountryCode="CO"
            locale="es"
            onEvent={action('onEvent')}
            ui={{ theme: THEME, copy: KYB_COPY_ES }}
          />
        </>
      );
    };

    return <DialogStory />;
  },
};

/** Compact page (no step rail), for narrow host layouts. */
export const CompactPage = {
  render: () => <WizardStory user={MOCK_SIGNED_IN_USER_US} defaultCountryCode="US" ui={{ theme: THEME, compact: true }} />,
};

export const LoadError = {
  render: () => <WizardStory failLoad />,
};

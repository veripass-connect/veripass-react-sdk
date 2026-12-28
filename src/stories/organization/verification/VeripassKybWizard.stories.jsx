import React, { useEffect, useMemo, useState } from 'react';
import { Button } from '@mui/material';
import { action } from '@storybook/addon-actions';
import { expect, fireEvent, userEvent, waitFor, within } from '@storybook/test';
import { VeripassKybWizard } from '@components/organization/verification/kyb-wizard/VeripassKybWizard.component';
import { VERIFICATION_EVENTS } from '@components/organization/verification/kyb-wizard/kyb-wizard.helpers';
import {
  createMockKybServices,
  MOCK_SIGNED_IN_USER_US,
  MOCK_SIGNED_IN_USER_CO,
  MOCK_CASE_CO_INFORMAL_SKIPPED,
  MOCK_CASE_CO_WITHOUT_ADDRESS,
  MOCK_CASE_US_ALMOST_VERIFIED,
  MOCK_CASE_US_OWNERS_OVER,
} from './_mocks/mock-kyb-services';

export default {
  title: 'Organization/Verification/VeripassKybWizard',
  component: VeripassKybWizard,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 1040, margin: '0 auto', padding: '24px 0', background: 'var(--veripass-ui-bg-page, #f8fafc)' }}>
        <Story />
      </div>
    ),
  ],
};

const THEME = { brandPrimary: '#3A2E4F', brandPrimaryForeground: '#ffffff' };
const SLOW = { timeout: 6000 };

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

/** The actions under a step: the banner has a "Review" of its own, so the two are asked apart. */
const footOf = (canvasElement) => within(canvasElement.querySelector('footer'));

/** A new US business from the first step: the country comes from the host (VCA knows the currency). */
export const UnitedStatesFromScratch = {
  render: () => <WizardStory user={MOCK_SIGNED_IN_USER_US} defaultCountryCode="US" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'Tell us about your company' })).toBeVisible();
    await expect(canvas.getByText('Step 1 of 7')).toBeVisible();
    await expect(within(canvas.getByRole('navigation', { name: 'Verification steps' })).getAllByRole('button')).toHaveLength(7);
    await expect(canvas.getByRole('button', { name: 'Your company: Pending' })).toHaveAttribute('aria-current', 'step');
    await expect(canvas.queryByRole('button', { name: "I'll do it later" })).toBeNull();
    await expect(canvas.queryByRole('button', { name: 'Back' })).toBeNull();

    await userEvent.click(canvas.getByRole('button', { name: 'Continue' }));
    await expect(await canvas.findByText('Write the name as it appears on the registration.')).toBeVisible();
    await expect(canvas.getByText('The tax number of the company is missing.')).toBeVisible();
    await expect(canvas.getByRole('heading', { name: 'Tell us about your company' })).toBeVisible();
  },
};

/** The country is not known yet: the first step asks for it before the tax id. */
export const CountryNotKnownYet = {
  render: () => <WizardStory user={MOCK_SIGNED_IN_USER_US} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('combobox', { name: 'Country where it is registered' })).toHaveValue('');
    await expect(canvas.getByRole('textbox', { name: 'Tax number' })).toBeVisible();
  },
};

/** A Colombian business, in Spanish, as VCA shows it: an informal one goes on without a NIT. */
export const ColombiaInSpanish = {
  render: () => <WizardStory user={MOCK_SIGNED_IN_USER_CO} defaultCountryCode="CO" locale="es" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'Cuéntanos de tu empresa' })).toBeVisible();
    await expect(canvas.getByText('Paso 1 de 7')).toBeVisible();
    await expect(
      canvas.getByText('Un negocio informal puede dejar el NIT vacío y continuar. Queda registrado, sin verificar.'),
    ).toBeVisible();

    await userEvent.type(canvas.getByRole('textbox', { name: 'Nombre legal' }), 'Arepas Doña Rosa');
    await userEvent.click(canvas.getByRole('button', { name: 'Continuar' }));
    await expect(await canvas.findByRole('heading', { name: '¿Dónde está tu empresa?' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Dónde está: Pendiente' })).toHaveAttribute('aria-current', 'step');
    await expect(canvas.getByRole('button', { name: 'Atrás' })).toBeVisible();

    await userEvent.click(canvas.getByRole('button', { name: 'Continuar' }));
    await expect(await canvas.findByText('Escribe la calle y el número.')).toBeVisible();
    await expect(canvas.getByText('Escribe un teléfono o un sitio web: uno de los dos basta.')).toBeVisible();
  },
};

/** An informal Colombian business that left owners and documents for later: it resumes at the review as "registered, not verified". */
export const ColombiaInformalSkippedDocuments = {
  render: () => <WizardStory initialCase={MOCK_CASE_CO_INFORMAL_SKIPPED} locale="es" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'Revisa y envía' })).toBeVisible();
    await expect(canvas.getByRole('heading', { name: 'Tu empresa quedará registrada, sin verificar' })).toBeVisible();
    await expect(canvas.getByText('Una sociedad registrada')).toBeVisible();
    await expect(canvas.getByText('Lo dejaste para después')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Dueños: Después' })).toBeVisible();

    await userEvent.click(canvas.getByRole('button', { name: 'Enviar así' }));
    await expect(await canvas.findByRole('heading', { name: 'Verificando tu empresa' })).toBeVisible();
    await expect(await canvas.findByRole('heading', { name: 'Tu empresa está registrada' }, SLOW)).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Revisar: Listo' })).toBeVisible();
  },
};

/** A US company one document away from verified: upload the IRS letter and send. */
export const UnitedStatesOneDocumentAway = {
  render: () => <WizardStory initialCase={MOCK_CASE_US_ALMOST_VERIFIED} initialStep="documents" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'Upload the documents' })).toBeVisible();
    await expect(canvas.getAllByText('Uploaded')).toHaveLength(2);
    await expect(canvas.getByRole('button', { name: "I'll do it later" })).toBeVisible();

    await userEvent.click(footOf(canvasElement).getByRole('button', { name: 'Review' }));
    await expect(await canvas.findByText('This document is missing. Upload it or leave it for later.')).toBeVisible();

    const letter = new File(['irs'], 'irs-letter.pdf', { type: 'application/pdf' });
    fireEvent.change(canvasElement.querySelectorAll('li')[8].querySelector('input[type="file"]'), {
      target: { files: [letter] },
    });
    await waitFor(() => expect(canvas.getAllByText('Uploaded')).toHaveLength(3), SLOW);
    await expect(canvas.getByText('irs-letter.pdf')).toBeVisible();

    await userEvent.click(footOf(canvasElement).getByRole('button', { name: 'Review' }));
    await expect(await canvas.findByRole('heading', { name: 'Your company will be verified by Veripass' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Send to verify' }));
    await expect(await canvas.findByRole('heading', { name: 'Your company is verified' }, SLOW)).toBeVisible();
    await expect(canvas.getByText('Verified on')).toBeVisible();
    await expect(canvas.getByText('Northwind Analytics, LLC')).toBeVisible();
  },
};

/** Shares that pass the whole: the total says so and "Continue" waits, with its reason. */
export const OwnersOverTheTotal = {
  render: () => <WizardStory initialCase={MOCK_CASE_US_OWNERS_OVER} initialStep="owners" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'Who owns the company?' })).toBeVisible();
    await expect(canvas.getByText('They add up to 110 %')).toBeVisible();
    await expect(canvas.getByRole('alert')).toHaveTextContent('The total is over 100 %. Check the percentages to continue.');
    await expect(canvas.getByRole('button', { name: 'Continue' })).toHaveAttribute('aria-disabled', 'true');

    const share = canvas.getAllByRole('textbox', { name: 'Share' })[1];
    await userEvent.clear(share);
    await userEvent.type(share, '40');
    await expect(await canvas.findByText('They add up to 100 %')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Continue' })).not.toHaveAttribute('aria-disabled');
  },
};

/** Veripass sends it back: what to fix, each line with the step that fixes it. */
export const SomethingToFix = {
  render: () => <WizardStory initialCase={MOCK_CASE_CO_WITHOUT_ADDRESS} initialStep="review" locale="es" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'A tu empresa le faltan datos' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Enviar así' }));
    await expect(await canvas.findByRole('heading', { name: 'Faltan algunos detalles' }, SLOW)).toBeVisible();
    await expect(canvas.getByText('Faltan la dirección y la ciudad')).toBeVisible();

    await userEvent.click(canvas.getByRole('button', { name: 'Corregir' }));
    await expect(await canvas.findByRole('heading', { name: '¿Dónde está tu empresa?' })).toBeVisible();
  },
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
            ui={{ theme: THEME }}
          />
        </>
      );
    };

    return <DialogStory />;
  },
  play: async () => {
    const screen = within(document.body);
    const dialog = await screen.findByRole('dialog', { name: 'Verifica tu empresa' });

    const heading = await within(dialog).findByRole('heading', { name: 'Cuéntanos de tu empresa' });

    await waitFor(() => expect(heading).toBeVisible(), SLOW);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cerrar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull(), SLOW);
  },
};

/** Compact page (no banner: the steps stay as a thin track), for narrow host layouts. */
export const CompactPage = {
  render: () => <WizardStory user={MOCK_SIGNED_IN_USER_US} defaultCountryCode="US" ui={{ theme: THEME, compact: true }} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'Tell us about your company' })).toBeVisible();
    await expect(canvas.queryByRole('navigation', { name: 'Verification steps' })).toBeNull();
  },
};

/** On a phone the banner leaves: the steps are the track above the title and the fields stand one under another. */
export const OnAPhone = {
  render: () => (
    <div style={{ maxWidth: 375, margin: '0 auto' }}>
      <WizardStory initialCase={MOCK_CASE_CO_INFORMAL_SKIPPED} initialStep="location" locale="es" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: '¿Dónde está tu empresa?' })).toBeVisible();
    await expect(canvas.getByText('Paso 2 de 7')).toBeVisible();
    await expect(canvas.queryByRole('navigation', { name: 'Pasos de la verificación' })).toBeNull();
    await expect(canvas.getByRole('textbox', { name: 'Teléfono de la empresa' })).toHaveValue('+57 3001234567');
  },
};

export const LoadError = {
  render: () => <WizardStory failLoad />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: "We couldn't open your verification" })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Try again' })).toBeVisible();
  },
};

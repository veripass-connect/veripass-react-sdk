import React, { useMemo } from 'react';
import { expect, fn, userEvent, waitFor } from '@storybook/test';
import { VeripassOrganizationSecurity } from '@components/security/organization/VeripassOrganizationSecurity.component';
import { VeripassPersonOpenSessions } from '@components/security/organization/sessions/VeripassPersonOpenSessions.component';
import { ORGANIZATION_SECTIONS } from '@components/security/organization/shared/organization-security-flow';

import { securityServicesOf } from '../account/security-service.fixture';
import { click, dialogOf, pageOf, securityDecorator, typeInto } from '../account/security-story.helpers';
import { ORGANIZATION_ID, ORGANIZATION_NAME, organizationServicesOf } from './organization-security.fixture';

/** Mounts the panel over the organization of the story (`parameters.organization`). */
const Mounted = (args, { parameters }) => {
  const services = useMemo(
    () => ({
      ...securityServicesOf({ isProofFresh: parameters.organization?.isProofFresh !== false }),
      ...organizationServicesOf(parameters.organization),
    }),
    [parameters.organization],
  );

  return <VeripassOrganizationSecurity {...args} services={services} />;
};

const VIEWPORTS = {
  phone375: { name: '375 px', styles: { width: '375px', height: '780px' } },
  desktop1140: { name: '1140 px', styles: { width: '1140px', height: '860px' } },
};

/** The summary of a card stands once in full and once short for a narrow panel: only the one on screen counts. */
const shownOf = async (page, text) => {
  const found = await page.findAllByText(text);

  return found.filter((element) => element.getClientRects().length > 0);
};

/* The key useAuth keeps the session under: a story about nobody signed in starts without it. */
const SESSION_STORAGE_KEY = 'veripass::auth::user-data';

export default {
  title: 'Security/organization/VeripassOrganizationSecurity',
  component: VeripassOrganizationSecurity,
  parameters: { layout: 'fullscreen', viewport: { viewports: VIEWPORTS, defaultViewport: 'desktop1140' } },
  args: { locale: 'es', organizationId: ORGANIZATION_ID, organizationName: ORGANIZATION_NAME, onChanged: fn() },
  render: Mounted,
  decorators: [securityDecorator],
};

/* The panel */

export const Panel = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Seguridad de la organización' })).toBeVisible();
    await expect(await page.findByText(/^Cómo entran las personas de Acme Colombia/)).toBeVisible();
    await expect(await page.findByText('2 conectados: Microsoft Entra ID y Okta')).toBeVisible();
    await expect(await shownOf(page, /^1 probado y 1 pendiente/)).toHaveLength(1);
    await expect(await shownOf(page, /1 llave activa$/)).toHaveLength(1);
    await expect(await page.findByText('Opcional: cada persona decide si la activa')).toBeVisible();
    await expect(await shownOf(page, /^3 reglas, 1 apagada/)).toHaveLength(1);
    await expect(page.queryByRole('dialog')).toBeNull();
  },
};

export const PanelInEnglish = {
  args: { locale: 'en' },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Security of the organization' })).toBeVisible();
    await expect(await page.findByText('2 connected: Microsoft Entra ID and Okta')).toBeVisible();
    await expect(await shownOf(page, /^3 rules, 1 off/)).toHaveLength(1);
  },
};

export const Initial = {
  parameters: { organization: { state: 'empty' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('button', { name: 'Conectar un proveedor' })).toBeEnabled();
    await expect(await page.findByRole('button', { name: 'Agregar dominio' })).toBeEnabled();
    await expect(await page.findByRole('button', { name: 'Agregar regla' })).toBeEnabled();
    await expect(await page.findByText('Necesita un dominio probado')).toBeVisible();
    await expect(await page.findByRole('button', { name: 'Crear llave' })).toHaveAttribute('aria-disabled', 'true');
  },
};

export const ReadOnly = {
  parameters: { organization: { allowed: ['identity_providers.read', 'users.read'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText(/^Puedes ver esta configuración/)).toBeVisible();
    await click(page, 'Administrar: Reglas de acceso');
    await expect(await page.findByRole('button', { name: 'Abrir Solo desde la oficina' })).toHaveTextContent('Ver');
    await expect(await page.findByRole('switch', { name: 'Regla Solo desde la oficina encendida' })).toBeDisabled();
    await expect(await page.findByRole('button', { name: 'Agregar regla' })).toHaveAttribute('aria-disabled', 'true');
  },
};

export const Forbidden = {
  parameters: { organization: { allowed: [] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('No tienes permiso para ver la seguridad de esta organización.')).toBeVisible();
    await expect(page.queryByText('Proveedores de identidad')).toBeNull();
  },
};

export const Loading = {
  parameters: { organization: { neverAnswers: true } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Seguridad de la organización' })).toBeVisible();
    await expect(page.queryByText('Proveedores de identidad')).toBeNull();
  },
};

export const Failed = {
  parameters: { organization: { failing: ['access'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('No pudimos traer la configuración')).toBeVisible();
    await expect(await page.findByRole('button', { name: 'Intentar de nuevo' })).toBeEnabled();
  },
};

export const NoOrganization = {
  args: { organizationId: '', organizationName: '' },
  loaders: [() => window.localStorage.removeItem(SESSION_STORAGE_KEY)],
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('Elige una organización para ver su seguridad.')).toBeVisible();
    await expect(page.queryByText('Proveedores de identidad')).toBeNull();
  },
};

export const Phone = {
  parameters: { viewport: { defaultViewport: 'phone375' }, width: 375 },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Seguridad de la organización' })).toBeVisible();
    await expect(await page.findByRole('button', { name: 'Administrar: Proveedores de identidad' })).toBeEnabled();
  },
};

/* Identity providers */

export const ProductionConnectorKeepsItsFields = {
  args: { defaultOpen: ORGANIZATION_SECTIONS.providers },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Abrir Microsoft Entra ID');

    const dialog = await dialogOf(page, 'Microsoft Entra ID');

    await expect(await dialog.findByDisplayValue('Guardado y oculto')).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Guardar' })).toHaveAttribute('aria-disabled', 'true');

    const name = dialog.getByLabelText('Nombre');

    await userEvent.clear(name);
    await typeInto(name, 'Entra corporativo');
    await click(dialog, 'Guardar');
    await expect(await page.findByText('Proveedor guardado.')).toBeVisible();
    await expect(await page.findByText('Entra corporativo')).toBeVisible();
  },
};

export const NewConnectorAsksForWhatIsMissing = {
  parameters: { organization: { state: 'empty' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Conectar un proveedor');

    const dialog = await dialogOf(page, 'Conectar un proveedor');

    await typeInto(dialog.getByLabelText('Nombre'), 'Keycloak');
    await click(dialog, 'Conectar');
    await waitFor(() => expect(dialog.getAllByText('Completa este dato.').length).toBeGreaterThan(1));
    await expect(dialog.getByRole('tab', { name: 'Conexión' })).toHaveAttribute('aria-selected', 'true');
  },
};

export const NewConnectorSavedAsDraft = {
  parameters: { organization: { state: 'empty' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Conectar un proveedor');

    const dialog = await dialogOf(page, 'Conectar un proveedor');

    await typeInto(dialog.getByLabelText('Nombre'), 'Keycloak');
    await click(dialog, 'Guardar como borrador');
    await waitFor(() => expect(page.queryByRole('dialog')).toBeNull());
    await expect(await page.findByText('Borrador guardado. Todavía nadie entra con él.')).toBeVisible();
    await waitFor(async () =>
      expect((await shownOf(page, 'Ninguno conectado todavía. 1 en borrador')).length).toBeGreaterThan(0),
    );
    await click(page, 'Administrar: Proveedores de identidad');
    await expect(await page.findByText('Borrador')).toBeVisible();
  },
};

/* Domains */

export const DomainNotFoundYet = {
  args: { defaultOpen: ORGANIZATION_SECTIONS.domains },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Ver el registro');

    const dialog = await dialogOf(page, /acme-labs\.co/);

    await expect(await dialog.findByText('_veripass-challenge.acme-labs.co')).toBeVisible();
    await click(dialog, 'Comprobar ahora');
    await expect(await dialog.findByText(/^Todavía no vemos el registro/)).toBeVisible();
  },
};

/* Two-step verification */

export const TwoStepBecomesRequired = {
  args: { defaultOpen: ORGANIZATION_SECTIONS.twoStep },
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await userEvent.click(await page.findByRole('radio', { name: /^Obligatoria/ }));
    await click(page, 'Guardar');
    await waitFor(() => expect(args.onChanged).toHaveBeenCalledWith({ section: ORGANIZATION_SECTIONS.twoStep, change: 'saved' }));
  },
};

/* Access rules */

export const Rules = {
  args: { defaultOpen: ORGANIZATION_SECTIONS.rules },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText(/^Niega al entrar, fuera de la red 203\.0\.113\.0\/24/)).toBeVisible();
    await expect(await page.findByText(/^Pide verificar al entrar, fuera de lunes a viernes, de 07:00 a 19:00/)).toBeVisible();
    await expect(await page.findByRole('switch', { name: 'Regla Dispositivos nuevos encendida' })).not.toBeChecked();
    await expect(await page.findByText('Hasta 50 reglas. Si varias aplican, decide la más estricta.')).toBeVisible();
  },
};

export const RuleThatWouldLockOut = {
  args: { defaultOpen: ORGANIZATION_SECTIONS.rules },
  parameters: { organization: { locksOut: true } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Abrir Solo desde la oficina');

    const dialog = await dialogOf(page, 'Solo desde la oficina');

    await userEvent.click(await dialog.findByRole('switch'));
    await click(dialog, 'Guardar');
    await expect(await dialog.findByText(/^Esta regla te dejaría fuera ahora mismo/)).toBeVisible();
  },
};

export const NewRuleNeedsACondition = {
  args: { defaultOpen: ORGANIZATION_SECTIONS.rules },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Agregar regla');

    const dialog = await dialogOf(page, 'Agregar una regla');

    await typeInto(dialog.getByLabelText('Nombre'), 'Sin condiciones');
    await click(dialog, 'Guardar');
    await expect(dialog.getByRole('tab', { name: 'Cuándo aplica' })).toHaveAttribute('aria-selected', 'true');
    await expect(
      await dialog.findByText('Agrega al menos una condición: una regla sin condiciones aplicaría siempre.'),
    ).toBeVisible();
  },
};

export const ChangeAsksToConfirmItIsYou = {
  args: { defaultOpen: ORGANIZATION_SECTIONS.rules },
  parameters: { organization: { isProofFresh: false } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await userEvent.click(await page.findByRole('switch', { name: 'Regla Dispositivos nuevos encendida' }));

    const proof = await dialogOf(page, 'Confirma que eres tú');

    await expect(await proof.findByText(/la seguridad de la organización/)).toBeVisible();
  },
};

/* Who is inside: the open sessions of the members */

export const OpenSessions = {
  args: { defaultOpen: ORGANIZATION_SECTIONS.sessions },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('12 sesiones de 9 personas')).toBeVisible();
    await expect(await page.findByText('Mostrando 6 de 9 personas')).toBeVisible();
    await expect(await page.findByRole('button', { name: 'Ver las sesiones de Laura Rojas' })).toBeEnabled();
    await expect(await page.findByText('Tú')).toBeVisible();

    await click(page, 'Ver más');
    await expect(await page.findByText('9 personas. No hay más')).toBeVisible();
  },
};

export const OpenSessionsClosedRow = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText(/^12 sesiones de 9 personas\. La más antigua se abrió/)).toBeVisible();
  },
};

export const SessionsSearchFindsNobody = {
  args: { defaultOpen: ORGANIZATION_SECTIONS.sessions },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await typeInto(await page.findByRole('textbox', { name: 'Buscar por nombre o correo' }), 'zuluaga');
    await expect(await page.findByText('Nadie coincide')).toBeVisible();
    await click(page, 'Quitar la búsqueda');
    await expect(await page.findByText('12 sesiones de 9 personas')).toBeVisible();
  },
};

export const OnlyYouHaveASession = {
  args: { defaultOpen: ORGANIZATION_SECTIONS.sessions },
  parameters: { organization: { sessionPeople: 'onlyMe' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('Solo tú tienes la organización abierta en este momento')).toBeVisible();
  },
};

export const SessionsWithoutPermission = {
  parameters: { organization: { allowed: ['identity_providers.read'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('Hace falta el permiso de ver las cuentas de los miembros')).toBeVisible();
  },
};

export const SessionsFailed = {
  args: { defaultOpen: ORGANIZATION_SECTIONS.sessions },
  parameters: { organization: { failing: ['sessions'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('No pudimos traer las sesiones')).toBeVisible();
    await expect(await page.findByRole('button', { name: 'Intentar de nuevo' })).toBeEnabled();
  },
};

export const SessionsOfAPerson = {
  args: { defaultOpen: ORGANIZATION_SECTIONS.sessions },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Ver las sesiones de Diego Mora');

    const dialog = await dialogOf(page, 'Sesiones de Diego Mora');

    await expect(await dialog.findByText('Chrome en Windows')).toBeVisible();
    await expect(await dialog.findByText(/España\. Último uso .* con contraseña y aplicación autenticadora/)).toBeVisible();

    await click(dialog, 'Cerrar la sesión en Firefox en Linux');
    await expect(
      await dialog.findByText('Esa sesión se cerró. Diego tendrá que entrar de nuevo en ese dispositivo.'),
    ).toBeVisible();
    await waitFor(() => expect(dialog.queryByText('Firefox en Linux')).toBeNull());
  },
};

export const CloseEverySessionOfAPerson = {
  args: { defaultOpen: ORGANIZATION_SECTIONS.sessions },
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Ver las sesiones de Diego Mora');
    await click(await dialogOf(page, 'Sesiones de Diego Mora'), 'Cerrar todas');

    const confirm = await dialogOf(page, 'Cerrar las sesiones de Diego Mora');

    await expect(await confirm.findByText(/Se cierran 3 sesiones en Acme Colombia/)).toBeVisible();
    await click(confirm, 'Cerrar todas');

    await expect(
      await page.findByText('Se cerraron las 3 sesiones de Diego Mora. Tendrá que entrar de nuevo en cada dispositivo.'),
    ).toBeVisible();
    await expect(await page.findByText('9 sesiones de 8 personas')).toBeVisible();
    await waitFor(() =>
      expect(args.onChanged).toHaveBeenCalledWith({ section: ORGANIZATION_SECTIONS.sessions, change: 'closed' }),
    );
  },
};

export const YourOwnSessions = {
  args: { defaultOpen: ORGANIZATION_SECTIONS.sessions },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Ver las sesiones de Laura Rojas');

    const dialog = await dialogOf(page, 'Tus sesiones');

    await expect(await dialog.findByText('Tu sesión')).toBeVisible();
    await expect(await dialog.findByRole('button', { name: 'Cerrar la sesión en Chrome en macOS' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await expect(await dialog.findByRole('button', { name: 'Cerrar las demás' })).toBeEnabled();
  },
};

export const SessionsReadOnly = {
  args: { defaultOpen: ORGANIZATION_SECTIONS.sessions },
  parameters: { organization: { allowed: ['identity_providers.read', 'users.read'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Ver las sesiones de Diego Mora');

    const dialog = await dialogOf(page, 'Sesiones de Diego Mora');

    await expect(await dialog.findByText(/Puedes ver las sesiones pero no cerrarlas/)).toBeVisible();
    await expect(await dialog.findByRole('button', { name: 'Cerrar la sesión en Chrome en Windows' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  },
};

export const SessionCouldNotBeClosed = {
  args: { defaultOpen: ORGANIZATION_SECTIONS.sessions },
  parameters: { organization: { failing: ['closeSession'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Ver las sesiones de Diego Mora');

    const dialog = await dialogOf(page, 'Sesiones de Diego Mora');

    await click(dialog, 'Cerrar la sesión en Chrome en Windows');
    await expect(await dialog.findByText('No pudimos cerrar esa sesión: sigue abierta. Inténtalo de nuevo.')).toBeVisible();
  },
};

export const SessionsOfAPersonFailed = {
  args: { defaultOpen: ORGANIZATION_SECTIONS.sessions },
  parameters: { organization: { failing: ['personSessions'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Ver las sesiones de Diego Mora');

    const dialog = await dialogOf(page, 'Sesiones de Diego Mora');

    await expect(await dialog.findByText('No pudimos traer sus sesiones')).toBeVisible();
  },
};

export const OpenSessionsOnAPhone = {
  args: { defaultOpen: ORGANIZATION_SECTIONS.sessions },
  parameters: { viewport: { defaultViewport: 'phone375' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('button', { name: 'Ver las sesiones de Diego Mora' })).toBeEnabled();
  },
};

/* The sessions of one person, for the screen of their account: the host draws the row. */

const DIEGO = Object.freeze({ id: 'user-diego', name: 'Diego Mora', email: 'diego.mora@acme.example' });

const PersonSessions = (args, { parameters }) => {
  const services = useMemo(
    () => ({ ...securityServicesOf({ isProofFresh: true }), ...organizationServicesOf(parameters.organization) }),
    [parameters.organization],
  );

  return (
    <div style={{ padding: 24 }}>
      <VeripassPersonOpenSessions {...args} person={DIEGO} services={services}>
        {({ title, summary, open, reason, see }) => (
          <div>
            <h3>{title}</h3>
            <p>{summary}</p>
            <button type="button" onClick={open} disabled={Boolean(reason)}>
              {see}
            </button>
          </div>
        )}
      </VeripassPersonOpenSessions>
    </div>
  );
};

export const PersonOpenSessions = {
  render: PersonSessions,
  args: { onClosed: fn() },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Sesiones abiertas en Acme Colombia' })).toBeVisible();
    await expect(await page.findByText(/^3 sesiones\. La más reciente, /)).toBeVisible();
    await click(page, 'Ver');
    await expect(await (await dialogOf(page, 'Sesiones de Diego Mora')).findByText('Chrome en Windows')).toBeVisible();
  },
};

export const PersonOpenSessionsFailed = {
  render: PersonSessions,
  parameters: { organization: { failing: ['personSessions'] } },
  play: async ({ canvasElement }) => {
    await expect(await pageOf(canvasElement).findByText('No pudimos cargar esto. Inténtalo de nuevo.')).toBeVisible();
  },
};

import React from 'react';
import { expect, fn, userEvent, waitFor, within } from '@storybook/test';
import { VeripassOrganizationCreateDialog } from '@components/organization/OrganizationCreate/VeripassOrganizationCreateDialog.component';
import { ORGANIZATION_EVENTS } from '@components/organization/shared/organization-context.events';
import { MockApiDecorator, MockAuthProvider, captureOrganizationEvent } from './_mocks/mock-veripass-api.jsx';

/* Every value is made up. */
const ORGANIZATION = {
  id: 'org-new',
  identity: 'acme-identity',
  profile: { display_name: 'Acme Logística', slug: 'acme-logistica' },
};
const SESSION = { identity: 'usr-1', token: 'story-token', memberships: { active: { organization_id: 'org-new' }, items: [] } };
const SETTLE = { timeout: 5000 };

const slugRoute = (reply) => ({ method: 'get', match: '/organization/management/slug-available', reply });
const free = ({ url }) => {
  const slug = new URL(url, 'http://story.local').searchParams.get('search');

  return { body: { success: true, result: { slug, is_valid: true, is_available: true, suggestion: null } } };
};
const taken = {
  body: {
    success: true,
    result: { slug: 'acme-logistica', is_valid: true, is_available: false, suggestion: 'acme-logistica-co' },
  },
};
const created = { method: 'post', match: '/organization/management', reply: { body: { success: true, result: ORGANIZATION } } };
const switched = { method: 'post', match: '/security/auth/switch-context', reply: { body: { success: true, result: SESSION } } };
const provisioned = {
  method: 'post',
  match: '/tenancy/provisioning',
  reply: ({ body }) => ({ body: { success: true, result: { organization: ORGANIZATION, application: body.application } } }),
};
const refused = (status, message) => ({
  method: 'post',
  match: '/organization/management',
  reply: { status, body: { success: false, status, message } },
});
const routesOf = (...routes) => [slugRoute(free), ...routes];

const Mounted = (args, { parameters }) => (
  <MockAuthProvider
    user={{ id: 'usr-1', identity: 'usr-1' }}
    login={args.login}
    isAdmin={Boolean(parameters.isAdmin)}
    setAdminContext={args.setAdminContext}
  >
    <VeripassOrganizationCreateDialog open {...args} />
  </MockAuthProvider>
);

export default {
  title: 'Organization/create/VeripassOrganizationCreateDialog',
  component: VeripassOrganizationCreateDialog,
  parameters: { layout: 'fullscreen', mockApi: { routes: routesOf(created, switched), calls: [] } },
  args: { locale: 'es', onClose: fn(), onCreated: fn(), onError: fn(), login: fn(async () => {}), setAdminContext: fn() },
  render: Mounted,
  decorators: [MockApiDecorator],
};

const page = () => within(document.body);

/** The dialog once it finished fading in. */
const dialogOf = async (name = 'Crear una organización') => {
  const dialog = await page().findByRole('dialog', { name });

  await waitFor(() => expect(dialog).toBeVisible(), SETTLE);

  return within(dialog);
};

const typeName = async (dialog, name = 'Acme Logística', label = 'Nombre de la organización') => {
  await userEvent.type(await dialog.findByLabelText(label), name, { delay: 10 });
};

const click = async (dialog, name) => {
  const button = await dialog.findByRole('button', { name });

  await waitFor(() => expect(button).not.toHaveAttribute('aria-disabled', 'true'), SETTLE);
  await userEvent.click(button);
};

/** The name and "Crear organización", up to the organization, ready. */
const createIt = async (dialog) => {
  await typeName(dialog);
  await click(dialog, 'Crear organización');
  await expect(await dialog.findByRole('heading', { name: 'Acme Logística está lista' }, SETTLE)).toBeVisible();
};

/* Its name */

export const NameOfTheOrganization = {
  play: async () => {
    const dialog = await dialogOf();
    const steps = within(dialog.getByRole('navigation', { name: 'Pasos para crear la organización' }));

    await expect(dialog.getByRole('heading', { name: '¿Cómo se llama tu organización?' })).toBeVisible();
    await expect(steps.getByText('Tu organización').closest('li')).toHaveTextContent('Pendiente');
    await expect(dialog.queryByText(/^Paso 1/)).toBeNull();

    const submit = dialog.getByRole('button', { name: 'Crear organización' });

    await expect(submit).toHaveAttribute('aria-disabled', 'true');
    await expect(submit).toHaveAttribute('title', 'Escribe el nombre de la organización.');
    await typeName(dialog);
    await expect(dialog.getByLabelText('Identificador')).toHaveValue('acme-logistica');
    await expect(await dialog.findByText('acme-logistica está disponible', {}, SETTLE)).toBeVisible();
    await waitFor(() => expect(submit).not.toHaveAttribute('aria-disabled', 'true'));
  },
};

export const IdentifierInUse = {
  parameters: { mockApi: { routes: [slugRoute(taken)], calls: [] } },
  play: async () => {
    const dialog = await dialogOf();

    await typeName(dialog);
    await expect(
      await dialog.findByText('Ese identificador ya está en uso. Prueba con acme-logistica-co.', {}, SETTLE),
    ).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Crear organización' })).toHaveAttribute('aria-disabled', 'true');
  },
};

export const CancelCloses = {
  play: async ({ args }) => {
    const dialog = await dialogOf();

    await click(dialog, 'Cancelar');
    await expect(args.onClose).toHaveBeenCalled();
    await expect(args.onCreated).not.toHaveBeenCalled();
  },
};

/** Nothing typed yet: Escape closes, as any dialog does. */
export const EscapeClosesWhenEmpty = {
  play: async ({ args }) => {
    await dialogOf();

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(args.onClose).toHaveBeenCalled(), SETTLE);
  },
};

/** Something typed: Escape keeps the dialog and what was written; only "Cancelar" leaves. */
export const EscapeKeepsWhatWasTyped = {
  play: async ({ args }) => {
    const dialog = await dialogOf();

    await typeName(dialog);
    await userEvent.keyboard('{Escape}');

    await expect(args.onClose).not.toHaveBeenCalled();
    await expect(page().getByRole('dialog', { name: 'Crear una organización' })).toBeVisible();
    await expect(dialog.getByLabelText('Nombre de la organización')).toHaveValue('Acme Logística');

    await click(dialog, 'Cancelar');
    await expect(args.onClose).toHaveBeenCalled();
  },
};

/* Creating it */

const enteredCalls = [];

export const CreatesAndGoesIn = {
  parameters: { mockApi: { routes: routesOf(created, switched), calls: enteredCalls } },
  play: async ({ args }) => {
    const dialog = await dialogOf();
    const events = captureOrganizationEvent(ORGANIZATION_EVENTS.created);

    await createIt(dialog);
    await expect(dialog.getByText('Ya entraste a ella y eres quien la administra.')).toBeVisible();
    await expect(dialog.getByText('Administras')).toBeVisible();
    await expect(dialog.queryByRole('button', { name: 'Invitar personas' })).toBeNull();
    await expect(args.onCreated).not.toHaveBeenCalled();
    await expect(args.login).not.toHaveBeenCalled();

    await click(dialog, 'Entrar a Acme Logística');
    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
    await expect(args.login).toHaveBeenCalledWith({ user: SESSION });
    await expect(args.onCreated).toHaveBeenCalledWith({ organization: ORGANIZATION, session: SESSION });
    await expect(events.received).toHaveLength(1);
    await expect(
      enteredCalls.find((call) => call.method === 'post' && call.url.includes('/organization/management')).body,
    ).toEqual({ profile: { display_name: 'Acme Logística', slug: 'acme-logistica' } });
    events.stop();
  },
};

export const InEnglish = {
  args: { locale: 'en' },
  play: async ({ args }) => {
    const dialog = await dialogOf('Create an organization');
    const events = captureOrganizationEvent(ORGANIZATION_EVENTS.created);

    await expect(dialog.getByRole('heading', { name: 'What is your organization called?' })).toBeVisible();
    await typeName(dialog, 'Acme Logística', 'Name of the organization');
    await click(dialog, 'Create organization');
    await expect(await dialog.findByRole('heading', { name: 'Acme Logística is ready' }, SETTLE)).toBeVisible();
    await click(dialog, 'Enter Acme Logística');
    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
    events.stop();
  },
};

export const WhileItIsCreated = {
  parameters: {
    mockApi: { routes: routesOf({ ...created, reply: () => new Promise(() => {}) }), calls: [] },
  },
  play: async () => {
    const dialog = await dialogOf();

    await typeName(dialog);
    await click(dialog, 'Crear organización');
    await expect(await dialog.findByRole('heading', { name: 'Creando Acme Logística' })).toBeVisible();
    await expect(dialog.getByText('Creando la organización')).toBeVisible();
    await expect(dialog.getByText('Conectándola con Veripass')).toBeVisible();
    await expect(dialog.queryByRole('button', { name: 'Cerrar' })).toBeNull();
  },
};

export const InvitePeopleAfterwards = {
  args: { onInvitePeople: fn() },
  play: async ({ args }) => {
    const dialog = await dialogOf();
    const events = captureOrganizationEvent(ORGANIZATION_EVENTS.created);

    await createIt(dialog);
    await click(dialog, 'Invitar personas');
    await waitFor(() => expect(args.onInvitePeople).toHaveBeenCalledWith({ organization: ORGANIZATION }));
    await expect(args.onCreated).toHaveBeenCalled();
    await expect(args.onClose).toHaveBeenCalled();
    events.stop();
  },
};

export const ClosingWhenReadyGoesIn = {
  play: async ({ args }) => {
    const dialog = await dialogOf();
    const events = captureOrganizationEvent(ORGANIZATION_EVENTS.created);

    await createIt(dialog);
    await click(dialog, 'Cerrar');
    await waitFor(() => expect(args.onCreated).toHaveBeenCalledWith({ organization: ORGANIZATION, session: SESSION }));
    await expect(args.onClose).toHaveBeenCalled();
    events.stop();
  },
};

/* A first application */

const applicationCalls = [];

export const WithAFirstApplication = {
  args: { mode: 'developer' },
  parameters: { mockApi: { routes: routesOf(provisioned, switched), calls: applicationCalls } },
  play: async ({ args }) => {
    const dialog = await dialogOf();
    const events = captureOrganizationEvent(ORGANIZATION_EVENTS.created);

    await expect(dialog.getByText('Paso 1 de 2')).toBeVisible();
    await typeName(dialog);
    await click(dialog, 'Continuar');
    await expect(await dialog.findByRole('heading', { name: '¿Vas a conectar una aplicación?' })).toBeVisible();
    await expect(dialog.getByText('Paso 2 de 2')).toBeVisible();

    const submit = dialog.getByRole('button', { name: 'Crear organización' });

    await expect(submit).toHaveAttribute('title', 'Escribe el nombre de la aplicación.');
    await userEvent.type(dialog.getByLabelText('Nombre de la aplicación'), 'Portal de clientes', { delay: 10 });
    await expect(dialog.getByLabelText('Identificador')).toHaveValue('portal-de-clientes');
    await click(dialog, 'Crear organización');
    await expect(await dialog.findByRole('heading', { name: 'Acme Logística está lista' }, SETTLE)).toBeVisible();
    await expect(applicationCalls.find((call) => call.url.includes('/tenancy/provisioning')).body).toEqual({
      organization: { display_name: 'Acme Logística', slug: 'acme-logistica', description: '' },
      application: { name: 'Portal de clientes', slug: 'portal-de-clientes' },
      admin: { id: 'usr-1' },
    });
    await click(dialog, 'Entrar a Acme Logística');
    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
    events.stop();
  },
};

const plainCalls = [];

export const WithoutAnApplication = {
  args: { mode: 'developer' },
  parameters: { mockApi: { routes: routesOf(created, switched), calls: plainCalls } },
  play: async () => {
    const dialog = await dialogOf();

    await typeName(dialog);
    await click(dialog, 'Continuar');
    await userEvent.click(await dialog.findByRole('switch', { name: /Crear mi primera aplicación/ }));
    await waitFor(() => expect(dialog.queryByLabelText('Nombre de la aplicación')).toBeNull());
    await click(dialog, 'Atrás');
    await expect(await dialog.findByLabelText('Nombre de la organización')).toHaveValue('Acme Logística');
    await click(dialog, 'Continuar');
    await click(dialog, 'Crear organización');
    await expect(await dialog.findByRole('heading', { name: 'Acme Logística está lista' }, SETTLE)).toBeVisible();
    await expect(plainCalls.some((call) => call.url.includes('/tenancy/provisioning'))).toBe(false);
  },
};

/* When it cannot be created */

let attempts = 0;

export const FailsAndTriesAgain = {
  parameters: {
    mockApi: {
      calls: [],
      routes: routesOf(
        {
          ...created,
          reply: () => {
            attempts += 1;

            return attempts === 1
              ? { status: 500, body: { success: false, status: 500, message: 'Story failure' } }
              : { body: { success: true, result: ORGANIZATION } };
          },
        },
        switched,
      ),
    },
  },
  play: async ({ args }) => {
    attempts = 0;

    const dialog = await dialogOf();

    await typeName(dialog);
    await click(dialog, 'Crear organización');
    await expect(await dialog.findByRole('heading', { name: 'No pudimos crear la organización' }, SETTLE)).toBeVisible();
    await expect(dialog.getByText('No se creó nada. Revisa tu conexión e inténtalo de nuevo.')).toBeVisible();
    await expect(dialog.getByRole('alert')).toHaveTextContent('El servicio respondió con un error.');
    await expect(args.onError).toHaveBeenCalled();
    await click(dialog, 'Atrás');
    await expect(await dialog.findByLabelText('Nombre de la organización')).toHaveValue('Acme Logística');
    await click(dialog, 'Crear organización');
    await expect(await dialog.findByRole('heading', { name: 'Acme Logística está lista' }, SETTLE)).toBeVisible();
  },
};

export const ProductDoesNotAdmitIt = {
  parameters: { mockApi: { routes: routesOf(refused(403, 'Not enabled')), calls: [] } },
  play: async ({ args }) => {
    const dialog = await dialogOf();

    await typeName(dialog);
    await click(dialog, 'Crear organización');
    await expect(await dialog.findByRole('alert', {}, SETTLE)).toHaveTextContent('Este producto no admite crear organizaciones.');
    await expect(dialog.queryByRole('button', { name: 'Reintentar' })).toBeNull();
    await userEvent.click(dialog.getAllByRole('button', { name: 'Cerrar' }).at(-1));
    await expect(args.onClose).toHaveBeenCalled();
  },
};

export const IdentifierTakenMeanwhile = {
  parameters: { mockApi: { routes: routesOf(refused(409, 'Taken')), calls: [] } },
  play: async () => {
    const dialog = await dialogOf();

    await typeName(dialog);
    await click(dialog, 'Crear organización');
    await expect(await dialog.findByText('Ese identificador ya está en uso.', {}, SETTLE)).toBeVisible();
    await expect(dialog.getByRole('heading', { name: '¿Cómo se llama tu organización?' })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Crear organización' })).toHaveAttribute('aria-disabled', 'true');
  },
};

export const CreatedButNotEntered = {
  parameters: {
    mockApi: {
      calls: [],
      routes: routesOf(created, { ...switched, reply: { status: 500, body: { success: false, status: 500 } } }),
    },
  },
  play: async ({ args }) => {
    const dialog = await dialogOf();
    const events = captureOrganizationEvent(ORGANIZATION_EVENTS.created);

    await createIt(dialog);
    await expect(dialog.getByText('Eres quien la administra. Inicia sesión de nuevo para entrar.')).toBeVisible();
    await expect(dialog.queryByRole('button', { name: 'Entrar a Acme Logística' })).toBeNull();
    await userEvent.click(dialog.getAllByRole('button', { name: 'Cerrar' }).at(-1));
    await waitFor(() => expect(args.onCreated).toHaveBeenCalledWith({ organization: ORGANIZATION, session: null }));
    await expect(args.login).not.toHaveBeenCalled();
    events.stop();
  },
};

/* A host administrator */

export const ForAHostAdministrator = {
  args: { mode: 'developer' },
  parameters: { isAdmin: true },
  play: async ({ args }) => {
    const dialog = await dialogOf();
    const events = captureOrganizationEvent(ORGANIZATION_EVENTS.created);

    await expect(dialog.queryByText('Paso 1 de 2')).toBeNull();
    await createIt(dialog);
    await expect(args.setAdminContext).not.toHaveBeenCalled();
    await click(dialog, 'Entrar a Acme Logística');
    await waitFor(() =>
      expect(args.setAdminContext).toHaveBeenCalledWith({
        organization_id: 'org-new',
        identity: 'acme-identity',
        slug: 'acme-logistica',
        display_name: 'Acme Logística',
      }),
    );
    await expect(args.onCreated).toHaveBeenCalledWith({ organization: ORGANIZATION, session: null });
    events.stop();
  },
};

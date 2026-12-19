import React, { useMemo } from 'react';
import { expect, fn, userEvent, waitFor } from '@storybook/test';
import { VeripassOrganizationApplications } from '@components/security/applications/VeripassOrganizationApplications.component';
import { APPLICATION_SECTIONS } from '@components/security/applications/shared/organization-applications-flow';

import { securityServicesOf } from '../account/security-service.fixture';
import { click, dialogOf, pageOf, securityDecorator, typeInto } from '../account/security-story.helpers';
import {
  NEW_CLIENT_SECRET,
  NEW_PRODUCT_KEY,
  ORGANIZATION_ID,
  ORGANIZATION_NAME,
  organizationApplicationsServicesOf,
} from './organization-applications.fixture';

/** Mounts the panel over the organization of the story (`parameters.applications`). */
const Mounted = (args, { parameters }) => {
  const services = useMemo(
    () => ({
      ...securityServicesOf({ isProofFresh: parameters.applications?.isProofFresh !== false }),
      ...organizationApplicationsServicesOf(parameters.applications),
    }),
    [parameters.applications],
  );

  return <VeripassOrganizationApplications {...args} services={services} />;
};

const VIEWPORTS = {
  phone375: { name: '375 px', styles: { width: '375px', height: '780px' } },
  desktop1140: { name: '1140 px', styles: { width: '1140px', height: '860px' } },
};

const SETTLE = { timeout: 5000 };

/** Adds a value to a field of tags the person writes: it becomes a tag on Enter. */
const addTag = async (scope, label, text) => {
  await typeInto(await scope.findByRole('combobox', { name: label }), `${text}{Enter}`);
};

/** Chooses an option of a field that picks from a list. */
const choose = async (scope, page, label, option) => {
  await userEvent.click(await scope.findByRole('combobox', { name: label }));
  await userEvent.click(await page.findByRole('option', { name: option }));
};

export default {
  title: 'Security/applications/VeripassOrganizationApplications',
  component: VeripassOrganizationApplications,
  parameters: { layout: 'fullscreen', viewport: { viewports: VIEWPORTS, defaultViewport: 'desktop1140' } },
  args: { locale: 'es', organizationId: ORGANIZATION_ID, organizationName: ORGANIZATION_NAME, onChanged: fn() },
  render: Mounted,
  decorators: [securityDecorator],
};

/* The panel */

export const Panel = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Aplicaciones de la organización' })).toBeVisible();
    await expect(
      await page.findByText(/^Qué aplicaciones, servicios y llaves usan a Veripass en nombre de Acme Colombia/),
    ).toBeVisible();
    await expect(await page.findByText('2 registradas. Las personas entran a ellas con su cuenta de Veripass')).toBeVisible();
    await expect(await page.findByText('2 registrados. Entran por su cuenta, sin una persona delante')).toBeVisible();
    await expect(await page.findByText('1 registrada. Lo que una aplicación o un servicio puede pedir')).toBeVisible();
    await expect(await page.findByText('3 activas. Identifican a un producto ante Veripass')).toBeVisible();
    await expect(await page.findByText('4 personas permitieron que una aplicación actúe por ellas')).toBeVisible();
    await expect(page.queryByRole('dialog')).toBeNull();
  },
};

export const PanelInEnglish = {
  args: { locale: 'en' },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Applications of the organization' })).toBeVisible();
    await expect(await page.findByText('3 active. They identify a product to Veripass')).toBeVisible();
    await expect(await page.findByText('4 people allowed an application to act for them')).toBeVisible();
  },
};

export const Initial = {
  parameters: { applications: { state: 'empty' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('button', { name: 'Registrar aplicación' })).toBeEnabled();
    await expect(await page.findByRole('button', { name: 'Registrar servicio' })).toBeEnabled();
    await expect(await page.findByRole('button', { name: 'Registrar API' })).toBeEnabled();
    await expect(await page.findByRole('button', { name: 'Crear llave' })).toBeEnabled();
    await expect(await page.findByText('Nadie ha permitido todavía que una aplicación actúe por su cuenta')).toBeVisible();
    await expect(page.queryByRole('button', { name: /Accesos concedidos/ })).toBeNull();
  },
};

export const ReadOnly = {
  parameters: { applications: { allowed: ['applications.read', 'api_keys.read'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText(/^Puedes ver esta configuración/)).toBeVisible();
    await expect((await page.findAllByText('2 registradas')).length).toBeGreaterThan(0);
    await expect((await page.findAllByText('4 personas')).length).toBeGreaterThan(0);
    await expect(page.queryByText('2 registradas. Las personas entran a ellas con su cuenta de Veripass')).toBeNull();
    await click(page, 'Ver: Aplicaciones');
    await expect(await page.findByRole('button', { name: 'Abrir Portal de clientes' })).toHaveTextContent('Ver');
    await expect(await page.findByRole('button', { name: 'Registrar aplicación' })).toHaveAttribute('aria-disabled', 'true');
    await click(page, 'Ver: Llaves de producto');
    await expect(await page.findByRole('button', { name: 'Revocar la llave Backend de pedidos' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  },
};

export const OnlyKeys = {
  parameters: { applications: { allowed: ['api_keys.read', 'api_keys.manage'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('3 activas. Identifican a un producto ante Veripass')).toBeVisible();
    await expect(page.queryByText('Aplicaciones')).toBeNull();
    await expect(page.queryByText('Accesos concedidos')).toBeNull();
  },
};

export const Forbidden = {
  parameters: { applications: { allowed: [] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('No tienes permiso para ver las aplicaciones de esta organización.')).toBeVisible();
    await expect(page.queryByText('Llaves de producto')).toBeNull();
  },
};

export const Loading = {
  parameters: { applications: { neverAnswers: true } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Aplicaciones de la organización' })).toBeVisible();
    await expect(page.queryByText('Llaves de producto')).toBeNull();
  },
};

export const Failed = {
  parameters: { applications: { failing: ['access'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('No pudimos traer las aplicaciones')).toBeVisible();
    await expect(await page.findByRole('button', { name: 'Intentar de nuevo' })).toBeEnabled();
  },
};

export const Phone = {
  args: { defaultOpen: APPLICATION_SECTIONS.keys },
  parameters: { viewport: { defaultViewport: 'phone375' }, width: 375 },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('Backend de pedidos')).toBeVisible();
    await expect(await page.findByRole('button', { name: 'Revocar la llave Backend de pedidos' })).toBeEnabled();

    const frame = [...canvasElement.querySelectorAll('div')].find((element) => element.style.width === '375px');

    await expect(frame.scrollWidth).toBeLessThanOrEqual(375);
  },
};

/* Applications */

export const Applications = {
  args: { defaultOpen: APPLICATION_SECTIONS.apps },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('Donde las personas entran con su cuenta de Veripass')).toBeVisible();
    await expect(await page.findByText('Aplicación de servidor. Registrada el 2 de diciembre de 2026')).toBeVisible();
    await expect(await page.findByText('Aplicación sin secreto. Registrada el 9 de diciembre de 2026')).toBeVisible();
    await expect(await page.findByText('Una aplicación pide permiso a cada persona antes de actuar por ella.')).toBeVisible();
  },
};

export const RegisterAnApplication = {
  parameters: { applications: { state: 'empty' } },
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Registrar aplicación');

    const record = await dialogOf(page, 'Registrar una aplicación');

    await expect(await record.findByText('El tipo no se puede cambiar después')).toBeVisible();
    await click(record, 'Registrar');
    await expect(await record.findByText('Completa este dato.')).toBeVisible();
    await expect(await record.findByText('Agrega al menos una dirección.')).toBeVisible();
    await typeInto(await record.findByLabelText('Nombre'), 'Portal de proveedores');
    await addTag(record, 'Direcciones de retorno', 'https://proveedores.acme.example/callback');
    await click(record, 'Registrar');

    const secret = await dialogOf(page, 'Copia el secreto ahora');

    await expect(await secret.findByText(NEW_CLIENT_SECRET)).toBeVisible();
    await expect(secret.queryByRole('button', { name: 'Cerrar' })).toBeNull();
    await click(secret, 'Listo');
    await expect(await page.findByText('Aplicación registrada.')).toBeVisible();
    await waitFor(() => expect(page.queryByText(NEW_CLIENT_SECRET)).toBeNull(), SETTLE);
    await expect(args.onChanged).toHaveBeenCalledWith({ section: 'apps', change: 'registered' });
  },
};

export const AddressTheServerRefuses = {
  args: { defaultOpen: APPLICATION_SECTIONS.apps },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Abrir Portal de clientes');

    const record = await dialogOf(page, 'Portal de clientes');

    await userEvent.click(await record.findByRole('tab', { name: 'Direcciones' }));
    await addTag(record, 'Direcciones de retorno', 'http://localhost:3000/callback');
    await click(record, 'Guardar');
    await expect(
      await record.findByText('La segunda dirección no sirve: una aplicación de servidor solo acepta direcciones https.'),
    ).toBeVisible();
  },
};

export const WhatAnApplicationMayAsk = {
  args: { defaultOpen: APPLICATION_SECTIONS.apps },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Abrir Portal de clientes');

    const record = await dialogOf(page, 'Portal de clientes');

    await userEvent.click(await record.findByRole('tab', { name: 'Qué puede pedir' }));
    await expect(await record.findByText('API del directorio de Acme')).toBeVisible();
    await expect(await record.findByText('Con código de autorización y PKCE')).toBeVisible();
    await expect(await record.findByRole('button', { name: 'Guardar' })).toHaveAttribute('aria-disabled', 'true');
  },
};

export const RotateASecret = {
  args: { defaultOpen: APPLICATION_SECTIONS.apps },
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Abrir Portal de clientes');

    const record = await dialogOf(page, 'Portal de clientes');

    await userEvent.click(await record.findByRole('tab', { name: 'Credenciales' }));
    await expect(await record.findByText('Guardado y oculto. Termina en 7f2a')).toBeVisible();
    await expect(await record.findByText('Creado el 2 de diciembre de 2026. Nunca se ha rotado')).toBeVisible();
    await expect(await record.findByText('https://api.veripass.example/oauth')).toBeVisible();
    await click(record, 'Rotar');

    const rotate = await dialogOf(page, 'Rotar el secreto de Portal de clientes');

    await expect(await rotate.findByRole('combobox', { name: 'El secreto anterior sigue sirviendo' })).toHaveValue(
      'Durante 24 horas',
    );
    await click(rotate, 'Rotar');

    const secret = await dialogOf(page, 'Copia el secreto ahora');

    await expect(await secret.findByText(NEW_CLIENT_SECRET)).toBeVisible();
    await click(secret, 'Listo');

    const back = await dialogOf(page, 'Portal de clientes');

    await expect(await back.findByText(/^Se rotó .+ El secreto anterior sirve hasta el /)).toBeVisible();
    await expect(args.onChanged).toHaveBeenCalledWith({ section: 'apps', change: 'rotated' });
  },
};

export const ApplicationWithoutASecret = {
  args: { defaultOpen: APPLICATION_SECTIONS.apps },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Abrir App móvil de Acme');

    const record = await dialogOf(page, 'App móvil de Acme');

    await userEvent.click(await record.findByRole('tab', { name: 'Credenciales' }));
    await expect(await record.findByText('Una aplicación móvil o de navegador no lleva secreto: entra con PKCE')).toBeVisible();
    await expect(await record.findByRole('button', { name: 'Rotar' })).toHaveAttribute('aria-disabled', 'true');
  },
};

export const RetireAnApplication = {
  args: { defaultOpen: APPLICATION_SECTIONS.apps },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Abrir Portal de clientes');

    const record = await dialogOf(page, 'Portal de clientes');

    await userEvent.click(await record.findByRole('tab', { name: 'Credenciales' }));
    await click(record, 'Retirar la aplicación');

    const retire = await dialogOf(page, 'Retirar Portal de clientes');

    await expect(
      await retire.findByText(
        'Nadie más podrá entrar con ella y se retiran los permisos que 2 personas le dieron. No se puede deshacer.',
      ),
    ).toBeVisible();
    await click(retire, 'Retirar');
    await expect(await page.findByText('Aplicación retirada.')).toBeVisible();
    await waitFor(() => expect(page.queryByRole('button', { name: 'Abrir Portal de clientes' })).toBeNull(), SETTLE);
  },
};

/* Services and agents */

export const Services = {
  args: { defaultOpen: APPLICATION_SECTIONS.services },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('Servicio. Entra a API del directorio de Acme')).toBeVisible();
    await expect(
      await page.findByText('Agente que también actúa por una persona. Sin APIs: todavía no puede pedir un token'),
    ).toBeVisible();
  },
};

export const RegisterAService = {
  args: { defaultOpen: APPLICATION_SECTIONS.services },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Registrar servicio');

    const record = await dialogOf(page, 'Registrar un servicio');

    await expect(await record.findByText('Sin una API no puede pedir ningún token.')).toBeVisible();
    await typeInto(await record.findByLabelText('Nombre'), 'Cierre mensual');
    await click(record, 'Registrar');

    const secret = await dialogOf(page, 'Copia el secreto ahora');

    await expect(await secret.findByText(/nunca en un repositorio/)).toBeVisible();
    await click(secret, 'Listo');
    await expect(await page.findByText('Servicio registrado.')).toBeVisible();
    await expect(await page.findByText('Servicio. Sin APIs: todavía no puede pedir un token')).toBeVisible();
  },
};

export const AgentWithoutAnApi = {
  args: { defaultOpen: APPLICATION_SECTIONS.services },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Abrir Asistente de soporte');

    const record = await dialogOf(page, 'Asistente de soporte');

    await expect(
      await record.findByText('Agente que también actúa por una persona. Registrado el 11 de diciembre de 2026'),
    ).toBeVisible();
    await userEvent.click(await record.findByRole('tab', { name: 'Permisos' }));
    await expect(
      await record.findByText('No tiene ninguna API: no puede pedir un token hasta que le agregues una.'),
    ).toBeVisible();
    await expect(await record.findByText(/^Lo que puede hacer en Acme Colombia con su propia identidad/)).toBeVisible();
  },
};

/* Protected APIs */

export const ProtectedApis = {
  args: { defaultOpen: APPLICATION_SECTIONS.resources },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(
      await page.findByText('https://api.acme.example/directorio. 3 permisos. El token dura 10 minutos'),
    ).toBeVisible();
    await click(page, 'Abrir API del directorio de Acme');

    const record = await dialogOf(page, 'API del directorio de Acme');

    await expect(
      await record.findByText('Registrada el 2 de diciembre de 2026. La usan 1 aplicación y 1 servicio.'),
    ).toBeVisible();
    await expect(await record.findByLabelText('Identificador')).toBeDisabled();
    await expect(await record.findByText('Ver miembros')).toBeVisible();
    await expect(await record.findByRole('button', { name: 'Guardar' })).toHaveAttribute('aria-disabled', 'true');
  },
};

export const ApiAlreadyRegistered = {
  args: { defaultOpen: APPLICATION_SECTIONS.resources },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Registrar API');

    const record = await dialogOf(page, 'Registrar una API');

    await click(record, 'Registrar');
    await expect(await record.findAllByText('Completa este dato.')).toHaveLength(2);
    await typeInto(await record.findByLabelText('Identificador'), 'http://api.acme.example');
    await typeInto(await record.findByLabelText('Nombre'), 'Otra API');
    await click(record, 'Registrar');
    await expect(await record.findByText('Debe ser una dirección https, sin parámetros ni fragmento.')).toBeVisible();
    await userEvent.clear(await record.findByLabelText('Identificador'));
    await typeInto(await record.findByLabelText('Identificador'), 'https://api.acme.example/directorio');
    await click(record, 'Registrar');
    await expect(await record.findByText('Ya existe una API con ese identificador.')).toBeVisible();
  },
};

export const RemoveAnApi = {
  args: { defaultOpen: APPLICATION_SECTIONS.resources },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Abrir API del directorio de Acme');
    await click(await dialogOf(page, 'API del directorio de Acme'), 'Quitar la API');

    const remove = await dialogOf(page, 'Quitar API del directorio de Acme');

    await expect(await remove.findByText(/sirven hasta que venzan, 10 minutos como mucho\.$/)).toBeVisible();
    await click(remove, 'Quitar');
    await expect(await page.findByText('API quitada.')).toBeVisible();
    await expect(await page.findByRole('button', { name: 'Registrar API' })).toBeEnabled();
  },
};

/* Product keys */

export const ProductKeys = {
  args: { defaultOpen: APPLICATION_SECTIONS.keys },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText(/^De servicio\. vps_k2m9…7f2a\. Usada .+\. Sin vencimiento$/)).toBeVisible();
    await expect(await page.findByText(/^Publicable\. vpp_x4t1…c0d3\. Usada .+\. Vence el 11 de marzo de 2027$/)).toBeVisible();
    await expect(
      await page.findByText('Creada antes de que las llaves tuvieran tipo: cuenta como de servicio. Nunca usada'),
    ).toBeVisible();
    await expect(page.queryByText('Llave personal de Laura')).toBeNull();
    await expect(page.queryByText('Llave ya revocada')).toBeNull();
  },
};

export const CreateAKey = {
  args: { defaultOpen: APPLICATION_SECTIONS.keys },
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Crear llave');

    const create = await dialogOf(page, 'Crear una llave de producto');

    await click(create, 'Crear llave');
    await expect(await create.findByText('Completa este dato.')).toBeVisible();
    await typeInto(await create.findByLabelText('Nombre'), 'Backend de facturas');
    await waitFor(() => expect(create.getByRole('combobox', { name: 'Proyecto' })).toHaveValue('Acme Comercio'), SETTLE);
    await choose(create, page, 'Producto (opcional)', 'Tienda en línea');
    await click(create, 'Crear llave');

    const created = await dialogOf(page, 'Copia la llave ahora');

    await expect(await created.findByText(NEW_PRODUCT_KEY)).toBeVisible();
    await expect(await created.findByText(/Es de servicio: guárdala en el servidor/)).toBeVisible();
    await click(created, 'Listo');
    await expect(await page.findByText('Llave creada.')).toBeVisible();
    await expect(await page.findByText('Backend de facturas')).toBeVisible();
    await waitFor(() => expect(page.queryByText(NEW_PRODUCT_KEY)).toBeNull(), SETTLE);
    await expect(args.onChanged).toHaveBeenCalledWith({ section: 'keys', change: 'created' });
  },
};

export const KeyNeedsAProject = {
  args: { defaultOpen: APPLICATION_SECTIONS.keys },
  parameters: { applications: { state: 'noProjects' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Crear llave');

    const create = await dialogOf(page, 'Crear una llave de producto');

    await expect(
      await create.findByText('Esta organización todavía no tiene proyectos: una llave pertenece a uno.'),
    ).toBeVisible();
    await expect(await create.findByRole('button', { name: 'Crear llave' })).toHaveAttribute('aria-disabled', 'true');
  },
};

export const RevokeAKey = {
  args: { defaultOpen: APPLICATION_SECTIONS.keys },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Revocar la llave Backend de pedidos');

    const revoke = await dialogOf(page, 'Revocar la llave Backend de pedidos');

    await click(revoke, 'Revocar');
    await expect(await page.findByText('Llave revocada.')).toBeVisible();
    await waitFor(() => expect(page.queryByText('Backend de pedidos')).toBeNull(), SETTLE);
  },
};

/* What people allowed */

export const AccessGiven = {
  args: { defaultOpen: APPLICATION_SECTIONS.grants },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('Laura Gómez')).toBeVisible();
    await expect(await page.findByText('Permitió a Portal de clientes el 3 de diciembre de 2026')).toBeVisible();
    await expect(await page.findByText('Andrés Lara')).toBeVisible();
    await click(page, 'Ver lo que Andrés Lara permitió a Asistente externo');

    const detail = await dialogOf(page, 'Lo que Andrés Lara permitió a Asistente externo');

    await expect(await detail.findByText('Desde el 12 de diciembre de 2026, dentro de Acme Colombia.')).toBeVisible();
    await expect(await detail.findByText('Ver quién es: su nombre y su correo')).toBeVisible();
    await expect(await detail.findByText('Ver miembros, en API del directorio de Acme')).toBeVisible();
    await expect(await detail.findByText('Ver equipos, en API del directorio de Acme')).toBeVisible();
  },
};

export const TakeAnAccessAway = {
  args: { defaultOpen: APPLICATION_SECTIONS.grants },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Retirar el acceso de Portal de clientes a la cuenta de Diego Rojas');

    const revoke = await dialogOf(page, 'Retirar el acceso de Portal de clientes a la cuenta de Diego Rojas');

    await expect(
      await revoke.findByText(
        'Portal de clientes deja de actuar por Diego Rojas en Acme Colombia de inmediato. Diego Rojas puede volver a permitirlo.',
      ),
    ).toBeVisible();
    await click(revoke, 'Retirar');
    await expect(await page.findByText('Acceso retirado.')).toBeVisible();
    await waitFor(() => expect(page.queryByText('Diego Rojas')).toBeNull(), SETTLE);
  },
};

export const NobodyGaveAccess = {
  parameters: { applications: { state: 'noGrants' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('Nadie ha permitido todavía que una aplicación actúe por su cuenta')).toBeVisible();
    await expect(page.queryByRole('button', { name: 'Administrar: Accesos concedidos' })).toBeNull();
  },
};

/* Confirming it is you */

export const ChangeAsksToConfirmItIsYou = {
  args: { defaultOpen: APPLICATION_SECTIONS.keys },
  parameters: { applications: { isProofFresh: false } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Revocar la llave Backend de pedidos');
    await click(await dialogOf(page, 'Revocar la llave Backend de pedidos'), 'Revocar');

    const proof = await dialogOf(page, 'Confirma que eres tú');

    await expect(await proof.findByText(/las aplicaciones de la organización/)).toBeVisible();
  },
};

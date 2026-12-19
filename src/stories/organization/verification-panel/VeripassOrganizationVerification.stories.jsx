import React, { useMemo } from 'react';
import { expect, fn, userEvent, waitFor } from '@storybook/test';
import { VeripassOrganizationVerification } from '@components/organization/verification/panel/VeripassOrganizationVerification.component';

import { click, dialogOf, pageOf, securityDecorator, typeInto } from '../../security/account/security-story.helpers';
import { ORGANIZATION_ID, ORGANIZATION_NAME, organizationVerificationServicesOf } from './organization-verification.fixture';

/** Mounts the panel over the organization of the story (`parameters.verification`). */
const Mounted = (args, { parameters }) => {
  const services = useMemo(() => organizationVerificationServicesOf(parameters.verification), [parameters.verification]);

  return <VeripassOrganizationVerification {...args} services={services} />;
};

const VIEWPORTS = {
  phone375: { name: '375 px', styles: { width: '375px', height: '780px' } },
  desktop1140: { name: '1140 px', styles: { width: '1140px', height: '860px' } },
};
const SETTLE = { timeout: 5000 };
const NO_PERMISSION = 'Hace falta el permiso de administrar la verificación.';

/** Chooses an option of a field that picks from a list. */
const choose = async (page, label, option) => {
  await userEvent.click(await page.findByRole('combobox', { name: label }));
  await userEvent.click(await page.findByRole('option', { name: option }));
};

/** A note stands once in the wide list and once in the narrow one: only the one on screen counts. */
const shownOf = (page, text) => page.getAllByText(text).filter((element) => element.getClientRects().length > 0);

export default {
  title: 'Organization/verification/VeripassOrganizationVerification',
  component: VeripassOrganizationVerification,
  parameters: { layout: 'fullscreen', viewport: { viewports: VIEWPORTS, defaultViewport: 'desktop1140' } },
  args: { locale: 'es', organizationId: ORGANIZATION_ID, organizationName: ORGANIZATION_NAME, onOpenPerson: fn() },
  render: Mounted,
  decorators: [securityDecorator],
};

/* The company */

export const Page = {
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Verificación' })).toBeVisible();
    await expect(
      await page.findByText(
        'Qué comprobó Veripass de Acme S.A.S. y de sus personas. El nivel lo decide Veripass: nadie lo cambia a mano.',
      ),
    ).toBeVisible();
    await expect(await page.findByRole('heading', { name: 'Verificada por Veripass' })).toBeVisible();
    await expect(
      await page.findByText('Comprobamos sus datos, sus dueños y sus documentos el 12 de diciembre de 2026.'),
    ).toBeVisible();
    await expect(await page.findByText('Acme S.A.S., NIT 901.234.567-8')).toBeVisible();
    await expect(await page.findByText('2 personas que suman el 100 %')).toBeVisible();
    await expect(page.getAllByText('Completo')).toHaveLength(6);
    await expect(
      await page.findByText('38 personas: 21 verificadas, 9 identificadas sin verificar y 8 sin verificar'),
    ).toBeVisible();
    await expect(await page.findByText('Mostrando 25 de 38 personas')).toBeVisible();
    await expect(await page.findByText(/^Puedes pedirle a una persona que se verifique\. Ella decide si lo hace/)).toBeVisible();
    await click(page, 'Abrir a Laura Rojas');
    await expect(args.onOpenPerson).toHaveBeenCalledWith('user-1');
  },
};

export const Registered = {
  parameters: { verification: { company: 'registered' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Registrada, sin verificar' })).toBeVisible();
    await expect(await page.findByText('Sabemos quién es la empresa. Falta comprobarlo con sus documentos.')).toBeVisible();
    await expect(page.getAllByText('Para después')).toHaveLength(2);
    await expect(await page.findByText('Quiénes tienen el 5 % o más')).toBeVisible();
    await expect(
      await page.findByText('Registrada: sus datos están completos. Para quedar verificada faltan sus dueños y sus documentos.'),
    ).toBeVisible();
    await expect(await page.findByRole('button', { name: 'Continuar la verificación' })).toBeEnabled();
  },
};

export const Unverified = {
  parameters: { verification: { company: 'empty' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Sin verificar' })).toBeVisible();
    await expect(await page.findByText('Todavía no nos has contado nada de la empresa.')).toBeVisible();
    await expect(page.getAllByText('Falta')).toHaveLength(6);
    await expect(await page.findByRole('button', { name: 'Verificar la empresa' })).toBeEnabled();
  },
};

export const SomethingMissing = {
  parameters: { verification: { company: 'more' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Falta algo para verificarla' })).toBeVisible();
    await expect(
      await page.findByText('Revisamos lo que enviaste el 18 de diciembre de 2026 y tres cosas no pasaron.'),
    ).toBeVisible();
    await expect(await page.findByText('El NIT no coincide con su dígito de verificación')).toBeVisible();
    await expect(await page.findByText('Los porcentajes suman más del 100 %')).toBeVisible();
    await expect(page.getAllByText('Hay que corregirlo')).toHaveLength(2);
    await expect(await page.findByText('Mientras tanto la empresa sigue como registrada, sin verificar.')).toBeVisible();
    await expect(await page.findByRole('button', { name: 'Corregir' })).toBeEnabled();
    await expect(await page.findByRole('button', { name: 'Ver el detalle' })).toBeEnabled();
  },
};

export const Informal = {
  parameters: { verification: { company: 'informal' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(
      await page.findByText('Un negocio informal llega hasta aquí: para verificarlo hace falta una sociedad registrada.'),
    ).toBeVisible();
    await expect(page.getAllByText('No aplica')).toHaveLength(2);
    await expect(page.getAllByText('Solo para una sociedad registrada')).toHaveLength(2);
    await expect(await page.findByRole('button', { name: 'Cambiar los datos' })).toBeEnabled();
  },
};

export const CountryWithoutRules = {
  parameters: { verification: { company: 'country' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(
      await page.findByText('Todavía no verificamos empresas registradas en Alemania. Lo que escribiste queda guardado.'),
    ).toBeVisible();
    await expect(page.getAllByText('Todavía no hay reglas para Alemania')).toHaveLength(2);
    await expect(await page.findByText('Hoy verificamos empresas de Colombia y Estados Unidos.')).toBeVisible();
  },
};

export const ReadOnly = {
  parameters: { verification: { company: 'registered', canManage: false } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const action = await page.findByRole('button', { name: 'Continuar la verificación' });

    await expect(action).toHaveAttribute('aria-disabled', 'true');
    await expect(action).toHaveAttribute('title', NO_PERMISSION);
    await expect(
      await page.findByText(
        'Puedes ver la verificación pero no cambiarla: hace falta el permiso de administrar la verificación.',
      ),
    ).toBeVisible();
    await userEvent.click(action);
    await expect(page.queryByRole('dialog')).toBeNull();
  },
};

export const Forbidden = {
  parameters: { verification: { company: 'forbidden' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'No puedes ver la verificación' })).toBeVisible();
    await expect(
      await page.findByText(
        'Hace falta el permiso de ver la verificación de Acme S.A.S. Pídelo a quien administra la organización.',
      ),
    ).toBeVisible();
    await expect(page.queryByText('Las personas')).toBeNull();
  },
};

export const Loading = {
  parameters: { verification: { company: 'loading' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('Cargando la empresa')).toBeInTheDocument();
    await expect(await page.findByText('Cargando las personas')).toBeInTheDocument();
  },
};

export const Failed = {
  parameters: { verification: { company: 'failed' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'No pudimos traer la verificación' })).toBeVisible();
    await expect(await page.findByRole('button', { name: 'Reintentar' })).toBeEnabled();
  },
};

/* The people */

export const PeopleOfALevel = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('Mostrando 25 de 38 personas')).toBeVisible();
    await choose(page, 'Nivel', 'Sin verificar');
    await expect(await page.findByText('8 personas sin verificar. No hay más', {}, SETTLE)).toBeVisible();
    await expect(page.getAllByText('Sus datos, documento y rostro')).toHaveLength(8);
    await expect(page.queryByRole('button', { name: 'Ver más' })).toBeNull();
  },
};

export const SeeMore = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Ver más');
    await expect(await page.findByText('38 personas. No hay más', {}, SETTLE)).toBeVisible();
    await expect(page.getAllByRole('button', { name: /^Abrir a / })).toHaveLength(38);
  },
};

export const NobodyMatches = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await choose(page, 'Nivel', 'Verificada');
    await typeInto(await page.findByRole('textbox', { name: 'Buscar por nombre o correo' }), 'nadie con este nombre');
    await expect(await page.findByRole('heading', { name: 'Nadie coincide' }, SETTLE)).toBeVisible();
    await expect(await page.findByText('No hay personas con ese nombre en el nivel que elegiste.')).toBeVisible();
    await click(page, 'Quitar los filtros');
    await expect(await page.findByText('Mostrando 25 de 38 personas', {}, SETTLE)).toBeVisible();
  },
};

export const PeopleFailed = {
  parameters: { verification: { people: 'failed' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'No pudimos traer las personas' })).toBeVisible();
    await expect(await page.findByText('El nivel de cada persona sigue como estaba. Inténtalo de nuevo.')).toBeVisible();
    await expect(await page.findByRole('heading', { name: 'Verificada por Veripass' })).toBeVisible();
  },
};

export const PeopleForbidden = {
  parameters: { verification: { people: 'forbidden' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'No puedes ver las personas' })).toBeVisible();
    await expect(
      await page.findByText(
        'Hace falta el permiso de ver las personas de Acme S.A.S. Pídelo a quien administra la organización.',
      ),
    ).toBeVisible();
    await expect(await page.findByRole('heading', { name: 'Verificada por Veripass' })).toBeVisible();
  },
};

export const OnePerson = {
  parameters: { verification: { people: 'one' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('1 persona, verificada')).toBeVisible();
    await expect(await page.findByText('1 persona. No hay más')).toBeVisible();
  },
};

/* Asking a person to verify */

const ASK_ANDRES = 'Pedirle a Andrés Peña que se verifique';
const TEN_DAYS = 10 * 24 * 60 * 60 * 1000;
/** The day the stand-in says a person was asked, as the list writes it. */
const tenDaysAgo = () => new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long' }).format(Date.now() - TEN_DAYS);

export const AskPeople = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText(/^Puedes pedirle a una persona que se verifique/)).toBeVisible();
    await expect(await page.findByRole('button', { name: ASK_ANDRES })).toBeEnabled();
    await expect(await page.findByRole('button', { name: 'Recordarle a Sara Cano que se verifique' })).toBeEnabled();
    await expect(shownOf(page, `Pedida el ${tenDaysAgo()}`)).toHaveLength(1);
    await expect(shownOf(page, 'Pedida hoy')).toHaveLength(1);

    const today = page.getByRole('button', { name: 'Pedirle a Julián Duque que se verifique' });

    await expect(today).toHaveAttribute('aria-disabled', 'true');
    await expect(today).toHaveAttribute('title', 'Ya se la pediste hoy. Puedes recordársela en 7 días');
    await expect(page.getByRole('button', { name: 'Pedirle a Laura Rojas que se verifique' })).toHaveAttribute(
      'title',
      'Ya está verificada',
    );
    await expect(page.getByRole('button', { name: 'Pedir a quienes faltan' })).toBeEnabled();
  },
};

export const AskOnePerson = {
  args: { onEvent: fn() },
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await click(page, ASK_ANDRES);

    const dialog = await dialogOf(page, ASK_ANDRES);

    await expect(dialog.getByText('Se lo pide Acme S.A.S.')).toBeVisible();
    await expect(dialog.getByText('Qué pasa cuando se la pides')).toBeVisible();
    await expect(dialog.getByText('Le llega un correo y un aviso en la seguridad de su cuenta')).toBeVisible();
    await expect(dialog.getByText('Queda escrito en la bitácora de seguridad')).toBeVisible();
    await click(dialog, 'Pedir verificación');
    await expect(
      await page.findByText('Le pedimos a Andrés Peña que se verifique. Aquí verás su nivel cuando cambie.', {}, SETTLE),
    ).toBeVisible();
    await expect(page.queryByRole('dialog')).toBeNull();
    await expect(shownOf(page, 'Pedida hoy')).toHaveLength(2);
    await expect(page.getByRole('button', { name: ASK_ANDRES })).toHaveAttribute('aria-disabled', 'true');
    await expect(args.onEvent).toHaveBeenCalledWith({
      action: 'veripass-organization-verification::asked',
      payload: { organization_id: ORGANIZATION_ID, audience: 'person', user_ids: ['user-4'] },
    });
  },
};

export const AskEveryoneWhoIsMissing = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Pedir a quienes faltan');

    const dialog = await dialogOf(page, 'Pedir verificación a quienes faltan');

    await expect(dialog.getByText('17 personas')).toBeVisible();
    await expect(dialog.getByText('9 identificadas sin verificar y 8 sin verificar')).toBeVisible();
    await expect(
      dialog.getByText('No se le pide a quien ya está verificada ni a quien se la pediste en los últimos 7 días (1 persona).'),
    ).toBeVisible();
    await expect(dialog.getByText('A cada una le llega un correo y un aviso en la seguridad de su cuenta')).toBeVisible();
    await click(dialog, 'Pedir a 16 personas');
    await expect(
      await page.findByText('Les pedimos a 16 personas que se verifiquen. Aquí verás su nivel cuando cambie.', {}, SETTLE),
    ).toBeVisible();

    const everyone = await page.findByRole('button', { name: 'Pedir a quienes faltan' }, SETTLE);

    await waitFor(() => expect(everyone).toHaveAttribute('title', 'Ya se la pediste a todas en los últimos 7 días'), SETTLE);
  },
};

export const AskFailed = {
  parameters: { verification: { asking: 'fails' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, ASK_ANDRES);

    const dialog = await dialogOf(page, ASK_ANDRES);

    await click(dialog, 'Pedir verificación');
    await expect(
      await dialog.findByText('No pudimos pedírsela. No le llegó nada: inténtalo de nuevo.', {}, SETTLE),
    ).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Reintentar' })).toBeEnabled();
    await expect(dialog.queryByText('Qué pasa cuando se la pides')).toBeNull();
  },
};

export const AskRefused = {
  parameters: { verification: { asking: 'refused' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, ASK_ANDRES);

    const dialog = await dialogOf(page, ASK_ANDRES);

    await click(dialog, 'Pedir verificación');
    await expect(await dialog.findByText(/^No tienes permiso para pedir verificaciones/, {}, SETTLE)).toBeVisible();
  },
};

export const AskReadOnly = {
  parameters: { verification: { canManage: false } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText(/^Puedes ver los niveles pero no pedir verificaciones/)).toBeVisible();

    const ask = await page.findByRole('button', { name: ASK_ANDRES });

    await expect(ask).toHaveAttribute('aria-disabled', 'true');
    await expect(ask).toHaveAttribute('title', 'Hace falta el permiso de administrar la verificación');
    await expect(page.getByRole('button', { name: 'Pedir a quienes faltan' })).toHaveAttribute(
      'title',
      'Hace falta el permiso de administrar la verificación',
    );
    await expect(shownOf(page, 'Pedida hoy')).toHaveLength(1);
  },
};

export const AskOnAPhone = {
  parameters: { viewport: { defaultViewport: 'phone375' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('button', { name: ASK_ANDRES })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Pedir a quienes faltan' })).toBeVisible();
  },
};

export const WithoutAPlaceToOpen = {
  args: { onOpenPerson: null },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const action = await page.findByRole('button', { name: 'Abrir a Laura Rojas' });

    await expect(action).toHaveAttribute('aria-disabled', 'true');
    await expect(action).toHaveAttribute('title', 'Esta página no tiene dónde abrir a una persona.');
  },
};

/* The detail */

export const Detail = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Ver el detalle');

    const dialog = await dialogOf(page, 'Verificación de Acme S.A.S.');

    await expect(await dialog.findByText('Lo que Veripass comprobó, paso por paso.')).toBeVisible();
    await expect(await dialog.findByText('12 de diciembre de 2026, a las 10:14')).toBeVisible();
    await expect(await dialog.findByText('kyb-1')).toBeVisible();
    await expect(await dialog.findByText('NIT con su dígito de verificación')).toBeVisible();
    await expect(dialog.getAllByText('Pasó')).toHaveLength(10);
    await expect(dialog.queryByRole('button', { name: 'Corregir' })).toBeNull();
    // The cross at the top and the button at the bottom both close it.
    await expect(dialog.getAllByRole('button', { name: 'Cerrar' })).toHaveLength(2);
    await userEvent.click(dialog.getAllByRole('button', { name: 'Cerrar' })[1]);
    await waitFor(() => expect(page.queryByRole('dialog')).toBeNull(), SETTLE);
  },
};

export const DetailWithSomethingMissing = {
  parameters: { verification: { company: 'more' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Ver el detalle');

    const dialog = await dialogOf(page, 'Verificación de Acme S.A.S.');

    await expect(await dialog.findByText('18 de diciembre de 2026, a las 16:02')).toBeVisible();
    await expect(dialog.getAllByText('No pasó')).toHaveLength(2);
    await expect(await dialog.findByText('Falta: cédula del representante')).toBeVisible();
    await expect(await dialog.findByRole('button', { name: 'Corregir' })).toBeEnabled();
  },
};

/* Sizes and languages */

export const Phone = {
  parameters: { viewport: { defaultViewport: 'phone375' }, width: 375, verification: { company: 'registered' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Registrada, sin verificar' })).toBeVisible();
    await expect(await page.findByRole('button', { name: 'Continuar la verificación' })).toBeVisible();
    await expect(await page.findByRole('combobox', { name: 'Nivel' })).toBeVisible();
    await expect(await page.findByRole('button', { name: 'Abrir a Laura Rojas' })).toBeVisible();
  },
};

export const English = {
  args: { locale: 'en' },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Verified by Veripass' })).toBeVisible();
    await expect(
      await page.findByText('38 people: 21 verified, 9 identified and not verified, and 8 not verified'),
    ).toBeVisible();
    await expect(await page.findByText('Showing 25 of 38 people')).toBeVisible();
  },
};

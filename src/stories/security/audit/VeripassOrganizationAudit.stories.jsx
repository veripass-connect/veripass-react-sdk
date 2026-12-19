import React, { useMemo } from 'react';
import { expect, fireEvent, fn, userEvent, waitFor } from '@storybook/test';
import { VeripassOrganizationAudit } from '@components/security/audit/VeripassOrganizationAudit.component';

import { click, dialogOf, pageOf, securityDecorator } from '../account/security-story.helpers';
import { ORGANIZATION_ID, ORGANIZATION_NAME, organizationAuditServicesOf } from './organization-audit.fixture';

/** Mounts the panel over the log of the story (`parameters.audit`). */
const Mounted = (args, { parameters }) => {
  const services = useMemo(() => organizationAuditServicesOf(parameters.audit), [parameters.audit]);

  return <VeripassOrganizationAudit {...args} services={services} />;
};

const VIEWPORTS = {
  phone375: { name: '375 px', styles: { width: '375px', height: '780px' } },
  desktop1140: { name: '1140 px', styles: { width: '1140px', height: '860px' } },
};
const SETTLE = { timeout: 5000 };

/** Chooses an option of a field that picks from a list. */
const choose = async (page, label, option) => {
  await userEvent.click(await page.findByRole('combobox', { name: label }));
  await userEvent.click(await page.findByRole('option', { name: option }));
};

/** Opens the entry of the activity whose row says that text. */
const openEntry = async (page, text) => {
  const row = await page.findByRole('button', { name: text });

  await userEvent.click(row);
};

export default {
  title: 'Security/audit/VeripassOrganizationAudit',
  component: VeripassOrganizationAudit,
  parameters: { layout: 'fullscreen', viewport: { viewports: VIEWPORTS, defaultViewport: 'desktop1140' } },
  args: { locale: 'es', organizationId: ORGANIZATION_ID, organizationName: ORGANIZATION_NAME, saveFile: fn() },
  render: Mounted,
  decorators: [securityDecorator],
};

/* The page */

export const Page = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Bitácora de seguridad' })).toBeVisible();
    await expect(
      await page.findByText(
        'Qué pasó en Acme Colombia, quién lo hizo y desde dónde. La escribe Veripass: nadie puede cambiarla ni borrarla.',
      ),
    ).toBeVisible();
    await expect(await page.findByText(/^Sellada hasta el .+\. Lo de hoy se sella cuando termine el día$/)).toBeVisible();
    await expect(await page.findByText('Las entradas con sus sellos, para comprobarlas fuera de Veripass')).toBeVisible();
    await expect(await page.findByRole('button', { name: 'Verificar ahora' })).toBeEnabled();
    await expect(await page.findByRole('button', { name: 'Ver sellos' })).toBeEnabled();
    await expect(await page.findByRole('button', { name: /Inicio de sesión.*Carlos Peña.*Negado por una regla/ })).toBeVisible();
    await expect(
      await page.findByRole('button', { name: /Cambio con el permiso Administrar llaves.*Andrés Rojas/ }),
    ).toBeVisible();
    await expect(
      await page.findByRole('button', { name: /Un agente actúa por una persona.*Asistente de compras, un agente/ }),
    ).toBeVisible();
    await expect(
      await page.findByRole('button', { name: /Cambio desde el directorio.*El directorio de la organización/ }),
    ).toBeVisible();
    await expect(await page.findByRole('button', { name: /Cierre de sesiones.*Veripass.*No se sabe/ })).toBeVisible();
    await expect(await page.findByRole('button', { name: /Pidió verificar/ })).toBeVisible();
    await expect(await page.findByText('Mostrando 11 de 5.204 entradas')).toBeVisible();
    await expect(page.queryByText(/usr-|cli-/)).toBeNull();
  },
};

export const PageInEnglish = {
  args: { locale: 'en' },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Security log' })).toBeVisible();
    await expect(
      await page.findByRole('button', { name: /Sign-in.*Carlos Peña.*United States, 34\.86\.1\.20.*Refused by a rule/ }),
    ).toBeVisible();
    await expect(await page.findByText('Showing 11 of 5,204 entries')).toBeVisible();
  },
};

export const OlderEntries = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Ver más antiguas');
    await expect(await page.findByText('Mostrando 16 de 5.204 entradas', {}, SETTLE)).toBeVisible();
  },
};

export const NewOrganization = {
  parameters: { audit: { state: 'new' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('Todavía sin sellos: el primero se pone cuando termine el día de hoy')).toBeVisible();
    await expect(await page.findByText('2 entradas. No hay más antiguas')).toBeVisible();
    await expect(page.queryByRole('button', { name: 'Ver sellos' })).toBeNull();
    await expect(page.queryByRole('button', { name: 'Ver más antiguas' })).toBeNull();
    await expect(await page.findByRole('button', { name: /La plataforma/ })).toBeVisible();
  },
};

export const Forbidden = {
  parameters: { audit: { allowed: [] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'No puedes ver la bitácora' })).toBeVisible();
    await expect(
      await page.findByText(
        'Hace falta el permiso de ver la bitácora de Acme Colombia. Pídelo a quien administra la organización.',
      ),
    ).toBeVisible();
    await expect(page.queryByText('Integridad')).toBeNull();
  },
};

export const Loading = {
  parameters: { audit: { neverAnswers: true } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Bitácora de seguridad' })).toBeVisible();
    await expect(await page.findByRole('status')).toBeInTheDocument();
    await expect(page.queryByText('Integridad')).toBeNull();
  },
};

export const Failed = {
  parameters: { audit: { failing: ['access'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'No pudimos traer la bitácora' })).toBeVisible();
    await expect(
      await page.findByText('Nada se perdió: lo que pasó sigue escrito. Revisa tu conexión e inténtalo de nuevo.'),
    ).toBeVisible();
    await expect(await page.findByRole('button', { name: 'Reintentar' })).toBeEnabled();
  },
};

export const ActivityFailed = {
  parameters: { audit: { failing: ['entries'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('Integridad')).toBeVisible();
    await expect(await page.findByRole('heading', { name: 'No pudimos traer la bitácora' })).toBeVisible();
    await expect(await page.findByRole('button', { name: 'Reintentar' })).toBeEnabled();
  },
};

/* Filters */

export const Filtered = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('Mostrando 11 de 5.204 entradas')).toBeVisible();
    await choose(page, 'Cómo terminó', 'Negado');
    await expect(await page.findByText('3 entradas coinciden', {}, SETTLE)).toBeVisible();
    await expect(await page.findByRole('button', { name: /Acción sin permiso/ })).toBeVisible();
    await expect(page.queryByRole('button', { name: /Cierre de sesiones/ })).toBeNull();
    await click(page, 'Quitar los filtros');
    await expect(await page.findByText('Mostrando 11 de 5.204 entradas', {}, SETTLE)).toBeVisible();
  },
};

export const FilteredByPerson = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect((await page.findAllByRole('button', { name: /Laura Gómez/ }))[0]).toBeVisible();
    await choose(page, 'Quién', 'Laura Gómez');
    await expect(await page.findByText('3 entradas coinciden', {}, SETTLE)).toBeVisible();
    await expect(page.queryByRole('button', { name: /Carlos Peña/ })).toBeNull();
  },
};

export const FilteredNone = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await choose(page, 'Qué pasó', 'Token devuelto por una aplicación');
    await expect(await page.findByText('Ninguna entrada coincide con esos filtros.', {}, SETTLE)).toBeVisible();
    await expect(await page.findByRole('button', { name: 'Quitar los filtros' })).toBeEnabled();
  },
};

export const BetweenTwoDates = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await choose(page, 'Cuándo', 'Entre dos fechas');

    const from = await page.findByLabelText('Desde');
    const to = await page.findByLabelText('Hasta');

    fireEvent.change(from, { target: { value: '2026-12-10' } });
    fireEvent.change(to, { target: { value: '2026-12-01' } });
    await expect(await page.findByText('Este día es anterior al primero.')).toBeVisible();
  },
};

/* An entry */

export const EntryRefusedByARule = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await openEntry(page, /Inicio de sesión.*Carlos Peña/);

    const dialog = await dialogOf(page, 'Inicio de sesión negado por una regla');

    await expect(await dialog.findByText(/^Hoy, .+, a las 14:10:22$/)).toBeVisible();
    await expect(await dialog.findByText('Carlos Peña')).toBeVisible();
    await expect(await dialog.findByText('Estados Unidos, 34.86.1.20. Chrome en Windows')).toBeVisible();
    await expect(await dialog.findByText('Negado por una regla')).toBeVisible();
    await expect(await dialog.findByText('Solo desde Colombia')).toBeVisible();
    await expect(await dialog.findByText('Contraseña')).toBeVisible();
    await expect(await dialog.findByText('12.835')).toBeVisible();
    await expect(await dialog.findByText('Todavía sin sello: entra en el de hoy cuando termine el día')).toBeVisible();
    await userEvent.click((await dialog.findAllByRole('button', { name: 'Cerrar' })).pop());
    await waitFor(() => expect(page.queryByRole('dialog')).toBeNull(), SETTLE);
  },
};

export const EntryOfAChange = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await openEntry(page, /Cambio con el permiso Administrar llaves/);

    const dialog = await dialogOf(page, 'Cambio con el permiso Administrar llaves');

    await expect(await dialog.findByText('POST /security/api-key')).toBeVisible();
    await expect(await dialog.findByText('sak-41c07d9a2be5')).toBeVisible();
    await expect(await dialog.findByText('Respuesta del servicio')).toBeVisible();
    await expect(await dialog.findByText('200')).toBeVisible();
    await expect(await dialog.findByText('Huella de esta entrada')).toBeVisible();
    await expect(await dialog.findByText('Huella de la entrada anterior')).toBeVisible();
  },
};

export const EntryOfAnAgent = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await openEntry(page, /Un agente actúa por una persona/);

    const dialog = await dialogOf(page, 'Un agente actúa por una persona');

    await expect(await dialog.findByText('Asistente de compras, un agente')).toBeVisible();
    await expect(await dialog.findByText('Por quién')).toBeVisible();
    await expect(await dialog.findByText('Laura Gómez')).toBeVisible();
    await expect(await dialog.findByText('API de pedidos')).toBeVisible();
    await expect(await dialog.findByText('Ver pedidos')).toBeVisible();
  },
};

export const SealedEntry = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await openEntry(page, /Acción sin permiso/);

    const entry = await dialogOf(page, 'Acción sin permiso');

    await expect(await entry.findByText(/^Dentro del sello del .+, firmado con ES256 y ML-DSA-65$/)).toBeVisible();
    await click(entry, 'Ver el sello');

    const seal = await dialogOf(page, /^Sello del /);

    await expect(await seal.findByText('742, de la 11.601 a la 12.342')).toBeVisible();
  },
};

export const EntryThatCannotBeOpened = {
  parameters: { audit: { isBroken: true, isEntryMissing: true } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Verificar ahora');
    await click(page, 'Abrir la entrada 8.120');

    const dialog = await dialogOf(page, 'Entrada de la bitácora');

    await expect(await dialog.findByRole('heading', { name: 'No puedes ver esta entrada' })).toBeVisible();
    await expect(await dialog.findByText('No existe o no es de la bitácora de Acme Colombia.')).toBeVisible();
    await expect((await dialog.findAllByRole('button', { name: 'Cerrar' })).pop()).toBeEnabled();
  },
};

/* The chain */

export const Seals = {
  args: { isSealsOpen: true },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('742 entradas, de la 11.601 a la 12.342. Firmado con ES256 y ML-DSA-65')).toBeVisible();
    await expect(await page.findByText('Mostrando 3 de 17 sellos')).toBeVisible();
    await expect(
      await page.findByText(
        'Cada día se sella al terminar, en hora universal (UTC). Un sello fija las entradas de ese día y se apoya en el sello del día anterior.',
      ),
    ).toBeVisible();
    await click(page, 'Ver más antiguos');
    await expect(await page.findByText('Mostrando 13 de 17 sellos')).toBeVisible();
    await click(page, 'Cerrar');
    await waitFor(() => expect(page.queryByText('Mostrando 13 de 17 sellos')).toBeNull(), SETTLE);
  },
};

export const Verifying = {
  parameters: { audit: { isVerifySlow: true } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Verificar ahora');
    await expect(await page.findByText('Revisando la cadena completa. Puede tardar unos segundos')).toBeVisible();
    await expect(await page.findByRole('button', { name: 'Verificando' })).toBeDisabled();
  },
};

export const Verified = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Verificar ahora');
    await expect(
      await page.findByText(
        'Íntegra: revisamos 12.840 entradas y 17 sellos hace un momento. 498 entradas de hoy siguen sin sello',
        {},
        SETTLE,
      ),
    ).toBeVisible();
  },
};

export const Broken = {
  parameters: { audit: { isBroken: true } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Verificar ahora');
    await expect(
      await page.findByText(
        'La cadena no cuadra desde la entrada 8.120: esa entrada fue cambiada después de escrita.',
        {},
        SETTLE,
      ),
    ).toBeVisible();
    await expect(await page.findByText(/^Sellada hasta el [^.]+$/)).toBeVisible();
    await expect(
      await page.findByText(
        'Lo anterior a la 8.120 sí cuadra. Veripass deja de sellar esta cadena hasta que se revise. Exporta la bitácora y avisa a quien responde por la seguridad.',
      ),
    ).toBeVisible();
    await click(page, 'Abrir la entrada 8.120');

    const dialog = await dialogOf(page, 'Cambio con el permiso Administrar miembros');

    await expect(await dialog.findByText('8.120')).toBeVisible();
    await expect(await dialog.findByText(/^Dentro del sello del .+, firmado con ES256 y ML-DSA-65$/)).toBeVisible();
  },
};

export const VerificationFailed = {
  parameters: { audit: { failing: ['verify'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Verificar ahora');
    await expect(await page.findByText('No pudimos verificar la cadena. Inténtalo de nuevo.', {}, SETTLE)).toBeVisible();
  },
};

export const Seal = {
  args: { isSealsOpen: true },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);
    const open = await page.findAllByRole('button', { name: /^Abrir el sello del / });

    await userEvent.click(open[0]);

    const dialog = await dialogOf(page, /^Sello del /);

    await expect(await dialog.findByText('Fija las entradas de ese día en la bitácora de Acme Colombia.')).toBeVisible();
    await expect(await dialog.findByText('742, de la 11.601 a la 12.342')).toBeVisible();
    await expect(await dialog.findByText('18 de diciembre de 2026, a las 0:04 (UTC)')).toBeVisible();
    await expect(await dialog.findByText('ES256 y ML-DSA-65')).toBeVisible();
    await expect(await dialog.findByText('Huella del sello')).toBeVisible();
    await expect(await dialog.findByText('Huella de la última entrada')).toBeVisible();
    await expect(await dialog.findByText('Huella del sello anterior')).toBeVisible();
  },
};

/* Export */

export const Export = {
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Exportar');

    const dialog = await dialogOf(page, 'Exportar la bitácora');

    await expect(await dialog.findByText('12.840')).toBeVisible();
    await expect(await dialog.findByText('3, de hasta 5.000 entradas cada uno')).toBeVisible();
    await expect(
      await dialog.findByText(
        'Guárdalos donde nadie con acceso a Veripass pueda cambiarlos. Exportar queda anotado en la bitácora.',
      ),
    ).toBeVisible();
    await click(dialog, 'Cancelar');
    await waitFor(() => expect(page.queryByRole('dialog')).toBeNull(), SETTLE);
    await expect(args.saveFile).not.toHaveBeenCalled();
  },
};

export const Exporting = {
  parameters: { audit: { isExportSlow: true } },
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Exportar');

    const dialog = await dialogOf(page, 'Exportar la bitácora');

    await click(dialog, 'Exportar');
    await expect(await dialog.findByText('Descargando el archivo 2 de 3. No cierres esta ventana.', {}, SETTLE)).toBeVisible();
    await expect(await dialog.findByRole('button', { name: 'Exportando' })).toBeDisabled();
    await expect(args.saveFile).toHaveBeenCalledTimes(1);
    await expect(args.saveFile.mock.calls[0][0].name).toBe('veripass-security-log-00000001-00005000.json');
  },
};

export const Exported = {
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Exportar');
    await click(await dialogOf(page, 'Exportar la bitácora'), 'Exportar');

    const done = await dialogOf(page, 'Bitácora exportada');

    await expect(await done.findByText('3 archivos quedaron en tus descargas.')).toBeVisible();
    await expect(
      await done.findByText('Para comprobarlos sin Veripass usa la herramienta de verificación que acompaña al servicio.'),
    ).toBeVisible();
    await expect(args.saveFile).toHaveBeenCalledTimes(3);
    await expect(args.saveFile.mock.calls[2][0].name).toBe('veripass-security-log-00010001-00012840.json');
    await expect(JSON.parse(args.saveFile.mock.calls[2][0].text).next_from).toBeNull();
    await click(done, 'Listo');
    await waitFor(() => expect(page.queryByRole('dialog')).toBeNull(), SETTLE);
  },
};

export const ExportFailed = {
  parameters: { audit: { failing: ['export'] } },
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Exportar');

    const dialog = await dialogOf(page, 'Exportar la bitácora');

    await click(dialog, 'Exportar');
    await expect(await dialog.findByText(/^No pudimos terminar la exportación\./, {}, SETTLE)).toBeVisible();
    await expect(args.saveFile).not.toHaveBeenCalled();
  },
};

/* Narrow */

export const Phone = {
  parameters: { viewport: { defaultViewport: 'phone375' }, width: 375 },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('button', { name: 'Filtrar' })).toBeVisible();
    await expect(await page.findByText('Últimos 7 días')).toBeVisible();
    await expect(
      await page.findByRole('button', { name: /Inicio de sesión.*Carlos Peña\. Hoy, 14:10.*Negado por una regla/ }),
    ).toBeVisible();
    await click(page, 'Filtrar');
    await expect(await page.findByRole('combobox', { name: 'Qué pasó' })).toBeVisible();

    const frame = [...canvasElement.querySelectorAll('div')].find((element) => element.style.width === '375px');

    await expect(frame.scrollWidth).toBeLessThanOrEqual(375);
  },
};

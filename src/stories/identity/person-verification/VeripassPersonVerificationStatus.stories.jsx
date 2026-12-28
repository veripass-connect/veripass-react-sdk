import React from 'react';
import { expect, fn, waitFor } from '@storybook/test';
import {
  VeripassPersonVerificationBanner,
  VeripassPersonVerificationButton,
  VeripassPersonVerificationCard,
  VeripassPersonVerificationRecord,
  VeripassPersonVerificationSeal,
} from '@components/identity/person-verification/status/VeripassPersonVerificationStatus.component';

import {
  SETTLE,
  click,
  dialogOf,
  narrow,
  pageOf,
  see,
  verificationDecorator,
  withVerification,
} from './person-verification-story.helpers';

/** The pieces a product shows around the assistant, as the boards `Ver-estado` and `Ver-avisos` draw them. */
export default {
  title: 'Identity/person-verification/Status',
  parameters: { layout: 'fullscreen' },
  args: { locale: 'es', onEvent: fn() },
  decorators: [verificationDecorator],
};

const HALFWAY = { stage: 'document' };
const IDENTIFIED = { stage: 'document', level: 'basic' };
const VERIFIED = { stage: 'sent' };

/* An organization asked the person to verify their identity */

const ASKED = { asked: ['Acme S.A.S.', 'Café Lumen'] };
const REQUEST_LEAD = 'Tú decides. Si lo haces, la organización solo verá tu nivel: nunca tus documentos ni tu rostro.';

export const CardAskedByOrganizations = {
  render: withVerification(VeripassPersonVerificationCard),
  parameters: { verification: ASKED },
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await see(page, 'Acme S.A.S. te pide verificar tu identidad');
    await see(page, 'Café Lumen te pide verificar tu identidad');
    await expect(page.getAllByText(REQUEST_LEAD)).toHaveLength(2);
    await expect(page.getByRole('heading', { name: 'Sin verificar' })).toBeVisible();
    await click(page, 'Ahora no, a lo que pide Acme S.A.S.');
    await waitFor(() => expect(page.queryByText('Acme S.A.S. te pide verificar tu identidad')).toBeNull(), { timeout: SETTLE });
    await see(page, 'Café Lumen te pide verificar tu identidad');
    await expect(args.onEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'person-verification::request-dismissed',
        payload: { id: 'idvreq-1', organization_id: 'org-1' },
      }),
    );
  },
};

export const CardAskedCouldNotBePutAway = {
  render: withVerification(VeripassPersonVerificationCard),
  parameters: { verification: { asked: ['Acme S.A.S.'], failing: ['dismiss'] } },
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Ahora no, a lo que pide Acme S.A.S.');
    await see(page, 'No pudimos guardarlo. Inténtalo de nuevo.');
    await see(page, 'Acme S.A.S. te pide verificar tu identidad');
    await expect(args.onEvent).not.toHaveBeenCalled();
  },
};

export const CardVerifiedIsAskedNothing = {
  render: withVerification(VeripassPersonVerificationCard),
  parameters: { verification: { stage: 'sent', asked: ['Acme S.A.S.'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Identidad verificada' }, { timeout: SETTLE })).toBeVisible();
    await expect(page.queryByText('Acme S.A.S. te pide verificar tu identidad')).toBeNull();
  },
};

export const CardAskedOnAPhone = {
  render: withVerification(VeripassPersonVerificationCard),
  parameters: narrow({ verification: { asked: ['Acme S.A.S.'] } }),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await see(page, 'Acme S.A.S. te pide verificar tu identidad');
    await expect(page.getByRole('button', { name: 'Ahora no, a lo que pide Acme S.A.S.' })).toBeVisible();
  },
};

/* Ver-estado: the card in its three levels */

export const CardUnverified = {
  render: withVerification(VeripassPersonVerificationCard),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Sin verificar' }, { timeout: SETTLE })).toBeVisible();
    await see(page, 'Todavía no sabemos quién eres más allá de tu correo.');
    await see(page, 'Faltan');
    await see(page, 'Sin leer');
    await see(page, 'Sin registrar');
    await click(page, 'Verificar mi identidad');
    await dialogOf(page, 'Verifica tu identidad');
  },
};

export const CardIdentified = {
  render: withVerification(VeripassPersonVerificationCard),
  parameters: { verification: IDENTIFIED },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Sin verificar' }, { timeout: SETTLE })).toBeVisible();
    await expect(page.getByRole('meter', { name: 'Nivel de confianza' })).toHaveAttribute('aria-valuetext', 'Sin verificar');
    await see(page, 'Tenemos tus datos. Falta comprobarlos con tu documento y tu rostro.');
    await see(page, 'Completos');
    await see(page, 'Leído');
    await see(page, 'Sin registrar');
    await click(page, 'Continuar la verificación');
    await dialogOf(page, 'Falta un paso');
  },
};

export const CardVerified = {
  render: withVerification(VeripassPersonVerificationCard),
  parameters: { verification: VERIFIED },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Identidad verificada' }, { timeout: SETTLE })).toBeVisible();
    await see(page, 'Comprobada el 18 de diciembre de 2026');
    await expect(page.getByRole('meter', { name: 'Nivel de confianza' })).toHaveAttribute('aria-valuetext', 'Sustancial');
    await see(page, 'Leído y vigente');
    await see(page, 'Coincide con el documento');
    await see(page, 'Apagada. Actívala en Seguridad para llegar a alta');
    await click(page, 'Ver el detalle');
    await dialogOf(page, 'Tu identidad quedó verificada');
  },
};

/** With the document and a second step of their own, the level of trust is high and nothing is asked. */
export const CardVerifiedHigh = {
  render: withVerification(VeripassPersonVerificationCard),
  parameters: { verification: { ...VERIFIED, assurance: 'high' } },
  args: { onSecondFactor: fn() },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Identidad verificada' }, { timeout: SETTLE })).toBeVisible();
    await expect(page.getByRole('meter', { name: 'Nivel de confianza' })).toHaveAttribute('aria-valuetext', 'Alta');
    await see(page, 'Activa');
    await expect(page.queryByRole('button', { name: 'Activar la verificación en dos pasos' })).toBeNull();
  },
};

/** A host with a place to turn on the second step offers it to a verified person who has none. */
export const CardVerifiedAsksForTheSecondStep = {
  render: withVerification(VeripassPersonVerificationCard),
  parameters: { verification: VERIFIED },
  args: { onSecondFactor: fn() },
  play: async ({ args, canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByRole('heading', { name: 'Identidad verificada' }, { timeout: SETTLE })).toBeVisible();
    await click(page, 'Activar la verificación en dos pasos');
    await expect(args.onSecondFactor).toHaveBeenCalledTimes(1);
  },
};

export const CardOnAPhone = {
  render: withVerification(VeripassPersonVerificationCard),
  parameters: narrow({ verification: IDENTIFIED }),
  play: async ({ canvasElement }) => {
    await expect(
      await pageOf(canvasElement).findByRole('button', { name: 'Continuar la verificación' }, { timeout: SETTLE }),
    ).toBeVisible();
  },
};

export const CardCouldNotLoad = {
  render: withVerification(VeripassPersonVerificationCard),
  parameters: { verification: { failing: ['mine'] } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await see(page, 'No pudimos cargar esto. Revisa tu conexión e inténtalo de nuevo.');
    await expect(await page.findByRole('button', { name: 'Intentar de nuevo' })).toBeEnabled();
  },
};

/* Ver-avisos: the three banners */

export const BannerUnverified = {
  render: withVerification(VeripassPersonVerificationBanner),
  args: { organization: 'Acme' },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await see(page, 'Tu identidad no está verificada');
    await see(page, 'Algunas acciones de Acme lo exigen. Toma unos tres minutos.');
    await click(page, 'Verificar mi identidad');
    await dialogOf(page, 'Verifica tu identidad');
  },
};

export const BannerHalfway = {
  render: withVerification(VeripassPersonVerificationBanner),
  parameters: { verification: HALFWAY },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await see(page, 'Tu verificación quedó a medias');
    await see(page, 'Falta registrar tu rostro.');
    await click(page, 'Continuar');
    await dialogOf(page, 'Falta un paso');
  },
};

export const BannerVerified = {
  render: withVerification(VeripassPersonVerificationBanner),
  parameters: { verification: VERIFIED },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await see(page, 'Tu identidad está verificada');
    await see(page, 'Desde el 18 de diciembre de 2026.');
    await expect(page.queryByRole('button')).toBeNull();
  },
};

export const BannerHiddenOnceVerified = {
  render: withVerification(VeripassPersonVerificationBanner),
  args: { hidesVerified: true },
  parameters: { verification: VERIFIED },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await new Promise((resolve) => setTimeout(resolve, 600));
    await expect(page.queryByText('Tu identidad está verificada')).toBeNull();
  },
};

export const BannerOnAPhone = {
  render: withVerification(VeripassPersonVerificationBanner),
  args: { organization: 'Acme' },
  parameters: narrow(),
  play: async ({ canvasElement }) => {
    await expect(
      await pageOf(canvasElement).findByRole('button', { name: 'Verificar mi identidad' }, { timeout: SETTLE }),
    ).toBeVisible();
  },
};

/* Ver-avisos: the button that stands alone */

export const ButtonUnverified = {
  render: withVerification(VeripassPersonVerificationButton),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Verificar mi identidad');
    await dialogOf(page, 'Verifica tu identidad');
  },
};

export const ButtonHalfway = {
  render: withVerification(VeripassPersonVerificationButton),
  parameters: { verification: HALFWAY },
  play: async ({ canvasElement }) => {
    await expect(
      await pageOf(canvasElement).findByRole('button', { name: 'Continuar la verificación' }, { timeout: SETTLE }),
    ).toBeEnabled();
  },
};

export const ButtonVerified = {
  render: withVerification(VeripassPersonVerificationButton),
  parameters: { verification: VERIFIED },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await see(page, 'Verificada');
    await expect(page.queryByRole('button')).toBeNull();
  },
};

export const ButtonDisabledSaysWhy = {
  render: withVerification(VeripassPersonVerificationButton),
  args: { disabled: true, why: 'Termina primero de crear tu cuenta.' },
  play: async ({ canvasElement }) => {
    const button = await pageOf(canvasElement).findByRole('button', { name: 'Verificar mi identidad' }, { timeout: SETTLE });

    await waitFor(() => expect(button).toBeDisabled(), { timeout: SETTLE });
    await expect(button).toHaveAccessibleDescription('Termina primero de crear tu cuenta.');
  },
};

/* Ver-avisos: the seal for the lines of a list */

const PEOPLE = [
  { id: 'user-1', name: 'Laura Rojas Gómez', profile: { verification_level: { name: 'verified' } } },
  { id: 'user-2', name: 'Andrés Peña', verification_level: 'basic' },
  { id: 'user-3', name: 'Marta Solano', is_verified: false },
  { id: 'user-4', name: 'Camila Duarte', is_verified: true },
];

export const SealsInAList = {
  render: (args) => (
    <ul style={{ listStyle: 'none', margin: 0, padding: 0, background: 'var(--veripass-ui-bg-surface, #fff)', borderRadius: 12 }}>
      {PEOPLE.map((person) => (
        <li
          key={person.id}
          style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '12px 16px', fontFamily: 'Karla, sans-serif' }}
        >
          <span style={{ flex: 1 }}>{person.name}</span>
          <VeripassPersonVerificationSeal {...args} entity={person} />
        </li>
      ))}
    </ul>
  ),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(page.getAllByText('Verificada')).toHaveLength(2);
    await expect(page.getByText('Identificada, sin verificar')).toBeVisible();
    await expect(page.getByText('Sin verificar')).toBeVisible();
    await expect(page.queryByRole('button')).toBeNull();
  },
};

/* The notice of a record a host already has: the profile of a person or of an organization */

export const RecordOfAnotherPerson = {
  render: withVerification(VeripassPersonVerificationRecord),
  args: { entity: { id: 'user-of-somebody-else', is_verified: false } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await see(page, 'Sin verificar');
    await see(page, 'Esta identidad todavía no se ha verificado con Veripass.');

    const button = await page.findByRole('button', { name: 'Verificar mi identidad' });

    await expect(button).toBeDisabled();
    await expect(button).toHaveAccessibleDescription('Solo la persona de la cuenta puede verificar su identidad.');
  },
};

export const RecordVerified = {
  render: withVerification(VeripassPersonVerificationRecord),
  args: { entity: { id: 'user-of-somebody-else', is_verified: true } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await see(page, 'Verificada');
    await see(page, 'Veripass comprobó esta identidad.');
    await expect(page.queryByRole('button')).toBeNull();
  },
};

export const RecordOfTheSignedInPerson = {
  render: withVerification(VeripassPersonVerificationRecord),
  args: { level: 'basic' },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await see(page, 'Identificada, sin verificar');
    await click(page, 'Continuar la verificación');
    await dialogOf(page, 'Verifica tu identidad');
  },
};

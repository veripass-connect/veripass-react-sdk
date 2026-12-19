import React, { useMemo, useRef, useState } from 'react';
import { expect, fn, waitFor } from '@storybook/test';
import { VeripassSecurityProof } from '@components/security/account/proof/VeripassSecurityProof.component';
import { useSecurityProof } from '@components/security/account/proof/useSecurityProof.hook';
import { SecurityButton } from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { useSecurityLook } from '@components/security/account/shared/useSecurityBase.hook';
import { VeripassSecurityConnectedApps } from '@components/security/account/connected-apps/VeripassSecurityConnectedApps.component';
import { VeripassSecurityDevices } from '@components/security/account/devices/VeripassSecurityDevices.component';
import { VeripassSecurityPasskeys } from '@components/security/account/passkeys/VeripassSecurityPasskeys.component';
import { VeripassSecurityPassword } from '@components/security/account/password/VeripassSecurityPassword.component';
import { VeripassSecurityPersonalKeys } from '@components/security/account/personal-keys/VeripassSecurityPersonalKeys.component';
import { VeripassSecurityRecoveryCodes } from '@components/security/account/recovery-codes/VeripassSecurityRecoveryCodes.component';
import { VeripassSecuritySessions } from '@components/security/account/sessions/VeripassSecuritySessions.component';
import { VeripassSecurityTwoStep } from '@components/security/account/two-step/VeripassSecurityTwoStep.component';

import { securityServicesOf } from './security-service.fixture';
import { click, dialogOf, pageOf, pasteCode, securityDecorator, withAccount } from './security-story.helpers';

/** Each section mounted alone, the way a product puts one of them in a page of its own. */
export default {
  title: 'Security/account/Sections',
  parameters: { layout: 'fullscreen', width: 720 },
  args: { locale: 'es', onChanged: fn() },
  decorators: [(Story) => <div style={{ padding: 24 }}>{Story()}</div>, securityDecorator],
};

export const Password = {
  render: withAccount(VeripassSecurityPassword),
  play: async ({ canvasElement }) => {
    await expect(await pageOf(canvasElement).findByText('La cambiaste el 3 de diciembre de 2026')).toBeVisible();
  },
};

export const Passkeys = {
  render: withAccount(VeripassSecurityPasskeys),
  args: { defaultOpen: true },
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Quitar: iPhone');
    await click(await dialogOf(page, 'Quitar «iPhone»'), 'Quitar');

    const proof = await dialogOf(page, 'Confirma que eres tú');

    await click(proof, /^Aplicación autenticadora/);
    await pasteCode(proof);
    await click(proof, 'Confirmar');
    await waitFor(() => expect(page.queryByText('iPhone')).toBeNull());
    await expect(args.onChanged).toHaveBeenCalledWith('removed');
  },
};

export const TwoStep = {
  render: withAccount(VeripassSecurityTwoStep),
  args: { defaultOpen: true },
  play: async ({ canvasElement }) => {
    await expect(
      await pageOf(canvasElement).findByText('Google Authenticator. Agregada el 3 de diciembre de 2026'),
    ).toBeVisible();
  },
};

export const RecoveryCodes = {
  render: withAccount(VeripassSecurityRecoveryCodes),
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await expect(await page.findByText('Te quedan 8 de 10')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Generar nuevos' })).toBeEnabled();
  },
};

export const Sessions = {
  render: withAccount(VeripassSecuritySessions),
  args: { defaultOpen: true, onSignedOut: fn() },
  play: async ({ canvasElement }) => {
    await expect(await pageOf(canvasElement).findByText('Safari en iPhone')).toBeVisible();
  },
};

export const Devices = {
  render: withAccount(VeripassSecurityDevices),
  args: { defaultOpen: true },
  play: async ({ canvasElement }) => {
    await expect(await pageOf(canvasElement).findByText('Este navegador')).toBeVisible();
  },
};

export const PersonalKeys = {
  render: withAccount(VeripassSecurityPersonalKeys),
  args: { defaultOpen: true },
  play: async ({ canvasElement }) => {
    await expect(await pageOf(canvasElement).findByText('Scripts de conciliación')).toBeVisible();
  },
};

export const ConnectedApplications = {
  render: withAccount(VeripassSecurityConnectedApps),
  args: { defaultOpen: true },
  play: async ({ canvasElement }) => {
    await expect(await pageOf(canvasElement).findByText('Veripass para navegador')).toBeVisible();
  },
};

const PROOF_NEEDED = Object.freeze({ success: false, status: 401, result: null, transport: { stepUp: { maxAgeSeconds: 300 } } });

/** The dialog "Confirm it is you" alone, around an action of the host that asks for a recent proof the first time. */
const ProofAlone = ({ locale, onDone }) => {
  const { copy, colors } = useSecurityLook({ locale });
  const services = useMemo(() => securityServicesOf(), []);
  const proof = useSecurityProof({ services });
  const tries = useRef(0);
  const [isDone, setIsDone] = useState(false);

  const change = async () => {
    const answer = await proof.guard(async () => {
      tries.current += 1;

      return tries.current === 1 ? PROOF_NEEDED : { success: true, result: null };
    });

    setIsDone(Boolean(answer?.success));
    onDone?.(answer);
  };

  return (
    <>
      <SecurityButton kind="main" colors={colors} onClick={change}>
        Cambiar algo sensible
      </SecurityButton>
      {isDone && <p>Hecho</p>}
      <VeripassSecurityProof proof={proof.dialog} copy={copy} colors={colors} />
    </>
  );
};

export const ProofDialog = {
  render: (args) => <ProofAlone locale={args.locale} onDone={args.onChanged} />,
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await click(page, 'Cambiar algo sensible');

    const proof = await dialogOf(page, 'Confirma que eres tú');

    await click(proof, /^Aplicación autenticadora/);
    await pasteCode(proof);
    await click(proof, 'Confirmar');
    await expect(await page.findByText('Hecho')).toBeVisible();
    await waitFor(() => expect(args.onChanged).toHaveBeenCalledWith({ success: true, result: null }));
  },
};

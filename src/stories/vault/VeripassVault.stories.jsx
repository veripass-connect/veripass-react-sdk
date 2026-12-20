import { expect, fn, userEvent } from '@storybook/test';
import { VeripassVault } from '@components/vault/personal/VeripassVault.component';

import { securityDecorator } from '../security/account/security-story.helpers';
import { NARROW, WIDE, atWidth, click, pageOf, see, unlock, vaultLoader, withVault } from './vault-story.helpers';

export default {
  title: 'Vault/VeripassVault',
  component: VeripassVault,
  parameters: { layout: 'fullscreen', width: WIDE, vault: { personal: 'locked' } },
  args: { locale: 'es', onEvent: fn(), person: { email: 'laura.gomez@acme.co', name: 'Laura' } },
  loaders: [vaultLoader],
  render: withVault(VeripassVault),
  decorators: [securityDecorator],
};

/* Before the vault exists */

const create = {
  parameters: { vault: { personal: 'none' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await see(page, 'Contraseñas y notas seguras');
    await see(page, 'Cifrada en tu dispositivo');
    await click(page, 'Crear mi bóveda');
    await see(page, 'Crea la frase que abre tu bóveda');
  },
};
export const Create = atWidth(create, WIDE);
export const CreatePhone = atWidth(create, NARROW);

/* Locked, and opening it */

const locked = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await see(page, 'Tu bóveda está bloqueada');
    await see(page, '4 elementos. Se abre en este dispositivo.');
  },
};
export const Locked = atWidth(locked, WIDE);
export const LockedPhone = atWidth(locked, NARROW);

const wrongPhrase = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await unlock(page, 'not the phrase');
    await see(page, 'La frase no abre la bóveda. Revisa mayúsculas y espacios.');
  },
};
export const WrongPhrase = atWidth(wrongPhrase, WIDE);
export const WrongPhrasePhone = atWidth(wrongPhrase, NARROW);

const unlocked = {
  play: async ({ canvasElement, args }) => {
    const page = pageOf(canvasElement);

    await unlock(page);
    await see(page, 'Banco Andino');
    await see(page, 'Wifi de la casa');
    await expect(args.onEvent).toHaveBeenCalledWith('vault.unlocked', expect.anything());
  },
};
export const Unlocked = atWidth(unlocked, WIDE);
export const UnlockedPhone = atWidth(unlocked, NARROW);

const itemOpen = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await unlock(page);
    await userEvent.click(await see(page, 'Proveedor de nómina'));
    await see(page, 'nomina@acme.co');
  },
};
export const ItemOpen = atWidth(itemOpen, WIDE);
export const ItemOpenPhone = atWidth(itemOpen, NARROW);

const settings = {
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await unlock(page);
    await see(page, 'Banco Andino');
    await click(page, 'Ajustes de la bóveda');
    await see(page, 'Abrir con passkey todavía no está disponible en esta cuenta');
  },
};
export const Settings = atWidth(settings, WIDE);
export const SettingsPhone = atWidth(settings, NARROW);

const empty = {
  parameters: { vault: { personal: 'empty' } },
  play: async ({ canvasElement }) => {
    const page = pageOf(canvasElement);

    await unlock(page);
    await see(page, 'Tu bóveda está vacía');
  },
};
export const Empty = atWidth(empty, WIDE);
export const EmptyPhone = atWidth(empty, NARROW);

/* What can go wrong */

const unsupported = {
  parameters: { vault: { personal: 'unsupported' } },
  play: async ({ canvasElement }) => {
    await see(pageOf(canvasElement), 'Este navegador no puede abrir la bóveda');
  },
};
export const Unsupported = atWidth(unsupported, WIDE);
export const UnsupportedPhone = atWidth(unsupported, NARROW);

const failed = {
  parameters: { vault: { personal: 'failed' } },
  play: async ({ canvasElement }) => {
    await see(pageOf(canvasElement), 'No pudimos traer tu bóveda');
  },
};
export const Failed = atWidth(failed, WIDE);
export const FailedPhone = atWidth(failed, NARROW);

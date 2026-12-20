/** Why a vault operation stopped. A screen chooses its text by `code`; the message never carries a secret. */
export const VAULT_CRYPTO_ERRORS = Object.freeze({
  unsupported: 'unsupported',
  unsupportedAlgorithm: 'unsupported_algorithm',
  malformed: 'malformed',
  wrongPhrase: 'wrong_phrase',
  wrongRecoveryKey: 'wrong_recovery_key',
  wrongPasskey: 'wrong_passkey',
  tampered: 'tampered',
  notMember: 'not_member',
});

export class VaultCryptoError extends Error {
  constructor(code, message = '') {
    super(message || code);
    this.name = 'VaultCryptoError';
    this.code = code;
  }
}

export const isVaultCryptoError = (error, code = null) =>
  error instanceof VaultCryptoError && (code === null || error.code === code);

/**
 * Opening the vault with a passkey through the WebAuthn PRF extension: the authenticator answers 32
 * bytes that only it can produce for a salt, and the vault derives from them the key of one more copy
 * of the private key. Where the browser or the authenticator has no PRF, the phrase is the way in.
 *
 * The challenge is made on the device: the answer is not an authentication for the server, it is a
 * secret for the device. The salt and the credential identifier are stored in clear with the copy.
 */
import { base64UrlToBytes, bytesToBase64Url, randomBytes } from './encoding.js';

const PRF_SALT_BYTES = 32;
const CHALLENGE_BYTES = 32;

export const PASSKEY_UNLOCK_ERRORS = Object.freeze({
  unsupported: 'unsupported',
  cancelled: 'cancelled',
  noPrf: 'no_prf',
  failed: 'failed',
});

/** Whether this browser could answer PRF. The authenticator may still not, which is only known when asked. */
export async function isPasskeyUnlockSupported(scope = globalThis) {
  const credential = scope?.PublicKeyCredential;

  if (!credential || !scope?.navigator?.credentials?.get) {
    return false;
  }

  if (typeof credential.getClientCapabilities !== 'function') {
    return true;
  }

  try {
    const capabilities = await credential.getClientCapabilities();

    return capabilities?.['extension:prf'] !== false;
  } catch (error) {
    return true;
  }
}

export const newPrfSalt = () => bytesToBase64Url(randomBytes(PRF_SALT_BYTES));

/**
 * Asks a passkey for its PRF secret.
 * @param {Object} args
 * @param {Array<{ credential_id: string, prf_salt: string }>} [args.unlocks] The copies stored for this vault; empty to
 *   enrol a passkey of the account (the browser offers the ones it has).
 * @param {string} [args.salt] The salt to evaluate when enrolling.
 * @param {string} [args.rpId] The relying party, when it is not the host of the page.
 * @returns {Promise<{ success: boolean, reason?: string, credentialId?: string, salt?: string, secret?: Uint8Array }>}
 */
export async function evaluatePasskeyPrf({ unlocks = [], salt = newPrfSalt(), rpId = undefined, scope = globalThis } = {}) {
  if (!(await isPasskeyUnlockSupported(scope))) {
    return { success: false, reason: PASSKEY_UNLOCK_ERRORS.unsupported };
  }

  const isEnrolling = !unlocks.length;
  const prf = isEnrolling
    ? { eval: { first: base64UrlToBytes(salt) } }
    : {
        evalByCredential: Object.fromEntries(
          unlocks.map((unlock) => [unlock.credential_id, { first: base64UrlToBytes(unlock.prf_salt) }]),
        ),
      };
  let credential;

  try {
    credential = await scope.navigator.credentials.get({
      publicKey: {
        challenge: randomBytes(CHALLENGE_BYTES),
        ...(rpId ? { rpId } : {}),
        userVerification: 'required',
        allowCredentials: unlocks.map((unlock) => ({ type: 'public-key', id: base64UrlToBytes(unlock.credential_id) })),
        extensions: { prf },
      },
    });
  } catch (error) {
    return {
      success: false,
      reason: error?.name === 'NotAllowedError' ? PASSKEY_UNLOCK_ERRORS.cancelled : PASSKEY_UNLOCK_ERRORS.failed,
    };
  }

  const first = credential?.getClientExtensionResults?.()?.prf?.results?.first;

  if (!first) {
    return { success: false, reason: PASSKEY_UNLOCK_ERRORS.noPrf };
  }

  const credentialId = bytesToBase64Url(new Uint8Array(credential.rawId));
  const used = unlocks.find((unlock) => unlock.credential_id === credentialId);

  return {
    success: true,
    credentialId,
    salt: isEnrolling ? salt : used?.prf_salt || '',
    secret: new Uint8Array(
      first instanceof ArrayBuffer ? first : first.buffer.slice(first.byteOffset, first.byteOffset + first.byteLength),
    ),
  };
}

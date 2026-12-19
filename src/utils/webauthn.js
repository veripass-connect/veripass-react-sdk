/**
 * Passkeys in the browser, without a library: turns the options the service sends (JSON with
 * base64url fields) into what `navigator.credentials` takes, and what the browser answers back
 * into JSON the service verifies.
 */
const PASSKEY_ERRORS = Object.freeze({
  unsupported: 'unsupported',
  cancelled: 'cancelled',
  alreadyRegistered: 'already_registered',
  wrongSite: 'wrong_site',
  failed: 'failed',
});

export { PASSKEY_ERRORS };

export function base64UrlToBytes(text) {
  const base64 = `${text || ''}`.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = globalThis.atob(padded);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return bytes;
}

export function bytesToBase64Url(buffer) {
  if (!buffer) {
    return undefined;
  }

  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let binary = '';

  for (let index = 0; index < bytes.length; index += 1) {
    binary += String.fromCharCode(bytes[index]);
  }

  return globalThis.btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const toDescriptor = (descriptor) => ({ ...descriptor, id: base64UrlToBytes(descriptor.id) });

/** Options of `POST /security/passkey/registration/options` for `navigator.credentials.create`. */
export function toCreationOptions(options) {
  return {
    ...options,
    challenge: base64UrlToBytes(options.challenge),
    user: { ...options.user, id: base64UrlToBytes(options.user.id) },
    excludeCredentials: (options.excludeCredentials || []).map(toDescriptor),
  };
}

/** Options of `POST /security/passkey/authentication/options` for `navigator.credentials.get`. */
export function toRequestOptions(options) {
  return {
    ...options,
    challenge: base64UrlToBytes(options.challenge),
    allowCredentials: (options.allowCredentials || []).map(toDescriptor),
  };
}

/** What the browser answered, as the JSON the service verifies. Works for a new passkey and for a sign-in. */
export function credentialToJSON(credential) {
  const response = credential.response || {};
  const answer = {
    clientDataJSON: bytesToBase64Url(response.clientDataJSON),
  };

  if (response.attestationObject) {
    answer.attestationObject = bytesToBase64Url(response.attestationObject);
    answer.transports = typeof response.getTransports === 'function' ? response.getTransports() : undefined;
  }

  if (response.authenticatorData) {
    answer.authenticatorData = bytesToBase64Url(response.authenticatorData);
    answer.signature = bytesToBase64Url(response.signature);
    answer.userHandle = response.userHandle ? bytesToBase64Url(response.userHandle) : undefined;
  }

  return {
    id: credential.id,
    rawId: bytesToBase64Url(credential.rawId),
    type: credential.type,
    response: answer,
    authenticatorAttachment: credential.authenticatorAttachment || undefined,
    clientExtensionResults:
      typeof credential.getClientExtensionResults === 'function' ? credential.getClientExtensionResults() : {},
  };
}

export function isPasskeySupported(scope = globalThis) {
  return Boolean(scope?.PublicKeyCredential && scope?.navigator?.credentials?.create && scope?.navigator?.credentials?.get);
}

/** Why the browser did not answer, as one of `PASSKEY_ERRORS`: what a screen needs to choose its text. */
export function describePasskeyError(error) {
  switch (error?.name) {
    case 'NotAllowedError':
    case 'AbortError':
      return PASSKEY_ERRORS.cancelled;
    case 'InvalidStateError':
      return PASSKEY_ERRORS.alreadyRegistered;
    case 'SecurityError':
      return PASSKEY_ERRORS.wrongSite;
    case 'NotSupportedError':
      return PASSKEY_ERRORS.unsupported;
    default:
      return PASSKEY_ERRORS.failed;
  }
}

async function ask({ method, publicKey, scope }) {
  if (!isPasskeySupported(scope)) {
    return { success: false, reason: PASSKEY_ERRORS.unsupported, response: null };
  }

  try {
    const credential = await scope.navigator.credentials[method]({ publicKey });

    if (!credential) {
      return { success: false, reason: PASSKEY_ERRORS.cancelled, response: null };
    }

    return { success: true, reason: null, response: credentialToJSON(credential) };
  } catch (error) {
    return { success: false, reason: describePasskeyError(error), response: null };
  }
}

/** Creates a passkey on this device. Never throws: answers `{ success, reason, response }`. */
export function createPasskey(options, scope = globalThis) {
  return ask({ method: 'create', publicKey: toCreationOptions(options), scope });
}

/** Asks this device for a passkey it holds. Never throws: answers `{ success, reason, response }`. */
export function getPasskey(options, scope = globalThis) {
  return ask({ method: 'get', publicKey: toRequestOptions(options), scope });
}

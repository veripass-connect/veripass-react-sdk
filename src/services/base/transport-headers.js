/**
 * The headers of the Veripass contracts and what the transport keeps from an answer.
 * Pure functions: nothing here touches the network, the storage or React.
 */
export const VERIPASS_HEADERS = Object.freeze({
  authContract: 'x-veripass-auth-contract',
  tokenContract: 'x-veripass-token-contract',
  ticket: 'x-veripass-ticket',
  device: 'x-veripass-device',
  locale: 'x-veripass-locale',
});

export const AUTH_CONTRACTS = Object.freeze({ legacy: null, v2: 'v2' });
export const TOKEN_CONTRACTS = Object.freeze({ single: null, rotating: 2 });
export const NEW_DEVICE = 'new';
/** The header of the proof that this browser holds its key (RFC 9449). */
export const KEY_PROOF_HEADER = 'DPoP';

/** The access token a request carries in `Authorization: Bearer`, or null. */
export function bearerTokenOf(headers) {
  const value = headers?.Authorization || headers?.authorization || headers?.get?.('Authorization');
  const [scheme, token] = typeof value === 'string' ? value.split(' ') : [];

  return `${scheme}`.toLowerCase() === 'bearer' && token ? token : null;
}

const DEVICE_TOKEN_PREFIX = 'vdv_';

function readHeader(headers, name) {
  if (!headers) {
    return null;
  }

  if (typeof headers.get === 'function') {
    return headers.get(name) || null;
  }

  const wanted = name.toLowerCase();
  const found = Object.keys(headers).find((key) => key.toLowerCase() === wanted);

  return found ? headers[found] : null;
}

/**
 * Whether a request acts for the person in front of the screen: when the call asks for it, and on
 * every call of a host that opted into the auth contract v2 unless the call says `session: false`.
 */
export function carriesThePerson({ session, config = {} } = {}) {
  if (session !== undefined && session !== null) {
    return Boolean(session);
  }

  return config.authContract === AUTH_CONTRACTS.v2;
}

/**
 * The headers a request adds for the contracts the host opted into. With no opt-in it returns an
 * empty object: the request is the one the SDK always sent.
 *
 * @param {Object} input
 * @param {Object} input.config What `configureVeripass` holds (`authContract`, `tokenContract`, `rememberDevice`, `locale`).
 * @param {string|null} input.ticket The access ticket waiting to be spent, if any.
 * @param {string|null} input.deviceToken The token of this browser, if the service gave one before.
 * @param {boolean} input.isSession True when the request carries the person's session.
 * @param {boolean} input.wantsTicket True when the request acts for a person: with their session, or with
 *   the ticket while they have none (joining an organization, registering in a product).
 */
export function buildContractHeaders({
  config = {},
  ticket = null,
  deviceToken = null,
  isSession = false,
  wantsTicket = false,
} = {}) {
  const headers = {};

  if (config.authContract === AUTH_CONTRACTS.v2) {
    headers[VERIPASS_HEADERS.authContract] = AUTH_CONTRACTS.v2;
  }

  if (Number(config.tokenContract) === TOKEN_CONTRACTS.rotating) {
    headers[VERIPASS_HEADERS.tokenContract] = `${TOKEN_CONTRACTS.rotating}`;
  }

  if (config.rememberDevice) {
    headers[VERIPASS_HEADERS.device] = deviceToken || NEW_DEVICE;
  }

  const locale = typeof config.locale === 'string' ? config.locale.trim().slice(0, 2).toLowerCase() : '';

  if (/^[a-z]{2}$/.test(locale)) {
    headers[VERIPASS_HEADERS.locale] = locale;
  }

  // A ticket stands in for the session a person does not have yet. With a session it is not sent.
  if (ticket && wantsTicket && !isSession) {
    headers[VERIPASS_HEADERS.ticket] = ticket;
  }

  return headers;
}

/**
 * What an answer carries for the next request: the next ticket (header first, then the body),
 * the token of this browser and the refresh token. Each is null when the answer does not bring it.
 */
export function readTransportState({ headers = null, data = null } = {}) {
  const result = data && typeof data === 'object' ? data.result : null;
  const deviceToken = typeof result?.device_token === 'string' ? result.device_token : null;

  return {
    ticket: readHeader(headers, VERIPASS_HEADERS.ticket) || (typeof result?.ticket === 'string' ? result.ticket : null),
    deviceToken: deviceToken && deviceToken.startsWith(DEVICE_TOKEN_PREFIX) ? deviceToken : null,
    refreshToken: typeof result?.refresh_token === 'string' ? result.refresh_token : null,
  };
}

/** Seconds to wait before trying again, from `Retry-After` (seconds or a date), or null. */
export function readRetryAfterSeconds(headers, now = Date.now()) {
  const value = readHeader(headers, 'retry-after');

  if (value === null || value === undefined || value === '') {
    return null;
  }

  if (/^\d+$/.test(`${value}`.trim())) {
    return Number(value);
  }

  const date = Date.parse(value);

  return Number.isNaN(date) ? null : Math.max(0, Math.ceil((date - now) / 1000));
}

/**
 * Whether a 401 asks the person to prove who they are again (RFC 9470), and within how long.
 * Returns `{ maxAgeSeconds }` or null.
 */
export function readStepUpChallenge({ status, headers } = {}) {
  if (status !== 401) {
    return null;
  }

  const challenge = `${readHeader(headers, 'www-authenticate') || ''}`;

  if (!/error="?insufficient_user_authentication"?/i.test(challenge)) {
    return null;
  }

  const maxAge = challenge.match(/max_age="?(\d+)"?/i);

  return { maxAgeSeconds: maxAge ? Number(maxAge[1]) : null };
}

/**
 * The answer of a failed request, in the envelope every service method returns, plus a `transport`
 * note the screens read instead of parsing headers: the status, how long to wait and whether the
 * person must prove who they are again.
 */
export function describeFailure(error) {
  const isTimeout = error?.code === 'ECONNABORTED' || `${error?.message || ''}`.toLowerCase().includes('timeout');

  if (isTimeout) {
    return {
      success: false,
      isTimeout: true,
      message: 'The request took too long to complete (timeout).',
      code: error?.code || 'ECONNABORTED',
    };
  }

  const response = error?.response;

  if (!response) {
    return { success: false, isNetworkError: true, message: 'The service could not be reached.', result: null };
  }

  const body = response.data && typeof response.data === 'object' ? response.data : { success: false, result: null };

  return {
    ...body,
    success: false,
    status: body.status || response.status,
    transport: {
      status: response.status,
      retryAfterSeconds: readRetryAfterSeconds(response.headers),
      stepUp: readStepUpChallenge({ status: response.status, headers: response.headers }),
    },
  };
}

import { fill } from '../../auth/access/shared/access.copy.js';
import { PROOF_METHODS, countryOf, deviceOf } from '../account/shared/security-flow.js';

/** The `type` of the notification veripass.me receives when a sign-in asks for approval. */
export const SIGN_IN_APPROVAL_PUSH_TYPE = 'sign_in_approval';

const PENDING = 'pending';
const NOT_FOUND = 404;

/**
 * The request a notification points to: its `approval_id` when it is a sign-in approval, else null.
 * Takes the payload itself or a notification that carries it in `data`.
 */
export function approvalIdOf(notification) {
  const payload = notification?.data && typeof notification.data === 'object' ? notification.data : notification;

  if (!payload || payload.type !== SIGN_IN_APPROVAL_PUSH_TYPE) {
    return null;
  }

  return typeof payload.approval_id === 'string' && payload.approval_id ? payload.approval_id : null;
}

/**
 * The entry to open for a request read by its id. A pending request opens to choose; a decided,
 * expired or missing one opens closed, so the screen says it was already answered or expired.
 * Null when the read failed for another reason (no connection): nothing opens.
 */
export function focusedEntryOf(answer, approvalId) {
  if (Number(answer?.status) === NOT_FOUND) {
    return { id: approvalId, closed: 'answered' };
  }

  const request = answer?.success ? answer.result?.items?.[0] || answer.result : null;

  if (!request?.id) {
    return null;
  }

  const status = request.status?.name || request.status || PENDING;

  return status === PENDING ? request : { ...request, closed: status };
}

/**
 * The way approving asks the person to prove it is them: the first one the proof dialog offers (a
 * passkey this device can use, then the authenticator app, then a code or the password), never a
 * recovery code. Null when the ways are not known.
 */
export function approvalProofOf(methods = []) {
  return (methods || []).find((entry) => entry?.method && entry.method !== PROOF_METHODS.recoveryCode) || null;
}

/** The text of the button that approves and the line under it, for the way it will ask. */
export function approveCopyOf(copy, proof) {
  const named = proof ? copy.approveWith?.[proof.method] : null;

  return named ? { label: named.label, hint: named.hint } : { label: copy.approve, hint: copy.approveHint };
}

/** The device of a request in words: «Chrome on Windows». Never its address. */
export function requestDeviceOf(request, copy) {
  const { browser, system } = deviceOf(request?.requester?.user_agent);

  if (browser && system) {
    return fill(copy.device, { browser, system });
  }

  return browser || system || copy.unknownDevice;
}

/**
 * Where a request comes from, as the card lists it: device, country, the product and organization it
 * signs in to, and when. A fact the server did not send (no country, no names) is left out, never shown empty.
 */
export function requestFactsOf({ request, copy, locale = 'en' }) {
  const facts = [
    { key: 'where', label: copy.facts.where, value: requestDeviceOf(request, copy) },
    { key: 'from', label: copy.facts.from, value: countryOf(request?.requester?.country, locale) },
    {
      key: 'into',
      label: copy.facts.into,
      value: [request?.application_name, request?.organization_name].filter(Boolean).join(', '),
    },
    { key: 'when', label: copy.facts.when, value: copy.justNow },
  ];

  return facts.filter((fact) => Boolean(fact.value));
}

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

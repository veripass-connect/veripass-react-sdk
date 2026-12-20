import BaseApi from '../../base/api.service';
import { readEventStream, streamHeadersOf } from '../../base/event-stream';

/** What the screen that waits hears on its stream. */
export const SIGN_IN_APPROVAL_EVENTS = Object.freeze({
  pending: 'pending',
  approved: 'approved',
  denied: 'denied',
  cancelled: 'cancelled',
  expired: 'expired',
  error: 'error',
});

/** What veripass.me hears on the stream it keeps open. */
export const SIGN_IN_APPROVAL_PHONE_EVENTS = Object.freeze({
  requested: 'veripass.signin.approval.requested',
  closed: 'veripass.signin.approval.closed',
});

/** Why a request was cancelled (`cancelled.reason`). */
export const SIGN_IN_APPROVAL_CANCEL_REASONS = Object.freeze({
  wrongNumber: 'wrong_number',
  replaced: 'replaced',
  refused: 'refused',
  completed: 'completed',
});

const TICKET_HEADER = 'x-veripass-second-factor-ticket';

/**
 * Approving a sign-in from veripass.me. The screen that signs in asks for an approval with its ticket
 * and waits on a stream; the phone of the person hears of it, shows three numbers and decides.
 */
export default class SignInApprovalService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || '';
    this.serviceEndpoints = {
      baseUrlProduction: process.env.VERIPASS_PRODUCTION_SERVICE_URL,
      baseUrlDevelopment: process.env.VERIPASS_DEVELOPMENT_SERVICE_URL,
      baseUrlLocal: process.env.VERIPASS_LOCAL_SERVICE_URL,
      request: '/security/signin/second-factor/approval',
      stream: '/security/signin/second-factor/approval/stream',
      get: '/security/sign-in-approval/',
      decision: '/security/sign-in-approval/decision',
      phoneStream: '/user/disclosure-request/stream',
    };
    this.settings = args?.settings || {};
  }

  /**
   * From the screen that signs in: `{ ticket }` answers `{ id, number, expires_at }`. Asking again cancels
   * the previous one. Not named `request`: that is the method of `BaseApi` that builds every call.
   */
  async requestApproval({ ticket }) {
    return super.post({ ticket }, { endpoint: this.serviceEndpoints.request, ...this.settings });
  }

  /**
   * Waits for the decision with the ticket in a header, never in the address. `onEvent({ name, data })`
   * receives `pending`, then `approved` (with the answer of a finished sign-in), `denied`, `cancelled`
   * (with `reason`) or `expired`. The stream reads the stored request, so reconnecting is safe.
   */
  async watch({ approvalId, ticket, signal, onEvent }) {
    const url = `${this.urlBuilder({ endpoint: this.serviceEndpoints.stream })}?approval_id=${encodeURIComponent(approvalId)}`;
    const headers = await streamHeadersOf({
      service: this,
      settings: { ...this.settings, headers: { [TICKET_HEADER]: ticket } },
      url,
    });

    return readEventStream({ url, headers, signal, onEvent });
  }

  /** From veripass.me: one request (`id` with `search`) or the ones waiting (`pending`). Never the right number. */
  async get({ queryselector = 'pending', ...query } = {}) {
    return super.getByParameters(
      { queryselector, ...query },
      { endpoint: this.serviceEndpoints.get, ...this.settings, session: true },
    );
  }

  /** From veripass.me: `{ id, decision: 'approve' | 'deny', number }`. Asks for a recent proof of identity. */
  async decide({ id, decision, number = undefined }) {
    return super.post(
      { id, decision, ...(number === undefined ? {} : { number }) },
      { endpoint: this.serviceEndpoints.decision, ...this.settings, session: true },
    );
  }

  /** From veripass.me: the stream of the person, where requests and their closing arrive. */
  async watchRequests({ signal, onEvent }) {
    const url = this.urlBuilder({ endpoint: this.serviceEndpoints.phoneStream });
    const headers = await streamHeadersOf({ service: this, settings: { ...this.settings, session: true }, url });

    return readEventStream({ url, headers, signal, onEvent });
  }
}

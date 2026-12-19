import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useIsAlive, useVerificationBase, useVerificationEvents } from './shared/useVerificationBase.hook';
import {
  ASSISTANT_VIEWS,
  LOAD_STATES,
  PART_STATES,
  VERIFICATION_EVENTS,
  VERIFICATION_PARTS,
  entryViewOf,
  firstPendingPartOf,
  nextViewOf,
  partsOf,
  readStatus,
  resultKindOf,
  withUnavailable,
} from './shared/verification-flow';
import { usePersonVerificationStatus } from './status/usePersonVerificationStatus.hook';

export const SEND_FAILURES = Object.freeze({ limited: 'limited', failed: 'failed' });

const STATUS_TOO_MANY = 429;
const NOT_SENDING = Object.freeze({ isBusy: false, failure: '' });

/**
 * The assistant that verifies the signed-in person: which screen is on, what each step does when
 * it ends and sending the case to be decided. Each step keeps its own state in its own hook
 * (`usePersonVerificationData`, `usePersonVerificationDocument`, `useFaceCapture`); this one
 * joins them.
 *
 * Where documents cannot be read or faces cannot be enrolled, the steps that depend on them are
 * skipped and the person ends identified, not verified. Nothing here says otherwise.
 *
 * @param {Object} [args]
 * @param {Object} [args.services] Stand-ins of the services (tests, stories).
 * @param {string} [args.apiKey] Key of the product, when its services ask for one.
 * @param {string} [args.environment] Environment of the services.
 * @param {Object} [args.proof] `{ guard }` of a host that already has a "Confirm it is you".
 * @param {Function} [args.onEvent] Called with `{ action, namespace, payload }` at each step that ends.
 * @param {Function} [args.onFinished] Called with `{ level, isVerified }` once the case was sent and decided.
 * @param {Function} [args.onClose] What leaves the assistant, answered back as `close`.
 */
export function usePersonVerification({ onEvent = null, onFinished = null, onClose = null, ...args } = {}) {
  const base = useVerificationBase(args);
  const emit = useVerificationEvents(onEvent);
  const record = usePersonVerificationStatus({ services: base.services });
  const [view, setView] = useState('');
  const [unavailable, setUnavailable] = useState([]);
  const [sending, setSending] = useState(NOT_SENDING);
  const [faceCheck, setFaceCheck] = useState({ round: 0, isFailed: false });
  const off = useRef([]);
  const isAlive = useIsAlive();
  const { services } = base;
  const { status, biometrics, apply, reload } = record;
  const parts = useMemo(() => withUnavailable(record.parts, unavailable), [record.parts, unavailable]);

  useEffect(() => {
    if (record.state === LOAD_STATES.ready && !view) {
      setView(entryViewOf({ status, parts }));
    }
  }, [record.state, status, parts, view]);

  /** The screen that follows, read from what the service just answered and not from the last render. */
  const viewAfter = useCallback(
    (known) => nextViewOf({ status: known.status, parts: withUnavailable(partsOf(known), off.current) }),
    [],
  );

  const markUnavailable = useCallback((names) => {
    off.current = [...new Set([...off.current, ...names])];
    setUnavailable(off.current);
  }, []);

  const start = useCallback(() => {
    emit(VERIFICATION_EVENTS.started);
    setView(ASSISTANT_VIEWS.data);
  }, [emit]);

  const dataSaved = useCallback(
    (saved) => {
      apply(saved);
      emit(VERIFICATION_EVENTS.dataSaved);
      setView(viewAfter({ status: saved, biometrics }));
    },
    [apply, emit, viewAfter, biometrics],
  );

  const documentRead = useCallback(() => {
    emit(VERIFICATION_EVENTS.documentRead);
    setView(viewAfter({ status, biometrics }));
  }, [emit, viewAfter, status, biometrics]);

  /** Without an engine that reads documents there is none that compares faces either. */
  const documentUnavailable = useCallback(() => {
    markUnavailable([VERIFICATION_PARTS.document, VERIFICATION_PARTS.face]);
    setView(viewAfter({ status, biometrics }));
  }, [markUnavailable, viewAfter, status, biometrics]);

  const faceEnrolled = useCallback(() => {
    setFaceCheck((current) => ({ ...current, isFailed: false }));
    emit(VERIFICATION_EVENTS.faceEnrolled);
  }, [emit]);

  /**
   * After a face the verification is read again. When it cannot be read, or it still asks for the
   * face, the step says it could not load, offers to try again and starts its capture over.
   */
  const faceDone = useCallback(async () => {
    const known = await reload();

    if (!isAlive.current) {
      return;
    }

    const next = known ? viewAfter(known) : '';

    if (!next || next === ASSISTANT_VIEWS.face) {
      setFaceCheck((current) => ({ round: current.round + 1, isFailed: true }));
      return;
    }

    setFaceCheck((current) => ({ ...current, isFailed: false }));
    setView(next);
  }, [reload, isAlive, viewAfter]);

  const faceUnavailable = useCallback(() => {
    markUnavailable([VERIFICATION_PARTS.face]);
    setView(viewAfter({ status, biometrics }));
  }, [markUnavailable, viewAfter, status, biometrics]);

  const submit = useCallback(async () => {
    setSending({ isBusy: true, failure: '' });

    const answer = await services.personVerificationService.submit({ consent: true });
    const decided = readStatus(answer);

    if (!isAlive.current) {
      return;
    }

    if (!decided.ok) {
      const isLimited = Number(answer?.status) === STATUS_TOO_MANY;

      setSending({ isBusy: false, failure: isLimited ? SEND_FAILURES.limited : SEND_FAILURES.failed });
      return;
    }

    apply(decided);
    setSending(NOT_SENDING);
    emit(VERIFICATION_EVENTS.submitted, { level: decided.level, is_verified: decided.isVerified });
    setView(ASSISTANT_VIEWS.result);
    onFinished?.({ level: decided.level, isVerified: decided.isVerified });
  }, [services, isAlive, apply, emit, onFinished]);

  /** From "One step is missing" to the step that is missing. */
  const resume = useCallback(() => {
    const pending = firstPendingPartOf(parts);

    setView(pending ? ASSISTANT_VIEWS[pending] : viewAfter({ status, biometrics }));
  }, [parts, viewAfter, status, biometrics]);

  const canReadDocument = parts.document !== PART_STATES.unavailable;

  return {
    state: record.state,
    view,
    status,
    parts,
    resultKind: resultKindOf({ status, parts }),
    sending,
    services,
    guard: base.guard,
    proofDialog: base.proofDialog,
    applyStatus: apply,
    reload,
    go: setView,
    start,
    dataSaved,
    documentRead,
    documentUnavailable,
    faceEnrolled,
    faceDone,
    faceUnavailable,
    faceRound: faceCheck.round,
    isFaceCheckFailed: faceCheck.isFailed,
    backFromFace: () => {
      setFaceCheck((current) => ({ ...current, isFailed: false }));
      setView(canReadDocument ? ASSISTANT_VIEWS.document : ASSISTANT_VIEWS.data);
    },
    submit,
    resume,
    close: onClose,
    emit,
  };
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { mediaOf, useIsAlive } from '../shared/useVerificationBase.hook';
import {
  DOCUMENT_OUTCOMES,
  DOCUMENT_SIDES,
  MEDIA_PROBLEMS,
  SAMPLE_LIMITS,
  VERIFICATION_PARTS,
  documentSidesOf,
  fitsSample,
  partsOf,
  PART_STATES,
  readDocumentAnswer,
} from '../shared/verification-flow';

export const DOCUMENT_VIEWS = Object.freeze({ capture: 'capture', reading: 'reading', read: 'read', mismatch: 'mismatch' });
export const DOCUMENT_STAGES = Object.freeze({ empty: 'empty', live: 'live', taken: 'taken', kept: 'kept' });
export const DOCUMENT_PROBLEMS = Object.freeze({
  ...DOCUMENT_OUTCOMES,
  fileTooLarge: 'file_too_large',
  notImage: 'not_image',
  cameraFailed: 'camera_failed',
});

const DOCUMENT_SIDE_PIXELS = 1600;
/** After these the pictures were the problem: they are taken again. */
const RETAKE_AFTER = [
  DOCUMENT_OUTCOMES.unread,
  DOCUMENT_OUTCOMES.wrongKind,
  DOCUMENT_OUTCOMES.altered,
  DOCUMENT_OUTCOMES.expired,
  DOCUMENT_OUTCOMES.tooLarge,
];

const previewOf = (base64) => `data:image/jpeg;base64,${base64}`;

function firstViewOf(status) {
  if (!status?.document) {
    return DOCUMENT_VIEWS.capture;
  }

  const isDone = partsOf({ status })[VERIFICATION_PARTS.document] === PART_STATES.done;
  const { number, names, birthDate } = status.document.matches;

  if (isDone) {
    return DOCUMENT_VIEWS.read;
  }

  return number && names && birthDate ? DOCUMENT_VIEWS.capture : DOCUMENT_VIEWS.mismatch;
}

/**
 * The document of a person: a picture of each side, from the camera or from a file, made small
 * enough before it is sent, and what the service read of it.
 *
 * @param {Object} args
 * @param {Object} args.services What `useVerificationServices` answers.
 * @param {Object} args.status The verification as `usePersonVerificationStatus` answers it.
 * @param {Object} [args.media] Stand-in of the camera and the files (tests, stories).
 * @param {Function} [args.onStatus] Called with the verification every time the service answers one.
 * @param {Function} [args.onUnavailable] Called when documents cannot be read here.
 */
export function usePersonVerificationDocument({ services, status, media = null, onStatus = null, onUnavailable = null }) {
  const source = mediaOf(media);
  const sides = useMemo(() => documentSidesOf(status?.person?.documentType), [status?.person?.documentType]);
  const [view, setView] = useState(() => firstViewOf(status));
  const [shots, setShots] = useState({});
  const [side, setSide] = useState(DOCUMENT_SIDES.front);
  const [stage, setStage] = useState(DOCUMENT_STAGES.empty);
  const [pending, setPending] = useState(null);
  const [hasConsent, setHasConsent] = useState(false);
  const [problem, setProblem] = useState('');
  const [isOpening, setIsOpening] = useState(false);
  const videoRef = useRef(null);
  const stream = useRef(null);
  const isAlive = useIsAlive();

  const closeCamera = useCallback(() => {
    source.release(stream.current);
    stream.current = null;
  }, [source]);

  useEffect(() => closeCamera, [closeCamera]);

  useEffect(() => {
    if (stage === DOCUMENT_STAGES.live) {
      source.attach(videoRef.current, stream.current);
    }
  }, [stage, source]);

  const openCamera = useCallback(async () => {
    setProblem('');
    setPending(null);
    setIsOpening(true);

    const opened = await source.openCamera({ facing: 'environment' });

    if (!isAlive.current) {
      source.release(opened.stream);
      return;
    }

    setIsOpening(false);

    if (!opened.ok) {
      setStage(DOCUMENT_STAGES.empty);
      setProblem(DOCUMENT_PROBLEMS.cameraFailed);
      return;
    }

    stream.current = opened.stream;
    setStage(DOCUMENT_STAGES.live);
  }, [source, isAlive]);

  const take = useCallback((picture) => {
    setPending(picture);
    setStage(DOCUMENT_STAGES.taken);
    setProblem('');
  }, []);

  const shoot = useCallback(() => {
    const frame = source.grabFrame(videoRef.current, { maxSide: DOCUMENT_SIDE_PIXELS, maxBytes: SAMPLE_LIMITS.documentBytes });

    if (!frame) {
      return;
    }

    closeCamera();
    take({ base64: frame.base64, preview: previewOf(frame.base64) });
  }, [source, closeCamera, take]);

  const pick = useCallback(
    async (file) => {
      if (!file) {
        return;
      }

      closeCamera();

      const picture = await source.imageOfFile(file, { maxSide: DOCUMENT_SIDE_PIXELS, maxBytes: SAMPLE_LIMITS.documentBytes });

      if (!isAlive.current) {
        return;
      }

      if (!picture.ok) {
        setStage(DOCUMENT_STAGES.empty);
        setProblem(picture.problem === MEDIA_PROBLEMS.notImage ? DOCUMENT_PROBLEMS.notImage : DOCUMENT_PROBLEMS.fileTooLarge);
        return;
      }

      take({ base64: picture.base64, preview: picture.preview });
    },
    [source, closeCamera, take, isAlive],
  );

  const keep = useCallback(() => {
    if (!pending) {
      return;
    }

    const kept = { ...shots, [side]: pending };
    const next = sides.find((name) => !kept[name]);

    setShots(kept);
    setPending(null);
    setSide(next || side);
    setStage(next ? DOCUMENT_STAGES.empty : DOCUMENT_STAGES.kept);
  }, [pending, shots, side, sides]);

  const retakeAll = useCallback(() => {
    closeCamera();
    setShots({});
    setPending(null);
    setSide(DOCUMENT_SIDES.front);
    setStage(DOCUMENT_STAGES.empty);
    setView(DOCUMENT_VIEWS.capture);
  }, [closeCamera]);

  const images = sides.map((name) => shots[name]?.base64).filter(Boolean);
  const canSend = hasConsent && images.length === sides.length;

  const send = useCallback(async () => {
    if (!canSend) {
      return;
    }

    // Nothing heavier than the service takes leaves the browser.
    if (!images.every((image) => fitsSample(image, SAMPLE_LIMITS.documentBytes))) {
      retakeAll();
      setProblem(DOCUMENT_PROBLEMS.tooLarge);
      return;
    }

    setProblem('');
    setView(DOCUMENT_VIEWS.reading);

    const read = readDocumentAnswer(await services.personVerificationService.readDocument({ consent: true, images }));

    if (!isAlive.current) {
      return;
    }

    if (read.status) {
      onStatus?.(read.status);
    }

    if (read.outcome === DOCUMENT_OUTCOMES.read) {
      setView(DOCUMENT_VIEWS.read);
      return;
    }

    if (read.outcome === DOCUMENT_OUTCOMES.mismatch) {
      setView(DOCUMENT_VIEWS.mismatch);
      return;
    }

    if (RETAKE_AFTER.includes(read.outcome)) {
      retakeAll();
    }

    setView(DOCUMENT_VIEWS.capture);
    setProblem(read.outcome);

    if (read.outcome === DOCUMENT_OUTCOMES.unavailable) {
      onUnavailable?.();
    }
  }, [canSend, images, services, isAlive, onStatus, onUnavailable, retakeAll]);

  return {
    view,
    sides,
    side,
    stage,
    shots,
    pending,
    hasConsent,
    problem,
    isOpening,
    canSend,
    videoRef,
    setHasConsent,
    openCamera,
    shoot,
    pick,
    keep,
    retakeAll,
    send,
  };
}

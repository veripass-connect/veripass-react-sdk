import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { mediaOf, useIsAlive } from '../shared/useVerificationBase.hook';
import {
  FACE_POSITIONS,
  MEDIA_PROBLEMS,
  MODALITIES,
  SAMPLE_LIMITS,
  SAMPLE_OUTCOMES,
  START_OUTCOMES,
  fitsSample,
  isTooDark,
  readSampleAnswer,
  readStartAnswer,
  ringMarksOf,
  secondsUntil,
} from '../shared/verification-flow';

export const FACE_PHASES = Object.freeze({
  before: 'before',
  opening: 'opening',
  capturing: 'capturing',
  checking: 'checking',
  passed: 'passed',
  failed: 'failed',
  spent: 'spent',
  expired: 'expired',
  unavailable: 'unavailable',
  error: 'error',
  limited: 'limited',
  noCamera: 'no_camera',
  denied: 'denied',
  off: 'off',
  gone: 'gone',
});

export const FACE_HELPS = Object.freeze({ dark: 'dark', far: 'far', many: 'many' });

const TICK_MILLISECONDS = 100;
const HOLD_MILLISECONDS = 2400;
const LIVE = [FACE_PHASES.opening, FACE_PHASES.capturing, FACE_PHASES.checking, FACE_PHASES.failed];

const PHASE_OF_START = Object.freeze({
  [START_OUTCOMES.cancelled]: FACE_PHASES.before,
  [START_OUTCOMES.notOffered]: FACE_PHASES.off,
  [START_OUTCOMES.unavailable]: FACE_PHASES.off,
  [START_OUTCOMES.limited]: FACE_PHASES.limited,
  [START_OUTCOMES.gone]: FACE_PHASES.gone,
});

const PHASE_OF_SAMPLE = Object.freeze({
  [SAMPLE_OUTCOMES.passed]: FACE_PHASES.passed,
  [SAMPLE_OUTCOMES.failed]: FACE_PHASES.failed,
  [SAMPLE_OUTCOMES.spent]: FACE_PHASES.spent,
  [SAMPLE_OUTCOMES.unavailable]: FACE_PHASES.unavailable,
  [SAMPLE_OUTCOMES.gone]: FACE_PHASES.gone,
  [SAMPLE_OUTCOMES.limited]: FACE_PHASES.limited,
});

const shareOf = (value) => Math.min(1, Math.max(0, Number(value) || 0));

function helpOf({ seen, luminance }) {
  if (Number(seen?.faces) > 1) {
    return FACE_HELPS.many;
  }

  if (seen?.isFar) {
    return FACE_HELPS.far;
  }

  return typeof luminance === 'number' && isTooDark(luminance) ? FACE_HELPS.dark : '';
}

/**
 * A face in front of the camera, one challenge at a time: the camera, the position asked at each
 * step, one frame per step in the order of the challenge, and what the service decided of them.
 *
 * There is no model of poses here. Each position is asked in words and held for a moment before
 * its frame is taken; the service judges the frames. A host that has a model hands it as
 * `poseDetector`: `({ video, position }) => ({ progress, faces, isFar })`, plain or as a promise,
 * with `progress` from 0 to 1 toward the position asked. The ring then follows the head and the
 * frame is taken when the position is reached.
 *
 * By default it enrols the face of the signed-in person. `start` and `complete` replace the two
 * calls: a challenge to confirm an action, or the pass of a link opened on another device.
 *
 * @param {Object} args
 * @param {Object} [args.services] What `useVerificationServices` answers. Needed without `start` and `complete`.
 * @param {Function} [args.guard] Asks for "Confirm it is you" when the service wants a recent proof.
 * @param {string} [args.locale] Language the challenge is written in.
 * @param {Function} [args.start] Answers the envelope of a new challenge.
 * @param {Function} [args.complete] `({ challengeId, frames })`: answers the envelope of the decision.
 * @param {Object} [args.media] Stand-in of the camera (tests, stories).
 * @param {Function} [args.poseDetector] See above.
 * @param {number} [args.holdMilliseconds=2400] How long a position is held without a `poseDetector`.
 * @param {boolean} [args.needsConsent=true] Whether `begin` waits for `setHasConsent(true)`.
 * @param {Function} [args.onPassed] Called with `{ challengeId }` once the service accepted the frames.
 * @param {Function} [args.onUnavailable] Called when faces are not offered here.
 * @param {Function} [args.onGone] Called when the challenge or the link behind it no longer exists.
 */
export function useFaceCapture({
  services = null,
  guard = null,
  locale = undefined,
  start = null,
  complete = null,
  media = null,
  poseDetector = null,
  holdMilliseconds = HOLD_MILLISECONDS,
  needsConsent = true,
  onPassed = null,
  onUnavailable = null,
  onGone = null,
}) {
  const source = mediaOf(media);
  const [phase, setPhase] = useState(FACE_PHASES.before);
  const [challenge, setChallenge] = useState(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [help, setHelp] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [failure, setFailure] = useState({ reason: '', attemptsLeft: 0 });
  const [hasVideo, setHasVideo] = useState(false);
  const [hasConsent, setHasConsent] = useState(!needsConsent);
  const videoRef = useRef(null);
  const stream = useRef(null);
  const phaseNow = useRef(FACE_PHASES.before);
  const run = useRef({ challenge: null, index: 0, share: 0, frames: [] });
  const isAlive = useIsAlive();

  const move = useCallback((next) => {
    phaseNow.current = next;
    setPhase(next);
  }, []);

  // A challenge that no longer exists is one whose time ran out, unless somebody else answers for what is behind it.
  const settledOf = useCallback((next) => (next === FACE_PHASES.gone && !onGone ? FACE_PHASES.expired : next), [onGone]);

  const closeCamera = useCallback(() => {
    source.release(stream.current);
    stream.current = null;
    setHasVideo(false);
  }, [source]);

  // The camera is let go when the screen goes away, not each time a host hands a new `media` object.
  const latestSource = useRef(source);

  useEffect(() => {
    latestSource.current = source;
  }, [source]);

  useEffect(() => () => latestSource.current.release(stream.current), []);

  useEffect(() => {
    if (hasVideo && LIVE.includes(phase)) {
      source.attach(videoRef.current, stream.current);
    }
  }, [hasVideo, phase, source]);

  const askStart = useCallback(() => {
    if (start) {
      return start();
    }

    const enrol = () => services.biometricService.startEnrolment({ modality: MODALITIES.face, consent: true, locale });

    return guard ? guard(enrol) : enrol();
  }, [start, services, guard, locale]);

  const askComplete = useCallback(
    (sample) =>
      complete
        ? complete(sample)
        : services.biometricService.completeFace({ challenge_id: sample.challengeId, frames: sample.frames }),
    [complete, services],
  );

  const restartRun = useCallback(() => {
    run.current = { ...run.current, index: 0, share: 0, frames: [] };
    setStepIndex(0);
    setProgress(0);
    setHelp('');
  }, []);

  const send = useCallback(async () => {
    const { challenge: asked, frames } = run.current;

    move(FACE_PHASES.checking);

    const read = readSampleAnswer(await askComplete({ challengeId: asked.id, frames }));

    if (!isAlive.current) {
      return;
    }

    const next = settledOf(PHASE_OF_SAMPLE[read.outcome] || FACE_PHASES.error);

    setFailure({ reason: read.reason, attemptsLeft: read.attemptsLeft });

    if (!LIVE.includes(next)) {
      closeCamera();
    }

    move(next);

    if (next === FACE_PHASES.passed) {
      onPassed?.({ challengeId: asked.id });
    }

    if (next === FACE_PHASES.gone) {
      onGone?.();
    }
  }, [move, askComplete, isAlive, closeCamera, settledOf, onPassed, onGone]);

  const tick = useCallback(async () => {
    const state = run.current;
    const video = videoRef.current;
    const left = secondsUntil(state.challenge.expiresAt);

    setSecondsLeft(left);

    if (state.challenge.expiresAt && left <= 0) {
      closeCamera();
      move(FACE_PHASES.expired);
      return;
    }

    const seen = poseDetector ? await poseDetector({ video, position: state.challenge.steps[state.index] }) : null;

    if (phaseNow.current !== FACE_PHASES.capturing) {
      return;
    }

    const trouble = helpOf({ seen, luminance: source.brightnessOf(video) });
    const held = Math.min(1, state.share + TICK_MILLISECONDS / Math.max(TICK_MILLISECONDS, holdMilliseconds));

    setHelp(trouble);

    // Whatever must be corrected stops the ring; the time of the challenge goes on.
    if (!trouble) {
      state.share = seen ? shareOf(seen.progress) : held;
    }

    setProgress(state.share);

    if (state.share < 1) {
      return;
    }

    const frame = source.grabFrame(video, { maxBytes: SAMPLE_LIMITS.frameBytes });

    // Nothing heavier than the service takes leaves the browser.
    if (!frame || !fitsSample(frame.base64, SAMPLE_LIMITS.frameBytes)) {
      return;
    }

    state.frames.push(frame.base64);
    state.index += 1;
    state.share = 0;

    if (state.index < state.challenge.steps.length) {
      setStepIndex(state.index);
      setProgress(0);
      return;
    }

    send();
  }, [poseDetector, source, holdMilliseconds, closeCamera, move, send]);

  // The clock reads the latest `tick` through a ref, so a host that hands new functions on every render does not restart it.
  const latestTick = useRef(tick);

  useEffect(() => {
    latestTick.current = tick;
  }, [tick]);

  useEffect(() => {
    if (phase !== FACE_PHASES.capturing) {
      return undefined;
    }

    let isTicking = false;
    const timer = setInterval(async () => {
      if (isTicking) {
        return;
      }

      isTicking = true;
      await latestTick.current();
      isTicking = false;
    }, TICK_MILLISECONDS);

    return () => clearInterval(timer);
  }, [phase]);

  const openCamera = useCallback(async () => {
    move(FACE_PHASES.opening);

    const opened = await source.openCamera({ facing: 'user' });

    if (!isAlive.current) {
      source.release(opened.stream);
      return false;
    }

    if (!opened.ok) {
      move(opened.problem === MEDIA_PROBLEMS.denied ? FACE_PHASES.denied : FACE_PHASES.noCamera);
      return false;
    }

    stream.current = opened.stream;
    setHasVideo(Boolean(opened.stream));

    return true;
  }, [move, source, isAlive]);

  /** Opens the camera first: without one, no challenge is spent and nobody is asked to prove who they are. */
  const begin = useCallback(async () => {
    if (!hasConsent || !(await openCamera())) {
      return;
    }

    const started = readStartAnswer(await askStart());

    if (!isAlive.current) {
      return;
    }

    if (started.outcome !== START_OUTCOMES.started) {
      const next = settledOf(PHASE_OF_START[started.outcome] || FACE_PHASES.error);

      closeCamera();
      move(next);

      if (next === FACE_PHASES.off) {
        onUnavailable?.();
      }

      if (next === FACE_PHASES.gone) {
        onGone?.();
      }

      return;
    }

    run.current = { challenge: started.challenge, index: 0, share: 0, frames: [] };
    setChallenge(started.challenge);
    setSecondsLeft(secondsUntil(started.challenge.expiresAt));
    restartRun();
    move(FACE_PHASES.capturing);
  }, [hasConsent, openCamera, askStart, isAlive, closeCamera, move, restartRun, settledOf, onUnavailable, onGone]);

  /** Another try on the same challenge while it has time left; a new challenge otherwise. */
  const retry = useCallback(async () => {
    const asked = run.current.challenge;
    const isOpen = asked && (!asked.expiresAt || secondsUntil(asked.expiresAt) > 0);

    if (!isOpen || [FACE_PHASES.spent, FACE_PHASES.expired, FACE_PHASES.limited].includes(phaseNow.current)) {
      begin();
      return;
    }

    if (!stream.current && !(await openCamera())) {
      return;
    }

    restartRun();
    move(FACE_PHASES.capturing);
  }, [begin, openCamera, restartRun, move]);

  const cancel = useCallback(() => {
    closeCamera();
    move(FACE_PHASES.before);
  }, [closeCamera, move]);

  const position = challenge?.steps[stepIndex] || '';
  const marks = useMemo(() => {
    const done = (challenge?.steps || []).slice(0, stepIndex).filter((step) => step !== FACE_POSITIONS.center);
    const isComplete = [FACE_PHASES.checking, FACE_PHASES.passed].includes(phase);
    const isAsking = phase === FACE_PHASES.capturing;

    return ringMarksOf({ done: isAsking || isComplete ? done : [], now: isAsking ? position : '', progress, isComplete });
  }, [challenge, stepIndex, phase, position, progress]);

  return {
    phase,
    position,
    stepIndex,
    stepCount: challenge?.steps.length || 0,
    progress,
    marks,
    help,
    secondsLeft,
    failure,
    hasVideo,
    hasConsent,
    videoRef,
    setHasConsent,
    begin,
    retry,
    cancel,
  };
}

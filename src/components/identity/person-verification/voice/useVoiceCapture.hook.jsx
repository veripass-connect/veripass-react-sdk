import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { mediaOf, useIsAlive } from '../shared/useVerificationBase.hook';
import {
  MEDIA_PROBLEMS,
  MODALITIES,
  SAMPLE_LIMITS,
  SAMPLE_OUTCOMES,
  START_OUTCOMES,
  fitsSample,
  readSampleAnswer,
  readStartAnswer,
  waveBarsOf,
} from '../shared/verification-flow';

export const VOICE_PHASES = Object.freeze({
  before: 'before',
  opening: 'opening',
  ready: 'ready',
  recording: 'recording',
  checking: 'checking',
  passed: 'passed',
  spent: 'spent',
  noMicrophone: 'no_microphone',
  denied: 'denied',
  off: 'off',
});

/** What is said under the wave when something went wrong and the person can try again. */
export const VOICE_TROUBLES = Object.freeze({
  rejected: 'rejected',
  tooLong: 'too_long',
  silent: 'silent',
  expired: 'expired',
  unavailable: 'unavailable',
  limited: 'limited',
  error: 'error',
});

const MAX_MILLISECONDS = 12000;
const WAVE_BARS = 44;
const CALM = Object.freeze({ kind: '', reason: '', attemptsLeft: 0 });

const TROUBLE_OF_START = Object.freeze({
  [START_OUTCOMES.limited]: VOICE_TROUBLES.limited,
  [START_OUTCOMES.gone]: VOICE_TROUBLES.expired,
  [START_OUTCOMES.error]: VOICE_TROUBLES.error,
});

const TROUBLE_OF_SAMPLE = Object.freeze({
  [SAMPLE_OUTCOMES.failed]: VOICE_TROUBLES.rejected,
  [SAMPLE_OUTCOMES.unavailable]: VOICE_TROUBLES.unavailable,
  [SAMPLE_OUTCOMES.gone]: VOICE_TROUBLES.expired,
  [SAMPLE_OUTCOMES.limited]: VOICE_TROUBLES.limited,
  [SAMPLE_OUTCOMES.error]: VOICE_TROUBLES.error,
});

/** After these a new challenge is needed: the one at hand no longer exists. */
const NEEDS_CHALLENGE = [VOICE_TROUBLES.expired];

/**
 * A voice, one challenge at a time: the microphone, one recording per phrase in the order of the
 * challenge, the wave of what is heard and what the service decided.
 *
 * By default it enrols the voice of the signed-in person. `start` and `complete` replace the two
 * calls for a challenge that confirms an action.
 *
 * @param {Object} args
 * @param {Object} [args.services] What `useVerificationServices` answers. Needed without `start` and `complete`.
 * @param {Function} [args.guard] Asks for "Confirm it is you" when the service wants a recent proof.
 * @param {string} [args.locale] Language the phrases are written in.
 * @param {Function} [args.start] Answers the envelope of a new challenge.
 * @param {Function} [args.complete] `({ challengeId, recordings })`: answers the envelope of the decision.
 * @param {Object} [args.media] Stand-in of the microphone (tests, stories).
 * @param {boolean} [args.needsConsent=true] Whether `begin` waits for `setHasConsent(true)`.
 * @param {boolean} [args.isRecordingAtOnce=false] Starts to record as soon as a phrase is on screen.
 * @param {number} [args.maxMilliseconds=12000] The longest a phrase is recorded before it stops by itself.
 * @param {Function} [args.onPassed] Called with `{ challengeId }` once the service accepted the recordings.
 * @param {Function} [args.onUnavailable] Called when voices are not offered here.
 */
export function useVoiceCapture({
  services = null,
  guard = null,
  locale = undefined,
  start = null,
  complete = null,
  media = null,
  needsConsent = true,
  isRecordingAtOnce = false,
  maxMilliseconds = MAX_MILLISECONDS,
  onPassed = null,
  onUnavailable = null,
}) {
  const source = mediaOf(media);
  const [phase, setPhase] = useState(VOICE_PHASES.before);
  const [challenge, setChallenge] = useState(null);
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [levels, setLevels] = useState([]);
  const [trouble, setTrouble] = useState(CALM);
  const [hasConsent, setHasConsent] = useState(!needsConsent);
  const stream = useRef(null);
  const take = useRef({ recorder: null, stopListening: null, timer: null });
  const recordings = useRef([]);
  const isAlive = useIsAlive();

  const stopTake = useCallback(() => {
    clearTimeout(take.current.timer);
    take.current.stopListening?.();
    take.current = { recorder: null, stopListening: null, timer: null };
  }, []);

  const closeMicrophone = useCallback(() => {
    stopTake();
    source.release(stream.current);
    stream.current = null;
  }, [source, stopTake]);

  useEffect(() => closeMicrophone, [closeMicrophone]);

  const askStart = useCallback(() => {
    if (start) {
      return start();
    }

    const enrol = () => services.biometricService.startEnrolment({ modality: MODALITIES.voice, consent: true, locale });

    return guard ? guard(enrol) : enrol();
  }, [start, services, guard, locale]);

  const askComplete = useCallback(
    (sample) =>
      complete
        ? complete(sample)
        : services.biometricService.completeVoice({ challenge_id: sample.challengeId, recordings: sample.recordings }),
    [complete, services],
  );

  const firstPhrase = useCallback(() => {
    recordings.current = [];
    setPhraseIndex(0);
    setLevels([]);
  }, []);

  const begin = useCallback(async () => {
    if (!hasConsent) {
      return;
    }

    setPhase(VOICE_PHASES.opening);
    setTrouble(CALM);

    const opened = stream.current ? { ok: true, stream: stream.current } : await source.openMicrophone();

    if (!isAlive.current) {
      source.release(opened.stream);
      return;
    }

    if (!opened.ok) {
      setPhase(opened.problem === MEDIA_PROBLEMS.denied ? VOICE_PHASES.denied : VOICE_PHASES.noMicrophone);
      return;
    }

    stream.current = opened.stream;

    const started = readStartAnswer(await askStart());

    if (!isAlive.current) {
      return;
    }

    if (started.outcome === START_OUTCOMES.started) {
      setChallenge(started.challenge);
      firstPhrase();
      setPhase(VOICE_PHASES.ready);
      return;
    }

    const isOff = [START_OUTCOMES.notOffered, START_OUTCOMES.unavailable].includes(started.outcome);

    if (isOff || started.outcome === START_OUTCOMES.cancelled) {
      closeMicrophone();
      setPhase(isOff ? VOICE_PHASES.off : VOICE_PHASES.before);
    }

    if (isOff) {
      onUnavailable?.();
      return;
    }

    if (started.outcome !== START_OUTCOMES.cancelled) {
      setTrouble({ ...CALM, kind: TROUBLE_OF_START[started.outcome] || VOICE_TROUBLES.error });
      setPhase(VOICE_PHASES.ready);
    }
  }, [hasConsent, source, isAlive, askStart, firstPhrase, closeMicrophone, onUnavailable]);

  const send = useCallback(async () => {
    setPhase(VOICE_PHASES.checking);

    const read = readSampleAnswer(await askComplete({ challengeId: challenge.id, recordings: recordings.current }));

    if (!isAlive.current) {
      return;
    }

    if (read.outcome === SAMPLE_OUTCOMES.passed) {
      closeMicrophone();
      setPhase(VOICE_PHASES.passed);
      onPassed?.({ challengeId: challenge.id });
      return;
    }

    if (read.outcome === SAMPLE_OUTCOMES.spent) {
      closeMicrophone();
      setTrouble({ kind: VOICE_TROUBLES.rejected, reason: read.reason, attemptsLeft: 0 });
      setPhase(VOICE_PHASES.spent);
      return;
    }

    firstPhrase();
    setTrouble({
      kind: TROUBLE_OF_SAMPLE[read.outcome] || VOICE_TROUBLES.error,
      reason: read.reason,
      attemptsLeft: read.attemptsLeft,
    });
    setPhase(VOICE_PHASES.ready);
  }, [askComplete, challenge, isAlive, closeMicrophone, firstPhrase, onPassed]);

  const finish = useCallback(async () => {
    const { recorder } = take.current;

    if (!recorder) {
      return;
    }

    stopTake();

    const recording = await recorder.stop();

    if (!isAlive.current) {
      return;
    }

    setLevels([]);

    // Nothing was heard (an audio context that never ran): the next tap on "Record again" starts it.
    if (!recording) {
      setTrouble({ ...CALM, kind: VOICE_TROUBLES.silent });
      setPhase(VOICE_PHASES.ready);
      return;
    }

    // Nothing heavier than the service takes leaves the browser.
    if (!fitsSample(recording, SAMPLE_LIMITS.recordingBytes)) {
      setTrouble({ ...CALM, kind: VOICE_TROUBLES.tooLong });
      setPhase(VOICE_PHASES.ready);
      return;
    }

    recordings.current = [...recordings.current, recording];

    if (recordings.current.length < challenge.steps.length) {
      setPhraseIndex(recordings.current.length);
      setPhase(VOICE_PHASES.ready);
      return;
    }

    send();
  }, [stopTake, isAlive, challenge, send]);

  const latestFinish = useRef(finish);

  useEffect(() => {
    latestFinish.current = finish;
  }, [finish]);

  /** Records the phrase on screen. After a failure that ended the challenge it asks for a new one first. */
  const record = useCallback(() => {
    if (!challenge || NEEDS_CHALLENGE.includes(trouble.kind)) {
      begin();
      return;
    }

    setTrouble(CALM);
    setLevels([]);
    take.current = {
      recorder: source.record(stream.current),
      stopListening: source.listen(stream.current, (level) => setLevels((heard) => [...heard.slice(-(WAVE_BARS - 1)), level])),
      timer: setTimeout(() => latestFinish.current(), maxMilliseconds),
    };
    setPhase(VOICE_PHASES.recording);
  }, [challenge, trouble.kind, begin, source, maxMilliseconds]);

  const isWaitingToRecord = isRecordingAtOnce && phase === VOICE_PHASES.ready && Boolean(challenge) && !trouble.kind;

  useEffect(() => {
    if (isWaitingToRecord) {
      record();
    }
  }, [isWaitingToRecord, phraseIndex, record]);

  const cancel = useCallback(() => {
    closeMicrophone();
    setTrouble(CALM);
    setChallenge(null);
    setPhase(VOICE_PHASES.before);
  }, [closeMicrophone]);

  const bars = useMemo(() => waveBarsOf(levels, WAVE_BARS), [levels]);

  return {
    phase,
    phrase: challenge?.steps[phraseIndex] || '',
    phraseIndex,
    phraseCount: challenge?.steps.length || 0,
    bars,
    trouble,
    hasConsent,
    setHasConsent,
    begin,
    record,
    finish,
    cancel,
  };
}

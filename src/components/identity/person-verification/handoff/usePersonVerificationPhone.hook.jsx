import { useCallback, useEffect, useRef, useState } from 'react';

import { useFaceCapture } from '../face/useFaceCapture.hook';
import { readOpenedHandoff, tokenOfFragment } from '../shared/verification-flow';

export const PHONE_VIEWS = Object.freeze({
  loading: 'loading',
  welcome: 'welcome',
  face: 'face',
  gone: 'gone',
  failed: 'failed',
});

const NOTHING = Object.freeze({ ok: false, isGone: true });

/**
 * The second device of a verification: it trades the secret of the link for a pass, shows how far
 * the person got and enrols their face with that pass.
 *
 * The secret is read from the fragment of the address and taken out of the address bar at once.
 * It and the pass live in the memory of this hook: they are never written to storage, never
 * logged and never put in a query string.
 *
 * @param {Object} args
 * @param {Object} args.services What `useVerificationServices` answers.
 * @param {string} [args.token] The secret, for a host that reads it by itself. By default it is read from the fragment.
 * @param {string} [args.locale] Language the challenge is written in.
 * @param {Object} [args.media] Stand-in of the camera (tests, stories).
 * @param {Function} [args.poseDetector] A model of poses of the host. See `useFaceCapture`.
 * @param {number} [args.holdMilliseconds] How long each position is held without a `poseDetector`.
 * @param {Function} [args.onEnrolled] Called once the face was enrolled.
 */
export function usePersonVerificationPhone({
  services,
  token = '',
  locale = undefined,
  media = null,
  poseDetector = null,
  holdMilliseconds = undefined,
  onEnrolled = null,
}) {
  const [page, setPage] = useState({ view: PHONE_VIEWS.loading, personName: '', parts: null });
  const secret = useRef('');
  const pass = useRef('');
  const opening = useRef(null);

  const show = useCallback((opened) => {
    if (!opened.ok) {
      setPage((current) => ({ ...current, view: opened.isGone ? PHONE_VIEWS.gone : PHONE_VIEWS.failed }));
      return;
    }

    pass.current = opened.pass;
    secret.current = '';
    setPage({ view: PHONE_VIEWS.welcome, personName: opened.personName, parts: opened.parts });
  }, []);

  const open = useCallback(
    () =>
      secret.current
        ? services.personVerificationService.openHandoff({ token: secret.current }).then(readOpenedHandoff)
        : Promise.resolve(NOTHING),
    [services],
  );

  useEffect(() => {
    let isCurrent = true;

    // A link works once: it is opened once, also when React mounts the page twice while developing.
    if (!opening.current) {
      const fragment = globalThis.location?.hash || '';

      secret.current = token || tokenOfFragment(fragment);

      if (!token && secret.current) {
        globalThis.history?.replaceState?.(
          globalThis.history.state,
          '',
          `${globalThis.location.pathname}${globalThis.location.search}`,
        );
      }

      opening.current = open();
    }

    opening.current.then((opened) => {
      if (isCurrent) {
        show(opened);
      }
    });

    return () => {
      isCurrent = false;
    };
  }, [token, open, show]);

  /** After a failure of the network the link was not used: it is opened again. */
  const retry = useCallback(async () => {
    setPage((current) => ({ ...current, view: PHONE_VIEWS.loading }));
    opening.current = open();
    show(await opening.current);
  }, [open, show]);

  const face = useFaceCapture({
    media,
    poseDetector,
    holdMilliseconds,
    start: () => services.personVerificationService.startHandoffEnrolment({ pass: pass.current, consent: true, locale }),
    complete: ({ challengeId, frames }) =>
      services.personVerificationService.completeHandoffFace({ pass: pass.current, challenge_id: challengeId, frames }),
    onPassed: () => {
      pass.current = '';
      onEnrolled?.();
    },
    onGone: () => {
      pass.current = '';
      setPage((current) => ({ ...current, view: PHONE_VIEWS.gone }));
    },
  });

  const enroll = useCallback(() => setPage((current) => ({ ...current, view: PHONE_VIEWS.face })), []);
  const back = useCallback(() => setPage((current) => ({ ...current, view: PHONE_VIEWS.welcome })), []);

  return { ...page, face, enroll, back, retry };
}

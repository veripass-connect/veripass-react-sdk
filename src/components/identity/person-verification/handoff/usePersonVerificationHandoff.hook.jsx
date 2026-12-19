import { useCallback, useEffect, useRef, useState } from 'react';

import { useIsAlive } from '../shared/useVerificationBase.hook';
import { HANDOFF_STATES, handoffLinkOf, isHandoffOver, readHandoff } from '../shared/verification-flow';

export const HANDOFF_PHASES = Object.freeze({
  idle: 'idle',
  creating: 'creating',
  waiting: 'waiting',
  opened: 'opened',
  finished: 'finished',
});

export const HANDOFF_NOTICES = Object.freeze({
  expired: 'expired',
  cancelled: 'cancelled',
  failed: 'failed',
  limited: 'limited',
  noPage: 'no_page',
});

const POLL_MILLISECONDS = 3000;
const STATUS_TOO_MANY = 429;
const IDLE = Object.freeze({ phase: HANDOFF_PHASES.idle, id: '', link: '', expiresAt: null, device: '', notice: '' });
const FOLLOWED = [HANDOFF_PHASES.waiting, HANDOFF_PHASES.opened];

/**
 * A step of the verification handed to a second device: the link, with its secret in the fragment
 * of the address, and the wait until the other device finishes.
 *
 * The secret lives in the memory of this hook for as long as the link is on screen. It is never
 * written to storage, never logged and never put in a query string.
 *
 * @param {Object} args
 * @param {Object} args.services What `useVerificationServices` answers.
 * @param {Function} args.guard Asks for "Confirm it is you": a link ends in an enrolled face.
 * @param {string} [args.continueUrl] Page of the host that mounts `VeripassPersonVerificationPhone`, used when the service answers no address.
 * @param {number} [args.pollMilliseconds=3000] How often the state of the link is asked.
 * @param {Function} [args.onCreated] Called once a link exists.
 * @param {Function} [args.onFinished] Called once the other device finished the step.
 */
export function usePersonVerificationHandoff({
  services,
  guard,
  continueUrl = '',
  pollMilliseconds = POLL_MILLISECONDS,
  onCreated = null,
  onFinished = null,
}) {
  const [handoff, setHandoff] = useState(IDLE);
  const current = useRef(IDLE);
  const latestServices = useRef(services);
  const isAlive = useIsAlive();

  useEffect(() => {
    latestServices.current = services;
  }, [services]);

  // A link still waiting or opened when the screen goes away is taken back: nobody follows it any more.
  useEffect(
    () => () => {
      const { id, phase } = current.current;

      if (id && FOLLOWED.includes(phase)) {
        latestServices.current.personVerificationService.cancelHandoff({ id });
      }
    },
    [],
  );

  const settle = useCallback((next) => {
    current.current = next;
    setHandoff(next);
  }, []);

  const create = useCallback(async () => {
    settle({ ...IDLE, phase: HANDOFF_PHASES.creating });

    const answer = await guard(() => services.personVerificationService.createHandoff({ step: 'face' }));
    const read = readHandoff(answer);

    // A link made after the screen went away is taken back at once.
    if (!isAlive.current && read.ok && read.id) {
      services.personVerificationService.cancelHandoff({ id: read.id });
      return;
    }

    if (!isAlive.current) {
      return;
    }

    if (answer?.isCancelled) {
      settle(IDLE);
      return;
    }

    if (!read.ok) {
      settle({ ...IDLE, notice: read.status === STATUS_TOO_MANY ? HANDOFF_NOTICES.limited : HANDOFF_NOTICES.failed });
      return;
    }

    const link = handoffLinkOf({
      url: read.url,
      continueUrl,
      token: read.token,
      origin: globalThis.location?.origin || '',
    });

    // A link nobody can open is taken back at once.
    if (!link) {
      services.personVerificationService.cancelHandoff({ id: read.id });
      settle({ ...IDLE, notice: HANDOFF_NOTICES.noPage });
      return;
    }

    settle({ ...IDLE, phase: HANDOFF_PHASES.waiting, id: read.id, link, expiresAt: read.expiresAt });
    onCreated?.();
  }, [guard, services, continueUrl, isAlive, settle, onCreated]);

  const follow = useCallback(async () => {
    const followed = current.current;
    const read = readHandoff(await services.personVerificationService.getHandoff({ id: followed.id }));

    // The link may have been cancelled or replaced while the answer was on its way.
    if (!isAlive.current || current.current.id !== followed.id || !FOLLOWED.includes(current.current.phase)) {
      return;
    }

    if (!read.ok && read.isGone) {
      settle({ ...IDLE, notice: HANDOFF_NOTICES.expired });
      return;
    }

    if (!read.ok) {
      return;
    }

    if (isHandoffOver(read.state)) {
      const notice = read.state === HANDOFF_STATES.cancelled ? HANDOFF_NOTICES.cancelled : HANDOFF_NOTICES.expired;

      settle({ ...IDLE, notice });
      return;
    }

    if (read.state === HANDOFF_STATES.finished) {
      settle({ ...followed, phase: HANDOFF_PHASES.finished, link: '', device: read.openedDevice });
      onFinished?.();
      return;
    }

    if (read.state === HANDOFF_STATES.opened && followed.phase !== HANDOFF_PHASES.opened) {
      settle({ ...followed, phase: HANDOFF_PHASES.opened, link: '', device: read.openedDevice });
    }
  }, [services, isAlive, settle, onFinished]);

  const latestFollow = useRef(follow);

  useEffect(() => {
    latestFollow.current = follow;
  }, [follow]);

  const isFollowing = FOLLOWED.includes(handoff.phase);

  useEffect(() => {
    if (!isFollowing) {
      return undefined;
    }

    const timer = setInterval(() => latestFollow.current(), Math.max(250, pollMilliseconds));

    return () => clearInterval(timer);
  }, [isFollowing, handoff.id, pollMilliseconds]);

  const takeBack = useCallback(
    async (notice) => {
      const { id, phase } = current.current;

      settle({ ...IDLE, notice });

      if (id && FOLLOWED.includes(phase)) {
        await services.personVerificationService.cancelHandoff({ id });
      }
    },
    [services, settle],
  );

  /** The person cancels the link: neither it nor its pass work from then on. */
  const cancel = useCallback(() => takeBack(HANDOFF_NOTICES.cancelled), [takeBack]);

  /** Back to the screen the link was asked from. A link that is still open is taken back. */
  const leave = useCallback(() => takeBack(''), [takeBack]);

  const another = useCallback(async () => {
    await takeBack('');
    await create();
  }, [takeBack, create]);

  return {
    ...handoff,
    isActive: [HANDOFF_PHASES.waiting, HANDOFF_PHASES.opened, HANDOFF_PHASES.finished].includes(handoff.phase),
    isBusy: handoff.phase === HANDOFF_PHASES.creating,
    create,
    cancel,
    leave,
    another,
  };
}

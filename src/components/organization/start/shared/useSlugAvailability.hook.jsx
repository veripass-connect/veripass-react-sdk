import { useEffect, useRef, useState } from 'react';

import { SLUG_STATES, isSlug, readSlugAnswer } from './organization-flow';

const WAIT_MILLISECONDS = 350;

/**
 * Whether the identifier being typed can be taken, asked to the service once the person stops
 * typing. An answer for an identifier that is no longer the one typed is dropped.
 *
 * @param {Object} args
 * @param {string} args.slug What is typed.
 * @param {function(string): Promise<Object>} [args.check] Asks the service. Without it nothing is asked.
 * @returns {{ state: string, suggestion: string }} `state` is one of `SLUG_STATES`.
 */
export const useSlugAvailability = ({ slug, check = null }) => {
  const [answer, setAnswer] = useState({ slug: '', state: SLUG_STATES.unknown, suggestion: '' });
  const asked = useRef(check);

  asked.current = check;

  useEffect(() => {
    if (!isSlug(slug) || !asked.current) {
      return undefined;
    }

    let isCurrent = true;
    const timer = setTimeout(async () => {
      let read = { state: SLUG_STATES.unknown, suggestion: '' };

      try {
        read = readSlugAnswer(await asked.current(slug), slug);
      } catch (failure) {
        read = { state: SLUG_STATES.unknown, suggestion: '' };
      }

      if (isCurrent) {
        setAnswer({ slug, ...read });
      }
    }, WAIT_MILLISECONDS);

    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [slug]);

  if (!slug) {
    return { state: SLUG_STATES.empty, suggestion: '' };
  }

  if (!isSlug(slug)) {
    return { state: SLUG_STATES.invalid, suggestion: '' };
  }

  if (!check) {
    return { state: SLUG_STATES.unknown, suggestion: '' };
  }

  return answer.slug === slug
    ? { state: answer.state, suggestion: answer.suggestion }
    : { state: SLUG_STATES.checking, suggestion: '' };
};

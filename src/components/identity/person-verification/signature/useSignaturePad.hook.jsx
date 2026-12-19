import { useCallback, useMemo, useRef, useState } from 'react';

import { SIGNATURE_LIMITS, signatureProblemOf, strokePointOf } from '../shared/verification-flow';

function pointOf(event, startedAt) {
  const box = event.currentTarget.getBoundingClientRect();

  return strokePointOf({ x: event.clientX - box.left, y: event.clientY - box.top, time: event.timeStamp, box, startedAt });
}

/** Keeps a stroke that leaves the box. A pointer the browser no longer follows cannot be captured. */
function capture(target, pointerId) {
  try {
    target.setPointerCapture?.(pointerId);
  } catch (failure) {
    // The stroke goes on without the capture and ends at the edge of the box.
  }
}

/**
 * A signature drawn by hand: its strokes as `[[x, y, t], ...]`, with `x` and `y` from 0 to 1
 * inside the box and `t` in milliseconds since the first touch, which is how the service keeps
 * them as evidence. It works with a finger, a pen or a mouse.
 *
 * @returns `{ strokes, problem, isEmpty, handlers, clear }`. `handlers` go on the box that is drawn in.
 */
export function useSignaturePad() {
  const [strokes, setStrokes] = useState([]);
  const drawing = useRef({ pointerId: null, startedAt: null });

  const onPointerDown = useCallback((event) => {
    if (drawing.current.pointerId !== null) {
      return;
    }

    event.preventDefault();
    capture(event.currentTarget, event.pointerId);
    drawing.current = { pointerId: event.pointerId, startedAt: drawing.current.startedAt ?? event.timeStamp };

    const point = pointOf(event, drawing.current.startedAt);

    setStrokes((drawn) => (drawn.length < SIGNATURE_LIMITS.strokes ? [...drawn, [point]] : drawn));
  }, []);

  const onPointerMove = useCallback((event) => {
    if (drawing.current.pointerId !== event.pointerId) {
      return;
    }

    const point = pointOf(event, drawing.current.startedAt);

    setStrokes((drawn) => {
      const last = drawn[drawn.length - 1];
      const isFull = drawn.flat().length >= SIGNATURE_LIMITS.points || point[2] > SIGNATURE_LIMITS.maxDurationMs;

      return !last || isFull ? drawn : [...drawn.slice(0, -1), [...last, point]];
    });
  }, []);

  const onPointerUp = useCallback((event) => {
    if (drawing.current.pointerId !== event.pointerId) {
      return;
    }

    drawing.current = { ...drawing.current, pointerId: null };
  }, []);

  const clear = useCallback(() => {
    drawing.current = { pointerId: null, startedAt: null };
    setStrokes([]);
  }, []);

  const problem = useMemo(() => signatureProblemOf(strokes), [strokes]);

  return {
    strokes,
    problem,
    isEmpty: !strokes.length,
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp },
    clear,
  };
}

import { useCallback, useEffect, useState } from 'react';

/**
 * Seconds left of a wait. `start(seconds)` begins one; it reaches 0 and stays there. The end is
 * kept as a moment, so a tab that slept shows the right number when it returns.
 */
export const useCountdown = (initialSeconds = 0) => {
  const [endsAt, setEndsAt] = useState(() => (initialSeconds > 0 ? Date.now() + initialSeconds * 1000 : 0));
  const [secondsLeft, setSecondsLeft] = useState(Math.max(0, Math.ceil(initialSeconds)));

  useEffect(() => {
    if (!endsAt) {
      setSecondsLeft(0);
      return undefined;
    }

    const tick = () => setSecondsLeft(Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)));

    tick();

    const timer = setInterval(tick, 500);

    return () => clearInterval(timer);
  }, [endsAt]);

  const start = useCallback((seconds) => setEndsAt(seconds > 0 ? Date.now() + seconds * 1000 : 0), []);

  return { secondsLeft, isRunning: secondsLeft > 0, start };
};

// T14: playback state for the animated trace.
// index = -1 means "before the first access"; stepCount - 1 is the final state.
// For a new run, remount the owner with a new `key` so playback starts over.

import { useCallback, useEffect, useState } from "react";

/**
 * @param {number} stepCount number of steps in the trace
 */
export function useTracePlayer(stepCount) {
  const last = stepCount - 1;
  const [index, setIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(600);

  const atEnd = index >= last;

  // Stop once the last step is shown (adjusting state during render is allowed by React).
  if (playing && atEnd) setPlaying(false);

  // While playing, advance one step per tick.
  useEffect(() => {
    if (!playing) return undefined;
    const id = setInterval(() => setIndex((i) => Math.min(i + 1, last)), speedMs);
    return () => clearInterval(id);
  }, [playing, speedMs, last]);

  const play = useCallback(() => {
    if (last < 0) return;
    setIndex((i) => (i >= last ? -1 : i)); // replaying from the end starts over
    setPlaying(true);
  }, [last]);
  const pause = useCallback(() => setPlaying(false), []);
  const stepForward = useCallback(() => {
    setPlaying(false);
    setIndex((i) => Math.min(i + 1, last));
  }, [last]);
  const stepBack = useCallback(() => {
    setPlaying(false);
    setIndex((i) => Math.max(i - 1, -1));
  }, []);
  const reset = useCallback(() => {
    setPlaying(false);
    setIndex(-1);
  }, []);
  const toEnd = useCallback(() => {
    setPlaying(false);
    setIndex(last);
  }, [last]);

  return { index, playing, speedMs, atEnd, play, pause, stepForward, stepBack, reset, toEnd, setSpeedMs };
}

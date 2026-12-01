// T14 + T15: one policy's trace, viewed either as a step-by-step animation or
// as the final snapshot. The text log (C12) is shown in both modes.
//
// Both modes end in the same state: the last animation frame and the final
// snapshot are both steps[steps.length - 1].cache.

import { useEffect, useMemo, useRef, useState } from "react";
import CacheGrid from "./CacheGrid.jsx";
import { useTracePlayer } from "./useTracePlayer.js";
import { scrollWithin } from "./scrollWithin.js";
import { formatLogLines } from "../engine/logFormatter.js";
import { describeStep, snapshotAt } from "../ui/traceView.js";
import "./TraceViewer.css";

/**
 * Pass a new `key` for each run so playback restarts.
 * @param {{
 *   steps: import("../engine/types.js").Step[],
 *   numSets: number,
 *   blockSize: number,
 *   title: string,
 * }} props
 */
export default function TraceViewer({ steps, numSets, blockSize, title }) {
  const [mode, setMode] = useState(/** @type {"final" | "animated"} */ ("final"));
  const player = useTracePlayer(steps.length);
  const logLines = useMemo(() => formatLogLines(steps), [steps]);

  const animated = mode === "animated";
  const index = animated ? player.index : steps.length - 1;
  const step = animated && index >= 0 ? steps[index] : null;
  const cache = snapshotAt(steps, index, numSets);

  // Log: every line in final mode; lines up to the current access while animating.
  const shownLines = animated ? logLines.slice(0, index + 1) : logLines;

  const logBox = useRef(null);
  const currentLine = useRef(null);
  useEffect(() => {
    scrollWithin(logBox.current, currentLine.current);
  }, [index, mode]);

  function switchMode(next) {
    setMode(next);
    // Entering animated mode starts a fresh walkthrough from the first access.
    if (next === "animated") player.reset();
  }

  return (
    <section className="trace-viewer" aria-label={title}>
      <header className="trace-viewer__head">
        <h2>{title}</h2>
        <div className="mode-toggle" role="radiogroup" aria-label="View mode">
          <button type="button" role="radio" aria-checked={animated} onClick={() => switchMode("animated")}>
            Animated trace
          </button>
          <button type="button" role="radio" aria-checked={!animated} onClick={() => switchMode("final")}>
            Final snapshot
          </button>
        </div>
      </header>

      {animated && (
        <div className="player">
          <div className="player__buttons">
            <button type="button" onClick={player.reset} disabled={player.index < 0} title="Back to start">⏮</button>
            <button type="button" onClick={player.stepBack} disabled={player.index < 0} title="Previous access">◀</button>
            {player.playing ? (
              <button type="button" onClick={player.pause} title="Pause">⏸ Pause</button>
            ) : (
              <button type="button" onClick={player.play} disabled={steps.length === 0} title="Play">
                ▶ {player.atEnd ? "Replay" : "Play"}
              </button>
            )}
            <button type="button" onClick={player.stepForward} disabled={player.atEnd} title="Next access">▶|</button>
            <button type="button" onClick={player.toEnd} disabled={player.atEnd} title="Skip to end">⏭</button>
          </div>
          <label className="player__speed">
            Speed
            <input
              type="range"
              min="50"
              max="1500"
              step="50"
              // Slider right = faster, so invert the delay.
              value={1550 - player.speedMs}
              onChange={(e) => player.setSpeedMs(1550 - Number(e.target.value))}
            />
            <span>{player.speedMs} ms</span>
          </label>
          <p className="player__caption" aria-live="polite">
            {step ? describeStep(step, index) : `Ready: ${steps.length} accesses. Press Play or step forward.`}
            <span className="player__count">
              {Math.max(index + 1, 0)} / {steps.length}
            </span>
          </p>
        </div>
      )}

      <CacheGrid
        cache={cache}
        step={step}
        blockSize={blockSize}
        caption={`${numSets} set${numSets === 1 ? "" : "s"} × 4 ways · ${blockSize} words/block`}
      />

      {animated && (
        <ul className="legend" aria-label="Legend">
          <li><span className="swatch swatch--hit" /> Hit</li>
          <li><span className="swatch swatch--fill" /> Miss, empty way filled</li>
          <li><span className="swatch swatch--evict" /> Miss, block evicted</li>
        </ul>
      )}

      <div className="trace-log">
        <h3>Trace log</h3>
        <ol ref={logBox}>
          {shownLines.map((line, i) => {
            const current = animated && i === index;
            const kind = steps[i].hit ? "hit" : "miss";
            return (
              <li key={i} ref={current ? currentLine : null} className={`log--${kind}${current ? " is-current" : ""}`}>
                {line}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

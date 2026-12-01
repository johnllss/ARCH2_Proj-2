// T13 + T16: cache snapshot grid, one row per set and one column per way.
// It stays usable from 1 set (4 blocks) up to 128 sets (512 blocks): the table
// scrolls inside a fixed-height box, the header and Set column are sticky, and
// the highlighted row is kept in view during animation.

import { useEffect, useRef } from "react";
import { WAYS } from "../engine/constants.js";
import { cellState, wordRange } from "../ui/traceView.js";
import { scrollWithin } from "./scrollWithin.js";
import "./CacheGrid.css";

/** Above this many sets the grid switches to compact rows. */
const COMPACT_SETS = 32;

/**
 * @param {{
 *   cache: import("../engine/types.js").CacheState,
 *   step?: import("../engine/types.js").Step | null,  current access to highlight, if any
 *   blockSize: number,
 *   caption?: string,
 * }} props
 */
export default function CacheGrid({ cache, step = null, blockSize, caption }) {
  const box = useRef(null);
  const highlightRow = useRef(null);

  // Keep the active set visible when the grid is taller than its scroll box
  // (offset by the sticky header so the row is not hidden under it).
  useEffect(() => {
    const header = box.current?.querySelector("thead");
    scrollWithin(box.current, highlightRow.current, header?.offsetHeight ?? 0);
  }, [step]);

  const compact = cache.length > COMPACT_SETS;
  const ways = Array.from({ length: WAYS }, (_, w) => w);

  return (
    <div ref={box} className={`cache-grid ${compact ? "cache-grid--compact" : ""}`}>
      <table>
        {caption && <caption>{caption}</caption>}
        <thead>
          <tr>
            <th scope="col">Set</th>
            {ways.map((w) => (
              <th key={w} scope="col">Way {w}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {cache.map((row, set) => {
            const active = step?.set === set;
            return (
              <tr key={set} ref={active ? highlightRow : null} className={active ? "is-active" : undefined}>
                <th scope="row">{set}</th>
                {row.map((block, way) => {
                  const state = cellState(step, set, way);
                  return (
                    <td
                      key={way}
                      className={state ? `cell--${state}` : block === null ? "cell--empty" : undefined}
                      title={cellTitle(block, set, way, blockSize)}
                    >
                      {block === null ? "—" : block}
                      {state === "evict" && <s className="was">was {step.evicted}</s>}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Tooltip: where the cell is and which main-memory words the block holds. */
function cellTitle(block, set, way, blockSize) {
  if (block === null) return `Set ${set}, Way ${way}: empty`;
  const [first, last] = wordRange(block, blockSize);
  return `Set ${set}, Way ${way}: Block ${block} (words ${first}–${last}, ${blockSize} words)`;
}
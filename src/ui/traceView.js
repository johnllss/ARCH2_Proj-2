// Pure helpers for the cache grid and the animated trace (T13-T16).
// They hold no React state, so they can be unit-tested without a DOM.

import { createCache } from "../engine/simulate.js";
import { WAYS } from "../engine/constants.js";

/**
 * Cache contents after step `index`. With index -1 (before the first access), all ways are empty.
 * @param {import("../engine/types.js").Step[]} steps
 * @param {number} index -1 .. steps.length - 1
 * @param {number} numSets used to build the empty grid when index is -1
 * @returns {import("../engine/types.js").CacheState}
 */
export function snapshotAt(steps, index, numSets) {
  if (index < 0 || steps.length === 0) return createCache(numSets * WAYS);
  return steps[Math.min(index, steps.length - 1)].cache;
}

/**
 * How the cell at (set, way) is involved in `step`. Used for highlighting.
 *   "hit"   - the block was already there
 *   "fill"  - miss, loaded into an empty way
 *   "evict" - miss, replaced another block
 *   null    - the cell is not touched by this step
 * @param {import("../engine/types.js").Step | null | undefined} step
 * @param {number} set
 * @param {number} way
 * @returns {"hit" | "fill" | "evict" | null}
 */
export function cellState(step, set, way) {
  if (!step || step.set !== set || step.way !== way) return null;
  if (step.hit) return "hit";
  return step.evicted === null ? "fill" : "evict";
}

/**
 * One-line caption for the current access, e.g.
 * "Access 8: Block 8 → Set 0, Way 1 — MISS, evicted Block 2"
 * @param {import("../engine/types.js").Step} step
 * @param {number} index 0-based
 */
export function describeStep(step, index) {
  const where = `Access ${index + 1}: Block ${step.block} → Set ${step.set}, Way ${step.way}`;
  if (step.hit) return `${where} — HIT`;
  if (step.evicted === null) return `${where} — MISS, loaded into empty way`;
  return `${where} — MISS, evicted Block ${step.evicted}`;
}

/**
 * Main-memory word addresses held by a block: [first, last].
 * Shown in cell tooltips so block size (16+ words) is visible.
 * @param {number} block
 * @param {number} blockSize words per block
 * @returns {[number, number]}
 */
export function wordRange(block, blockSize) {
  const first = block * blockSize;
  return [first, first + blockSize - 1];
}
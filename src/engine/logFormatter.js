/**
 * Format a single cache trace step into one human-readable log line.
 *
 * @param {import("./types.js").Step} step
 * @param {number} index Zero-based step index (rendered as 1-based access number)
 * @returns {string}
 */
export function formatStep(step, index) {
  const accessNumber = index + 1;
  const status = step.hit ? "HIT" : "MISS";
  const evicted =
    step.evicted === null || step.evicted === undefined
      ? "None"
      : `Block ${step.evicted}`;

  return `Access #${accessNumber} | Block ${step.block} | Set ${step.set} | Way ${step.way} | ${status} | Evicted: ${evicted}`;
}

/**
 * Format a cache engine step list into an array of readable log lines,
 * one line per memory access.
 *
 * @param {import("./types.js").Step[]} steps
 * @returns {string[]}
 */
export function formatLogLines(steps) {
  return steps.map((step, index) => formatStep(step, index));
}

/**
 * Format a cache engine step list into a single newline-joined text log.
 *
 * @param {import("./types.js").Step[]} steps
 * @returns {string}
 */
export function formatLog(steps) {
  return formatLogLines(steps).join("\n");
}

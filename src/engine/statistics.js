export const DEFAULT_CACHE_ACCESS_TIME = 1;
export const DEFAULT_MEMORY_ACCESS_TIME = 10;

/**
 * Compute the miss penalty (in ns / time units) for a given read policy.
 *
 * - non-load-through: cacheAccessTime + (blockSize * memoryAccessTime) + cacheAccessTime
 * - load-through:     cacheAccessTime + memoryAccessTime
 *
 * @param {{
 *   blockSize: number,
 *   readPolicy: import("./types.js").ReadPolicy,
 *   cacheAccessTime?: number,
 *   memoryAccessTime?: number,
 * }} config
 * @returns {number}
 */
export function computeMissPenalty({
  blockSize,
  readPolicy,
  cacheAccessTime = DEFAULT_CACHE_ACCESS_TIME,
  memoryAccessTime = DEFAULT_MEMORY_ACCESS_TIME,
}) {
  if (readPolicy === "non-load-through") {
    return cacheAccessTime + blockSize * memoryAccessTime + cacheAccessTime;
  }

  if (readPolicy === "load-through") {
    return cacheAccessTime + memoryAccessTime;
  }

  throw new Error(
    `Invalid readPolicy: "${readPolicy}". Must be "non-load-through" or "load-through".`
  );
}

/**
 * Compute the 7 required cache performance statistics and timing metrics
 * from a cache engine trace step array.
 *
 * @param {import("./types.js").Step[]} steps
 * @param {{
 *   blockSize: number,
 *   readPolicy: import("./types.js").ReadPolicy,
 *   cacheAccessTime?: number,
 *   memoryAccessTime?: number,
 * }} config
 * @returns {import("./types.js").Stats}
 */
export function computeStats(
  steps,
  {
    blockSize,
    readPolicy,
    cacheAccessTime = DEFAULT_CACHE_ACCESS_TIME,
    memoryAccessTime = DEFAULT_MEMORY_ACCESS_TIME,
  }
) {
  const missPenalty = computeMissPenalty({
    blockSize,
    readPolicy,
    cacheAccessTime,
    memoryAccessTime,
  });

  const accesses = steps.length;
  if (accesses === 0) {
    return {
      accesses: 0,
      hits: 0,
      misses: 0,
      hitRate: 0,
      missRate: 0,
      amat: 0,
      totalTime: 0,
    };
  }

  let hits = 0;
  for (const step of steps) {
    if (step.hit) {
      hits += 1;
    }
  }

  const misses = accesses - hits;
  const hitRate = (hits / accesses) * 100;
  const missRate = (misses / accesses) * 100;
  const totalTime = hits * cacheAccessTime + misses * missPenalty;
  const amat = totalTime / accesses;

  return {
    accesses,
    hits,
    misses,
    hitRate,
    missRate,
    amat,
    totalTime,
  };
}

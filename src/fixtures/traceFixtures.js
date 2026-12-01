// Fixtures for the cache grid and trace viewer (T13-T16).
// They let the UI run before the config form (T11) and sequence generators (T06) exist.

/** Shared config: 16 words per block, load-through, cache 1 time unit, memory 10. */
const BASE_CONFIG = {
  blockSize: 16,
  readPolicy: "load-through",
  cacheAccessTime: 1,
  memoryAccessTime: 10,
};

/**
 * Hand trace from the project doc ("Tracing other than the ones in the specs").
 * 8 cache blocks = 2 sets of 4 ways. Expected final grids (pinned in simulate.test.js):
 *   LRU: set 0 = [0, 8, 2, 4], set 1 = [1, 3, 5, -]
 *   MRU: set 0 = [8, 0, 4, 6], set 1 = [1, 3, 5, -]
 */
export const HAND_TRACE = {
  config: { ...BASE_CONFIG, cacheBlocks: 8 },
  sequence: [0, 2, 4, 6, 1, 3, 0, 8, 2, 5, 0, 4],
};

/**
 * Sequential test case: blocks 0..2n-1, repeated twice.
 * TODO(T17): replace with T06 generateSequential once it exists.
 * @param {number} cacheBlocks n
 */
export function sequentialFixture(cacheBlocks) {
  const once = Array.from({ length: 2 * cacheBlocks }, (_, i) => i);
  return {
    config: { ...BASE_CONFIG, cacheBlocks },
    sequence: [...once, ...once],
  };
}

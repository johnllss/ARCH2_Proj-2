import { MEMORY_BLOCKS, MAX_PATTERN_CACHE_BLOCKS } from "./constants.js";

// Test case sequence generators (T06).
// n = number of cache blocks. Each generator returns an array of memory block numbers
// that is passed unchanged to simulate() for both LRU and MRU.

/** Number of accesses in the random test case (spec C9). */
export const RANDOM_LENGTH = 64;

/** Times the sequential pattern appears (spec C7). */
const SEQUENTIAL_REPEATS = 2;

/** Times the 0..2n-1 part appears in each half of the mid-repeat test (spec C8). */
const MID_REPEAT_TIMES = 2;

/** [start, start + 1, ..., end], inclusive. Empty when end < start. */
function range(start, end) {
    return Array.from({ length: Math.max(0, end - start + 1) }, (_, i) => start + i);
}

/** [start, start - 1, ..., end], inclusive. Empty when start < end. */
function rangeDown(start, end) {
    return range(end, start).reverse();
}

/** Repeat `pattern` `times` times, end to end. */
function repeat(pattern, times) {
    return Array.from({ length: times }, () => pattern).flat();
}

/** Throws unless n is a whole number of cache blocks, at least 4. */
function checkN(n) {
    if (!Number.isSafeInteger(n) || n < 4) {
        throw new Error(`Invalid n: received ${n}. Must be the number of cache blocks, at least 4.`);
    }
}

/** Throws a clear error when a test case would read blocks outside main memory */
export function checkTestCaseFits(n, testCase) {
    if (testCase === "random") return;
    if (n > MAX_PATTERN_CACHE_BLOCKS) {
        throw new Error(
            `Invalid test case "${testCase}" for cacheBlocks ${n}: it reads blocks 0 to ${2 * n - 1}, ` +
            `but main memory only has blocks 0 to ${MEMORY_BLOCKS - 1}. ` +
            `Use cacheBlocks of ${MAX_PATTERN_CACHE_BLOCKS} or less, or choose the Random test case.`
        );
    }
}

/**
 * Sequential test (C7): blocks 0..2n-1, and the whole sequence appears twice.
 * n = 4 -> 0..7, 0..7 (16 accesses).
 * @param {number} n cache blocks
 * @returns {number[]}
 */
export function generateSequential(n) {
    checkN(n);
    checkTestCaseFits(n, "sequential");
    return repeat(range(0, 2 * n - 1), SEQUENTIAL_REPEATS);
}

/**
 * Mid-repeat test (C8), from the original spec:
 * "Start at block 0 to n-1, then repeat the sequence up to 2n-1 twice.
 *  Afterward, reverse the sequence pattern."
 *
 * Forward half: 0..n-1, then 0..2n-1 twice.
 * Reversed half: each forward part counted down, in the same order:
 *   n-1..0, then 2n-1..0 twice.
 * Total length: 2 * (n + 2 * 2n) = 10n.
 *
 * n = 4 -> 0,1,2,3, 0..7, 0..7, 3,2,1,0, 7..0, 7..0 (40 accesses).
 * @param {number} n cache blocks
 * @returns {number[]}
 */
export function generateMidRepeat(n) {
    checkN(n);
    checkTestCaseFits(n, "mid-repeat");
    const forward = [...range(0, n - 1), ...repeat(range(0, 2 * n - 1), MID_REPEAT_TIMES)];
    const reversed = [...rangeDown(n - 1, 0), ...repeat(rangeDown(2 * n - 1, 0), MID_REPEAT_TIMES)];
    return [...forward, ...reversed];
}

/**
 * Random test (C9): 64 block numbers, each a whole number from 0 to 1023.
 * @param {() => number} [rng] returns a number in [0, 1); pass a seeded one to make runs repeatable
 * @returns {number[]}
 */
export function generateRandom(rng = Math.random) {
    return Array.from({ length: RANDOM_LENGTH }, () => Math.floor(rng() * MEMORY_BLOCKS));
}

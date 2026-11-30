/** @typedef {"LRU" | "MRU"} Policy */
/** @typedef {"load-through" | "non-load-through"} ReadPolicy */
/**
 * @typedef {{
 *   blockSize: number,
 *   cacheBlocks: number,
 *   readPolicy: ReadPolicy,
 *   cacheAccessTime: number,
 *   memoryAccessTime: number,
 * }} Config
 */
/** @typedef {(number | null)[][]} CacheState  [set][way] = memory block */
/** @typedef {{ block: number, set: number, way: number, hit: boolean, evicted: number | null, cache: CacheState }} Step */
/** @typedef {{ accesses: number, hits: number, misses: number, hitRate: number, missRate: number, amat: number, totalTime: number }} Stats */

export {};
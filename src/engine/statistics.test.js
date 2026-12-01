import { describe, it, expect } from "vitest";
import {
  computeMissPenalty,
  computeStats,
  DEFAULT_CACHE_ACCESS_TIME,
  DEFAULT_MEMORY_ACCESS_TIME,
} from "./statistics.js";

/** Helper to build a minimal valid Step for stats testing */
const makeStep = (hit, block = 0) => ({
  block,
  set: 0,
  way: 0,
  hit,
  evicted: null,
  cache: [[block, null, null, null]],
});

describe("computeMissPenalty", () => {
  it("computes non-load-through penalty with default latencies", () => {
    // 1 + (4 * 10) + 1 = 42
    expect(
      computeMissPenalty({ blockSize: 4, readPolicy: "non-load-through" })
    ).toBe(42);
    // 1 + (16 * 10) + 1 = 162
    expect(
      computeMissPenalty({ blockSize: 16, readPolicy: "non-load-through" })
    ).toBe(162);
  });

  it("computes load-through penalty with default latencies", () => {
    // 1 + 10 = 11 (independent of blockSize)
    expect(
      computeMissPenalty({ blockSize: 4, readPolicy: "load-through" })
    ).toBe(11);
    expect(
      computeMissPenalty({ blockSize: 16, readPolicy: "load-through" })
    ).toBe(11);
  });

  it("uses custom access latencies when provided", () => {
    // 2 + (8 * 20) + 2 = 164
    expect(
      computeMissPenalty({
        blockSize: 8,
        readPolicy: "non-load-through",
        cacheAccessTime: 2,
        memoryAccessTime: 20,
      })
    ).toBe(164);

    // 2 + 20 = 22
    expect(
      computeMissPenalty({
        blockSize: 8,
        readPolicy: "load-through",
        cacheAccessTime: 2,
        memoryAccessTime: 20,
      })
    ).toBe(22);
  });

  it("throws on an invalid readPolicy", () => {
    expect(() =>
      computeMissPenalty({ blockSize: 4, readPolicy: "write-through" })
    ).toThrow(/readPolicy/);
  });
});

describe("computeStats", () => {
  it("exports expected default access latencies", () => {
    expect(DEFAULT_CACHE_ACCESS_TIME).toBe(1);
    expect(DEFAULT_MEMORY_ACCESS_TIME).toBe(10);
  });

  it("guards against division by zero on an empty trace", () => {
    const stats = computeStats([], {
      blockSize: 4,
      readPolicy: "non-load-through",
    });

    expect(stats).toEqual({
      accesses: 0,
      hits: 0,
      misses: 0,
      hitRate: 0,
      missRate: 0,
      amat: 0,
      totalTime: 0,
    });
  });

  it("computes exact metrics for non-load-through with default latencies", () => {
    // 3 hits, 1 miss (accesses = 4), blockSize = 4, cache = 1 ns, mem = 10 ns
    // missPenalty = 1 + 4*10 + 1 = 42 ns
    // totalTime = 3*1 + 1*42 = 45 ns
    // AMAT = 45 / 4 = 11.25 ns
    const steps = [
      makeStep(false, 0),
      makeStep(true, 0),
      makeStep(true, 0),
      makeStep(true, 0),
    ];

    const stats = computeStats(steps, {
      blockSize: 4,
      readPolicy: "non-load-through",
    });

    expect(stats.hits + stats.misses).toBe(stats.accesses);
    expect(stats).toEqual({
      accesses: 4,
      hits: 3,
      misses: 1,
      hitRate: 75,
      missRate: 25,
      amat: 11.25,
      totalTime: 45,
    });
  });

  it("computes exact metrics for load-through with default latencies", () => {
    // 3 hits, 1 miss (accesses = 4), blockSize = 4, cache = 1 ns, mem = 10 ns
    // missPenalty = 1 + 10 = 11 ns
    // totalTime = 3*1 + 1*11 = 14 ns
    // AMAT = 14 / 4 = 3.5 ns
    const steps = [
      makeStep(false, 0),
      makeStep(true, 0),
      makeStep(true, 0),
      makeStep(true, 0),
    ];

    const stats = computeStats(steps, {
      blockSize: 4,
      readPolicy: "load-through",
    });

    expect(stats.hits + stats.misses).toBe(stats.accesses);
    expect(stats).toEqual({
      accesses: 4,
      hits: 3,
      misses: 1,
      hitRate: 75,
      missRate: 25,
      amat: 3.5,
      totalTime: 14,
    });
  });

  it("computes exact metrics with custom latencies for both policies", () => {
    // 2 hits, 3 misses (accesses = 5), blockSize = 8, cache = 2 ns, mem = 20 ns
    const steps = [
      makeStep(false, 0),
      makeStep(false, 1),
      makeStep(true, 0),
      makeStep(false, 2),
      makeStep(true, 1),
    ];

    // Non-load-through: missPenalty = 2 + 8*20 + 2 = 164
    // totalTime = 2*2 + 3*164 = 496, AMAT = 496 / 5 = 99.2
    const nlt = computeStats(steps, {
      blockSize: 8,
      readPolicy: "non-load-through",
      cacheAccessTime: 2,
      memoryAccessTime: 20,
    });

    expect(nlt).toEqual({
      accesses: 5,
      hits: 2,
      misses: 3,
      hitRate: 40,
      missRate: 60,
      amat: 99.2,
      totalTime: 496,
    });

    // Load-through: missPenalty = 2 + 20 = 22
    // totalTime = 2*2 + 3*22 = 70, AMAT = 70 / 5 = 14
    const lt = computeStats(steps, {
      blockSize: 8,
      readPolicy: "load-through",
      cacheAccessTime: 2,
      memoryAccessTime: 20,
    });

    expect(lt).toEqual({
      accesses: 5,
      hits: 2,
      misses: 3,
      hitRate: 40,
      missRate: 60,
      amat: 14,
      totalTime: 70,
    });
  });

  it("handles 100% hit and 100% miss traces accurately", () => {
    const allHits = [makeStep(true), makeStep(true), makeStep(true), makeStep(true)];
    expect(
      computeStats(allHits, { blockSize: 16, readPolicy: "non-load-through" })
    ).toEqual({
      accesses: 4,
      hits: 4,
      misses: 0,
      hitRate: 100,
      missRate: 0,
      amat: 1,
      totalTime: 4,
    });

    const allMisses = [
      makeStep(false),
      makeStep(false),
      makeStep(false),
      makeStep(false),
    ];
    // missPenalty = 1 + 16*10 + 1 = 162, totalTime = 4*162 = 648
    expect(
      computeStats(allMisses, { blockSize: 16, readPolicy: "non-load-through" })
    ).toEqual({
      accesses: 4,
      hits: 0,
      misses: 4,
      hitRate: 0,
      missRate: 100,
      amat: 162,
      totalTime: 648,
    });
  });
});

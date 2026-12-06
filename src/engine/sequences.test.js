import { describe, it, expect } from "vitest";
import { MEMORY_BLOCKS, MAX_PATTERN_CACHE_BLOCKS } from "./constants.js";
import {
  generateSequential,
  generateMidRepeat,
  generateRandom,
  RANDOM_LENGTH,
} from "./sequences.js";

describe("generateSequential", () => {
  it("n = 4 produces 16 accesses: 0..2n-1 repeated twice", () => {
    expect(generateSequential(4)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3, 4, 5, 6, 7]);
  });

  it.each([4, 8, 16, 512])("n = %s produces 4n accesses within 0..2n-1", (n) => {
    const seq = generateSequential(n);
    expect(seq).toHaveLength(4 * n);
    expect(Math.max(...seq)).toBe(2 * n - 1);
  });

  it.each([3, 0, -4, 4.5, "8", null])("rejects n = %s", (n) => {
    expect(() => generateSequential(n)).toThrow(/Invalid n/);
  });
});

describe("generateMidRepeat", () => {
  it("n = 4 produces the 40 accesses from the spec example", () => {
    expect(generateMidRepeat(4)).toEqual([
      0, 1, 2, 3,
      0, 1, 2, 3, 4, 5, 6, 7,
      0, 1, 2, 3, 4, 5, 6, 7,
      3, 2, 1, 0,
      7, 6, 5, 4, 3, 2, 1, 0,
      7, 6, 5, 4, 3, 2, 1, 0,
    ]);
  });

  it("n = 8 starts with 0..7 and its reversed half starts with 7..0", () => {
    const seq = generateMidRepeat(8);
    expect(seq.slice(0, 8)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(seq.slice(40, 48)).toEqual([7, 6, 5, 4, 3, 2, 1, 0]);
  });

  it.each([4, 8, 16, 512])("n = %s produces 10n accesses within 0..2n-1", (n) => {
    const seq = generateMidRepeat(n);
    expect(seq).toHaveLength(10 * n);
    expect(Math.min(...seq)).toBe(0);
    expect(Math.max(...seq)).toBe(2 * n - 1);
  });

  it("second half is each forward part counted down, in the same order", () => {
    const n = 16;
    const seq = generateMidRepeat(n);
    const half = seq.length / 2;
    const forward = seq.slice(0, half);
    const reversed = seq.slice(half);
    // forward parts: [0..n-1], [0..2n-1], [0..2n-1]
    const parts = [forward.slice(0, n), forward.slice(n, 3 * n), forward.slice(3 * n)];
    expect(reversed).toEqual(parts.flatMap((p) => [...p].reverse()));
  });

  it("stays inside main memory at the largest cache size", () => {
    expect(Math.max(...generateMidRepeat(MAX_PATTERN_CACHE_BLOCKS))).toBeLessThan(MEMORY_BLOCKS);
  });

  it.each([3, 0, 4.5, "8"])("rejects n = %s", (n) => {
    expect(() => generateMidRepeat(n)).toThrow(/Invalid n/);
  });
});

describe("generateRandom", () => {
  it("produces 64 whole-number blocks within 0..1023", () => {
    const seq = generateRandom();
    expect(seq).toHaveLength(RANDOM_LENGTH);
    expect(RANDOM_LENGTH).toBe(64);
    for (const block of seq) {
      expect(Number.isInteger(block)).toBe(true);
      expect(block).toBeGreaterThanOrEqual(0);
      expect(block).toBeLessThan(MEMORY_BLOCKS);
    }
  });

  it("maps the rng's extremes to 0 and 1023", () => {
    expect(generateRandom(() => 0)).toEqual(Array(64).fill(0));
    expect(generateRandom(() => 0.9999999)).toEqual(Array(64).fill(1023));
  });

  it("is repeatable with the same seeded rng", () => {
    const seeded = () => {
      let s = 42;
      return () => (s = (s * 16807) % 2147483647) / 2147483647;
    };
    expect(generateRandom(seeded())).toEqual(generateRandom(seeded()));
  });
});

describe("test cases that do not fit in main memory", () => {
  it.each([1024, 4096])("sequential and mid-repeat reject n = %s with a memory error", (n) => {
    expect(() => generateSequential(n)).toThrow(/main memory/);
    expect(() => generateMidRepeat(n)).toThrow(/main memory/);
  });

  it("random still works for n above 512", () => {
    expect(generateRandom()).toHaveLength(64);
  });
});
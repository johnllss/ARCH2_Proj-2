import { describe, it, expect } from "vitest";
import { simulate } from "../engine/simulate.js";
import { HAND_TRACE, sequentialFixture } from "../fixtures/traceFixtures.js";
import { snapshotAt, cellState, describeStep, wordRange } from "./traceView.js";

const { config, sequence } = HAND_TRACE;
const lru = simulate(config, "LRU", sequence);
const mru = simulate(config, "MRU", sequence);

describe("snapshotAt", () => {
  it("is empty before the first access", () => {
    expect(snapshotAt(lru, -1, 2)).toEqual([
      [null, null, null, null],
      [null, null, null, null],
    ]);
  });

  it("final snapshot matches the hand trace (LRU)", () => {
    expect(snapshotAt(lru, lru.length - 1, 2)).toEqual([
      [0, 8, 2, 4],
      [1, 3, 5, null],
    ]);
  });

  it("final snapshot matches the hand trace (MRU)", () => {
    expect(snapshotAt(mru, mru.length - 1, 2)).toEqual([
      [8, 0, 4, 6],
      [1, 3, 5, null],
    ]);
  });

  it("mid-trace: after access 4, set 0 is full and set 1 empty", () => {
    expect(snapshotAt(lru, 3, 2)).toEqual([
      [0, 2, 4, 6],
      [null, null, null, null],
    ]);
  });

  it("clamps an index past the end to the last step", () => {
    expect(snapshotAt(lru, 99, 2)).toEqual(lru.at(-1).cache);
  });
});

describe("cellState", () => {
  it("fill on a cold miss", () => {
    expect(cellState(lru[0], 0, 0)).toBe("fill");
  });

  it("hit on access 7 (block 0)", () => {
    expect(cellState(lru[6], 0, 0)).toBe("hit");
  });

  it("evict on access 8: LRU replaces way 1, MRU replaces way 0", () => {
    expect(cellState(lru[7], 0, 1)).toBe("evict");
    expect(lru[7].evicted).toBe(2);
    expect(cellState(mru[7], 0, 0)).toBe("evict");
    expect(mru[7].evicted).toBe(0);
  });

  it("null for cells the step does not touch", () => {
    expect(cellState(lru[7], 0, 0)).toBeNull();
    expect(cellState(lru[7], 1, 1)).toBeNull();
    expect(cellState(null, 0, 0)).toBeNull();
  });
});

describe("describeStep", () => {
  it("names hit, fill and eviction", () => {
    expect(describeStep(lru[6], 6)).toBe("Access 7: Block 0 → Set 0, Way 0 — HIT");
    expect(describeStep(lru[0], 0)).toBe("Access 1: Block 0 → Set 0, Way 0 — MISS, loaded into empty way");
    expect(describeStep(lru[7], 7)).toBe("Access 8: Block 8 → Set 0, Way 1 — MISS, evicted Block 2");
  });
});

describe("wordRange", () => {
  it("16 words per block", () => {
    expect(wordRange(0, 16)).toEqual([0, 15]);
    expect(wordRange(8, 16)).toEqual([128, 143]);
  });

  it("2 words per block (minimum)", () => {
    expect(wordRange(5, 2)).toEqual([10, 11]);
  });
});

describe("grid sizes for T16", () => {
  it.each([
    [4, 1],
    [16, 4],
    [512, 128],
  ])("%i cache blocks gives %i sets of 4 ways", (cacheBlocks, sets) => {
    const fx = sequentialFixture(cacheBlocks);
    const steps = simulate(fx.config, "LRU", fx.sequence);
    const snap = snapshotAt(steps, steps.length - 1, sets);
    expect(snap).toHaveLength(sets);
    snap.forEach((row) => expect(row).toHaveLength(4));
    expect(snapshotAt(steps, -1, sets)).toHaveLength(sets);
  });
});

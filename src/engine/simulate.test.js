import { describe, it, expect } from "vitest";
import {
  checkBlock, checkPolicy, createCache, setIndexOf,
  chooseVictim, touch, copyCache, simulate,
} from "./simulate.js";

const config = {
  blockSize: 16,
  cacheBlocks: 8,
  readPolicy: "load-through",
  cacheAccessTime: 1,
  memoryAccessTime: 10,
};

/** sequential test case*/
const sequential = (n) => [...Array(2 * n).keys(), ...Array(2 * n).keys()];
const hitsOf = (steps) => steps.filter((s) => s.hit).length;

describe("checkBlock", () => {
  it.each([0, 1023])("accepts %s", (b) => expect(() => checkBlock(b, 0)).not.toThrow());
  it.each([-1, 1024, 1.5, "3", NaN])("rejects %s", (b) =>
    expect(() => checkBlock(b, 0)).toThrow(/block/));
});

describe("checkPolicy", () => {
  it.each(["LRU", "MRU"])("accepts %s", (p) => expect(() => checkPolicy(p)).not.toThrow());
  it.each(["lru", "FIFO", "", undefined])("rejects %s", (p) =>
    expect(() => checkPolicy(p)).toThrow(/policy/));
});

describe("createCache", () => {
    it("makes cacheBlocks / 4 sets of 4 empty ways", () => {
        expect(createCache(8)).toEqual([
            [null, null, null, null],
            [null, null, null, null],
        ]);
    });

    it.each([
        [4, 1],
        [16, 4],
        [512, 128],
    ])("cacheBlocks %s gives %s sets", (cacheBlocks, sets) => {
        expect(createCache(cacheBlocks)).toHaveLength(sets);
    });

    it("gives each set its own array", () => {
        const cache = createCache(8);
        cache[0][0] = 5;
        expect(cache[1][0]).toBe(null);
    });
});

describe("setIndexOf", () => {
    it.each([
        [0, 2, 0],
        [5, 2, 1],
        [14, 2, 0],
        [7, 4, 3],
        [9, 1, 0],
    ])("block %s with %s sets goes to set %s", (block, numSets, set) => {
        expect(setIndexOf(block, numSets)).toBe(set);
    });
});

describe("chooseVictim", () => {
  // order = ways, oldest first, newest last
  it("LRU picks the oldest way (front)", () => {
    expect(chooseVictim([2, 0, 3, 1], "LRU")).toBe(2);
  });

  it("MRU picks the newest way (back)", () => {
    expect(chooseVictim([2, 0, 3, 1], "MRU")).toBe(1);
  });
});

describe("touch", () => {
  it("moves an existing way to the back", () => {
    const order = [2, 0, 3, 1];
    touch(order, 0);
    expect(order).toEqual([2, 3, 1, 0]);
  });

  it("adds a new way to the back (first fill)", () => {
    const order = [0, 1];
    touch(order, 2);
    expect(order).toEqual([0, 1, 2]);
  });

  it("never duplicates a way", () => {
    const order = [0, 1];
    touch(order, 1);
    touch(order, 1);
    expect(order).toEqual([0, 1]);
  });
});

describe("copyCache", () => {
  it("copies values", () => {
    const original = [[1, null], [2, 3]];
    expect(copyCache(original)).toEqual(original);
  });

  // [...cache] alone would fail this: the inner rows would still be shared
  it("is independent of the original, including inner rows", () => {
    const original = [[1, null], [2, 3]];
    const copy = copyCache(original);
    original[0][0] = 99;
    expect(copy[0][0]).toBe(1);
  });
});

describe("simulate", () => {
  it("matches the 0, 2, 0 fixture", () => {
    const rows = simulate(config, "LRU", [0, 2, 0])
      .map(({ block, set, way, hit }) => ({ block, set, way, hit }));
    expect(rows).toEqual([
      { block: 0, set: 0, way: 0, hit: false },
      { block: 2, set: 0, way: 1, hit: false },
      { block: 0, set: 0, way: 0, hit: true },
    ]);
  });

  it("snapshots are per-step, not the final cache", () => {
    const steps = simulate(config, "LRU", [0, 2, 0]);
    expect(steps[0].cache[0]).toEqual([0, null, null, null]);
    expect(steps[1].cache[0]).toEqual([0, 2, null, null]);
  });

  it("records the evicted block (LRU evicts the oldest)", () => {
    // Set 0 with 8 blocks: 0, 2, 4, 6 fill ways 0-3, then 8 evicts the LRU block (0)
    const steps = simulate(config, "LRU", [0, 2, 4, 6, 8]);
    expect(steps[4]).toMatchObject({ block: 8, way: 0, hit: false, evicted: 0 });
    expect(steps[3].evicted).toBe(null); // filling an empty way evicts nothing
  });

  it("MRU evicts the most recently used block", () => {
    const steps = simulate(config, "MRU", [0, 2, 4, 6, 8]);
    expect(steps[4]).toMatchObject({ block: 8, way: 3, hit: false, evicted: 6 });
  });

  it("a hit updates recency", () => {
    const steps = simulate(config, "LRU", [0, 2, 4, 6, 0, 8]);
    expect(steps[5]).toMatchObject({ way: 1, evicted: 2 });
  });

  it.each([
    [4, 16, 0, 4],
    [8, 32, 0, 8],
    [512, 2048, 0, 512],
  ])("sequential, cacheBlocks %s: %s accesses, LRU %s hits, MRU %s hits",
    (cacheBlocks, accesses, lruHits, mruHits) => {
      const cfg = { ...config, cacheBlocks };
      const seq = sequential(cacheBlocks);
      const lru = simulate(cfg, "LRU", seq);
      const mru = simulate(cfg, "MRU", seq);
      expect(lru).toHaveLength(accesses);
      expect(hitsOf(lru)).toBe(lruHits);
      expect(hitsOf(mru)).toBe(mruHits);
    });

  // Step 3 hand trace: 8 cache blocks (2 sets), worked out on paper before coding.
  // Same sequence for both policies. They diverge at access 8 (block 8).
  describe("Step 3 hand trace: 0, 2, 4, 6, 1, 3, 0, 8, 2, 5, 0, 4", () => {
    const handTraceSeq = [0, 2, 4, 6, 1, 3, 0, 8, 2, 5, 0, 4];
    const rowsOf = (steps) =>
      steps.map(({ block, set, way, hit, evicted }) => ({ block, set, way, hit, evicted }));

    it("LRU: 2 hits, final set 0 = [0, 8, 2, 4]", () => {
      const steps = simulate(config, "LRU", handTraceSeq);
      expect(rowsOf(steps)).toEqual([
        { block: 0, set: 0, way: 0, hit: false, evicted: null },
        { block: 2, set: 0, way: 1, hit: false, evicted: null },
        { block: 4, set: 0, way: 2, hit: false, evicted: null },
        { block: 6, set: 0, way: 3, hit: false, evicted: null },
        { block: 1, set: 1, way: 0, hit: false, evicted: null },
        { block: 3, set: 1, way: 1, hit: false, evicted: null },
        { block: 0, set: 0, way: 0, hit: true,  evicted: null },
        { block: 8, set: 0, way: 1, hit: false, evicted: 2 }, // 2 is oldest
        { block: 2, set: 0, way: 2, hit: false, evicted: 4 }, // 4 is oldest
        { block: 5, set: 1, way: 2, hit: false, evicted: null },
        { block: 0, set: 0, way: 0, hit: true,  evicted: null },
        { block: 4, set: 0, way: 3, hit: false, evicted: 6 }, // 6 is oldest
      ]);
      expect(steps.at(-1).cache).toEqual([
        [0, 8, 2, 4],
        [1, 3, 5, null],
      ]);
    });

    it("MRU: 3 hits, final set 0 = [8, 0, 4, 6]", () => {
      const steps = simulate(config, "MRU", handTraceSeq);
      expect(rowsOf(steps)).toEqual([
        { block: 0, set: 0, way: 0, hit: false, evicted: null },
        { block: 2, set: 0, way: 1, hit: false, evicted: null },
        { block: 4, set: 0, way: 2, hit: false, evicted: null },
        { block: 6, set: 0, way: 3, hit: false, evicted: null },
        { block: 1, set: 1, way: 0, hit: false, evicted: null },
        { block: 3, set: 1, way: 1, hit: false, evicted: null },
        { block: 0, set: 0, way: 0, hit: true,  evicted: null },
        { block: 8, set: 0, way: 0, hit: false, evicted: 0 }, // 0 was just used
        { block: 2, set: 0, way: 1, hit: true,  evicted: null },
        { block: 5, set: 1, way: 2, hit: false, evicted: null },
        { block: 0, set: 0, way: 1, hit: false, evicted: 2 }, // 2 was just used
        { block: 4, set: 0, way: 2, hit: true,  evicted: null },
      ]);
      expect(steps.at(-1).cache).toEqual([
        [8, 0, 4, 6],
        [1, 3, 5, null],
      ]);
    });
  });

  describe("rejects bad input before simulating", () => {
    it("bad config", () => {
      expect(() => simulate({ ...config, cacheBlocks: 6 }, "LRU", [0])).toThrow(/cacheBlocks/);
    });
    it("bad policy", () => {
      expect(() => simulate(config, "lru", [0])).toThrow(/policy/);
    });
    it("non-array sequence", () => {
      expect(() => simulate(config, "LRU", "0,2,0")).toThrow(/sequence/);
    });
    it("out-of-range block, naming the access number", () => {
      expect(() => simulate(config, "LRU", [0, 2, 1024])).toThrow(/access 3/);
    });
  });
});
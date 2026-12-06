// T05: engine tests on the three real test cases (sequential, mid-repeat, random).
// simulate.test.js covers the engine's helpers and the doc's hand trace; this file
// runs the T06 generators through simulate() and checks the results three ways:
//   1. against hand traces worked out on paper (n = 4, one set),
//   2. against invariants that every step must satisfy,
//   3. against a separate reference model written a different way.
import { describe, it, expect } from "vitest";
import { simulate } from "./simulate.js";
import { generateSequential, generateMidRepeat, generateRandom } from "./sequences.js";
import { WAYS, MAX_PATTERN_CACHE_BLOCKS } from "./constants.js";

const baseConfig = {
  blockSize: 16,
  readPolicy: "load-through",
  cacheAccessTime: 1,
  memoryAccessTime: 10,
};
const configFor = (cacheBlocks) => ({ ...baseConfig, cacheBlocks });

/** "H" or "M" per access, so a whole trace reads as one string. */
const pattern = (steps) => steps.map((s) => (s.hit ? "H" : "M")).join("");
const hitsOf = (steps) => steps.filter((s) => s.hit).length;

/** Seeded random source (Park-Miller), so random-case failures can be replayed. */
function seededRng(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/**
 * Reference model, written independently of simulate(): each set is a list of
 * memory blocks ordered oldest-used first. It tracks blocks, not ways, so it shares
 * no logic with the engine. Returns { hit, evicted } per access, and the final sets.
 */
function referenceModel(cacheBlocks, policy, sequence) {
  const numSets = cacheBlocks / WAYS;
  const sets = Array.from({ length: numSets }, () => []);
  const results = sequence.map((block) => {
    const set = sets[block % numSets];
    const at = set.indexOf(block);
    if (at !== -1) {
      set.splice(at, 1);
      set.push(block);
      return { hit: true, evicted: null };
    }
    let evicted = null;
    if (set.length === WAYS) {
      evicted = policy === "LRU" ? set.shift() : set.pop();
    }
    set.push(block);
    return { hit: false, evicted };
  });
  return { results, sets };
}

/** Returns the first broken rule in one set's row, or null if the row is valid. */
function rowProblem(row, setIndex, numSets) {
  const filled = row.filter((b) => b !== null);
  if (new Set(filled).size !== filled.length) return `set ${setIndex} holds a block twice`;
  const stray = filled.find((b) => b % numSets !== setIndex);
  return stray === undefined ? null : `block ${stray} is in set ${setIndex}`;
}

/**
 * Checks that every step agrees with its own cache snapshot and with mapping rules.
 * Builds a list of problems and asserts once, so n = 512 (5120 steps) stays fast.
 */
function expectValidSteps(steps, cacheBlocks, sequence) {
  const numSets = cacheBlocks / WAYS;
  const problems = [];
  expect(steps).toHaveLength(sequence.length);

  steps.forEach((step, i) => {
    const at = `access ${i + 1} (block ${step.block})`;
    const row = step.cache[step.set];
    if (step.block !== sequence[i]) problems.push(`${at}: wrong block`);
    if (step.set !== step.block % numSets) problems.push(`${at}: wrong set`);
    if (!(step.way >= 0 && step.way < WAYS)) problems.push(`${at}: way out of range`);
    // the accessed block sits in the reported way after the access
    if (row[step.way] !== step.block) problems.push(`${at}: block not in its way`);
    // a hit never evicts; an eviction only happens on a miss into a full set
    if (step.hit && step.evicted !== null) problems.push(`${at}: hit evicted a block`);
    if (step.evicted !== null) {
      if (step.evicted % numSets !== step.set) problems.push(`${at}: evicted block from another set`);
      if (row.includes(step.evicted)) problems.push(`${at}: evicted block still cached`);
      if (row.includes(null)) problems.push(`${at}: evicted while a way was empty`);
    }
    // only the accessed set changes, so checking it each step covers the whole cache
    const bad = rowProblem(row, step.set, numSets);
    if (bad) problems.push(`${at}: ${bad}`);
  });

  // and once over every set at the end
  steps.at(-1).cache.forEach((row, s) => {
    const bad = rowProblem(row, s, numSets);
    if (bad) problems.push(`final: ${bad}`);
  });

  expect(problems).toEqual([]);
}

/** Compares simulate() with the reference model, step by step and at the end. */
function expectMatchesReference(cacheBlocks, policy, sequence) {
  const steps = simulate(configFor(cacheBlocks), policy, sequence);
  const { results, sets } = referenceModel(cacheBlocks, policy, sequence);
  expect(steps.map(({ hit, evicted }) => ({ hit, evicted }))).toEqual(results);
  const finalSets = steps.at(-1).cache.map((row) => row.filter((b) => b !== null).sort((a, b) => a - b));
  expect(finalSets).toEqual(sets.map((set) => [...set].sort((a, b) => a - b)));
  return steps;
}

describe("n = 4 (one set): hand traces", () => {
  const config = configFor(4);

  // Sequential n=4: 0..7 twice. One set of 4 ways, and 8 distinct blocks cycle through it.
  // LRU always evicts the block that is needed next, so every access misses.
  // MRU: pass 1 fills 0..3, then 4..7 all go through way 3, leaving [0, 1, 2, 7].
  // Pass 2: 0, 1, 2 hit; 3 misses and evicts 2 (just used); 4..6 churn way 2; 7 hits.
  it("sequential: LRU 0 hits, MRU 4 hits, final grids", () => {
    const seq = generateSequential(4);
    const lru = simulate(config, "LRU", seq);
    const mru = simulate(config, "MRU", seq);

    expect(pattern(lru)).toBe("MMMMMMMM" + "MMMMMMMM");
    expect(pattern(mru)).toBe("MMMMMMMM" + "HHHMMMMH");
    expect(lru.at(-1).cache).toEqual([[4, 5, 6, 7]]);
    expect(mru[7].cache).toEqual([[0, 1, 2, 7]]);
    expect(mru.at(-1).cache).toEqual([[0, 1, 6, 7]]);
  });

  // Mid-repeat n=4 (40 accesses), traced on paper:
  //   0,1,2,3 | 0..7 | 0..7 | 3,2,1,0 | 7..0 | 7..0
  // LRU: only the 0..3 at the start of the first 0..7 pass hit (4 hits).
  // MRU: 17 hits; blocks 0, 1, 2 stay pinned for a long time and later 2, 3 do.
  it("mid-repeat LRU: 4 hits, every access after the first 0..3 reuse misses", () => {
    const steps = simulate(config, "LRU", generateMidRepeat(4));
    expect(pattern(steps)).toBe(
      "MMMM" + "HHHHMMMM" + "MMMMMMMM" + "MMMM" + "MMMMMMMM" + "MMMMMMMM",
    );
    expect(hitsOf(steps)).toBe(4);
    expect(steps.at(-1).cache).toEqual([[3, 2, 1, 0]]);
  });

  it("mid-repeat MRU: 17 hits, matches the hand trace step by step", () => {
    const steps = simulate(config, "MRU", generateMidRepeat(4));
    expect(pattern(steps)).toBe(
      "MMMM" + "HHHHMMMM" + "HHHMMMMH" + "MMHH" + "MHMMMHHM" + "HMMMHHMH",
    );
    expect(hitsOf(steps)).toBe(17);
    expect(steps.at(-1).cache).toEqual([[4, 0, 3, 1]]);
  });

  it("mid-repeat MRU: evictions at the key points of the hand trace", () => {
    const steps = simulate(config, "MRU", generateMidRepeat(4));
    // first 4 of pass 1 evicts 3, the most recent block
    expect(steps[8]).toMatchObject({ block: 4, hit: false, way: 3, evicted: 3 });
    // pass 2: 3 misses and evicts 2, the block just hit
    expect(steps[15]).toMatchObject({ block: 3, hit: false, way: 2, evicted: 2 });
    // reversed half starts: 3 evicts 7, which was used last
    expect(steps[20]).toMatchObject({ block: 3, hit: false, way: 3, evicted: 7 });
    // last access: 0 hits
    expect(steps[39]).toMatchObject({ block: 0, hit: true, way: 1, evicted: null });
  });
});

describe("invariants hold on every step", () => {
  const sizes = [4, 8, 16, 32, MAX_PATTERN_CACHE_BLOCKS];
  const policies = ["LRU", "MRU"];

  describe.each(policies)("%s", (policy) => {
    it.each(sizes)("sequential, n = %s", (n) => {
      const seq = generateSequential(n);
      expectValidSteps(simulate(configFor(n), policy, seq), n, seq);
    });

    it.each(sizes)("mid-repeat, n = %s", (n) => {
      const seq = generateMidRepeat(n);
      expectValidSteps(simulate(configFor(n), policy, seq), n, seq);
    });

    it.each(sizes)("random, n = %s", (n) => {
      const seq = generateRandom(seededRng(n));
      expectValidSteps(simulate(configFor(n), policy, seq), n, seq);
    });
  });
});

describe("matches the reference model", () => {
  const sizes = [4, 8, 16, 64, MAX_PATTERN_CACHE_BLOCKS];

  describe.each(["LRU", "MRU"])("%s", (policy) => {
    it.each(sizes)("sequential and mid-repeat, n = %s", (n) => {
      expectMatchesReference(n, policy, generateSequential(n));
      expectMatchesReference(n, policy, generateMidRepeat(n));
    });

    it.each(sizes)("20 seeded random sequences, n = %s", (n) => {
      for (let seed = 1; seed <= 20; seed++) {
        expectMatchesReference(n, policy, generateRandom(seededRng(seed)));
      }
    });

    // Small block range so the 64 accesses actually collide and cause evictions.
    it("random with heavy reuse (blocks 0..15), n = 4 and 8", () => {
      for (let seed = 1; seed <= 20; seed++) {
        const rng = seededRng(seed);
        const seq = generateRandom(() => rng() / 64);
        expect(Math.max(...seq)).toBeLessThan(16);
        expectMatchesReference(4, policy, seq);
        expectMatchesReference(8, policy, seq);
      }
    });
  });
});

describe("n = 512 (largest cache, 128 sets)", () => {
  const config = configFor(MAX_PATTERN_CACHE_BLOCKS);

  it("mid-repeat uses blocks up to 1023 and both policies see the same 5120 accesses", () => {
    const seq = generateMidRepeat(MAX_PATTERN_CACHE_BLOCKS);
    const lru = simulate(config, "LRU", seq);
    const mru = simulate(config, "MRU", seq);
    expect(lru).toHaveLength(5120);
    expect(mru).toHaveLength(5120);
    expect(lru.map((s) => s.block)).toEqual(mru.map((s) => s.block));
    expect(Math.max(...seq)).toBe(1023);
  });

  it("random: 64 accesses into 128 sets, all misses except true repeats", () => {
    const seq = generateRandom(seededRng(7));
    const steps = simulate(config, "LRU", seq);
    // with 128 sets of 4, no set can fill up from 64 accesses unless 5+ blocks share
    // a set; a hit can only happen on a block seen before
    steps.forEach((s, i) => {
      expect(s.hit).toBe(seq.slice(0, i).includes(s.block));
    });
  });
});

describe("n above 512 (random only)", () => {
  describe.each(["LRU", "MRU"])("%s", (policy) => {
    it.each([1024, 4096])("random, n = %s: 64 valid steps", (n) => {
      const seq = generateRandom(seededRng(n));
      const steps = simulate(configFor(n), policy, seq);
      expect(steps).toHaveLength(64);
      expectValidSteps(steps, n, seq);
    });
  });

  it.each([1024, 4096])("n = %s: both policies see the same 64 blocks", (n) => {
    const seq = generateRandom(seededRng(n));
    const lru = simulate(configFor(n), "LRU", seq);
    const mru = simulate(configFor(n), "MRU", seq);
    expect(lru.map((s) => s.block)).toEqual(mru.map((s) => s.block));
  });
});
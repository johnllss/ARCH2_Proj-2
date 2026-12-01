import { describe, it, expect } from "vitest";
import { formatStep, formatLogLines, formatLog } from "./logFormatter.js";

const emptyCache = [[null, null, null, null]];

describe("formatStep", () => {
  it("formats a HIT step with no eviction", () => {
    const step = {
      block: 5,
      set: 1,
      way: 2,
      hit: true,
      evicted: null,
      cache: emptyCache,
    };

    expect(formatStep(step, 0)).toBe(
      "Access #1 | Block 5 | Set 1 | Way 2 | HIT | Evicted: None"
    );
  });

  it("formats a MISS step without eviction", () => {
    const step = {
      block: 12,
      set: 0,
      way: 3,
      hit: false,
      evicted: null,
      cache: emptyCache,
    };

    expect(formatStep(step, 1)).toBe(
      "Access #2 | Block 12 | Set 0 | Way 3 | MISS | Evicted: None"
    );
  });

  it("formats a MISS step with eviction", () => {
    const step = {
      block: 20,
      set: 0,
      way: 1,
      hit: false,
      evicted: 4,
      cache: emptyCache,
    };

    expect(formatStep(step, 4)).toBe(
      "Access #5 | Block 20 | Set 0 | Way 1 | MISS | Evicted: Block 4"
    );
  });

  it("formats evicted block 0 as Block 0 rather than None", () => {
    const step = {
      block: 16,
      set: 0,
      way: 0,
      hit: false,
      evicted: 0,
      cache: emptyCache,
    };

    expect(formatStep(step, 4)).toBe(
      "Access #5 | Block 16 | Set 0 | Way 0 | MISS | Evicted: Block 0"
    );
  });
});

describe("formatLogLines and formatLog", () => {
  const sampleSteps = [
    { block: 0, set: 0, way: 0, hit: false, evicted: null, cache: emptyCache },
    { block: 0, set: 0, way: 0, hit: true, evicted: null, cache: emptyCache },
    { block: 16, set: 0, way: 0, hit: false, evicted: 0, cache: emptyCache },
  ];

  it("returns one formatted line per step from formatLogLines", () => {
    expect(formatLogLines(sampleSteps)).toEqual([
      "Access #1 | Block 0 | Set 0 | Way 0 | MISS | Evicted: None",
      "Access #2 | Block 0 | Set 0 | Way 0 | HIT | Evicted: None",
      "Access #3 | Block 16 | Set 0 | Way 0 | MISS | Evicted: Block 0",
    ]);
  });

  it("returns a newline-joined string from formatLog", () => {
    expect(formatLog(sampleSteps)).toBe(
      [
        "Access #1 | Block 0 | Set 0 | Way 0 | MISS | Evicted: None",
        "Access #2 | Block 0 | Set 0 | Way 0 | HIT | Evicted: None",
        "Access #3 | Block 16 | Set 0 | Way 0 | MISS | Evicted: Block 0",
      ].join("\n")
    );
  });

  it("returns an empty array / empty string for an empty trace", () => {
    expect(formatLogLines([])).toEqual([]);
    expect(formatLog([])).toBe("");
  });
});

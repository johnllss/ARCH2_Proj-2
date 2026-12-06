import { describe, it, expect } from "vitest";
import { validateConfig, isPowerOfTwo } from "./validateConfig.js";

const valid = {
  blockSize: 16,
  cacheBlocks: 32,
  readPolicy: "load-through",
  cacheAccessTime: 1,
  memoryAccessTime: 10,
};

const withField = (field, value) => ({ ...valid, [field]: value });

describe("isPowerOfTwo", () => {
  it.each([1, 2, 4, 1024, 2 ** 40])("accepts %s", (n) => {
    expect(isPowerOfTwo(n)).toBe(true);
  });

  // 2 ** 32 + 2 catches the 32-bit bitwise trap
  it.each([0, -2, 3, 6, 1.5, 2 ** 32 + 2, NaN, "16"])("rejects %s", (n) => {
    expect(isPowerOfTwo(n)).toBe(false);
  });
});

describe("validateConfig", () => {
  it("accepts a valid config", () => {
    expect(() => validateConfig(valid)).not.toThrow();
  });

  it("rejects a missing config", () => {
    expect(() => validateConfig(null)).toThrow(/config/);
  });

  it("names the field, the value, and the rule", () => {
    expect(() => validateConfig(withField("blockSize", 3))).toThrow(
      "Invalid blockSize: received 3. Must be a power of 2, at least 2 words."
    );
  });

  describe("blockSize", () => {
    it.each([2, 16])("accepts %s", (v) => {
      expect(() => validateConfig(withField("blockSize", v))).not.toThrow();
    });
    it.each([0, 1, 3, -2, 2.5, "16"])("rejects %s", (v) => {
      expect(() => validateConfig(withField("blockSize", v))).toThrow(/blockSize/);
    });
  });

  describe("cacheBlocks", () => {
    it.each([4, 16, 32, 512, 1024, 4096])("accepts %s", (v) => {
      expect(() => validateConfig(withField("cacheBlocks", v))).not.toThrow();
    });
    it.each([0, 1, 2, 6, -4, 8.5])("rejects %s", (v) => {
      expect(() => validateConfig(withField("cacheBlocks", v))).toThrow(/cacheBlocks/);
    });
  });

  describe("readPolicy", () => {
    it.each(["load-through", "non-load-through"])("accepts %s", (v) => {
      expect(() => validateConfig(withField("readPolicy", v))).not.toThrow();
    });
    it.each(["Load-through", "load-thru", "", undefined])("rejects %s", (v) => {
      expect(() => validateConfig(withField("readPolicy", v))).toThrow(/readPolicy/);
    });
  });

  describe.each(["cacheAccessTime", "memoryAccessTime"])("%s", (field) => {
    it.each([1, 100])("accepts %s", (v) => {
      expect(() => validateConfig(withField(field, v))).not.toThrow();
    });
    it.each([0, -1, 1.5, "10", undefined])("rejects %s", (v) => {
      expect(() => validateConfig(withField(field, v))).toThrow(new RegExp(field));
    });
  });
});
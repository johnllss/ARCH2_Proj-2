import { MAX_CACHE_BLOCKS } from "./constants.js";

const READ_POLICIES = ["load-through", "non-load-through"];

/**
 * True if n = positive integer power of 2
 * @param {unknown} n
 */
export function isPowerOfTwo(n) {
    if(!Number.isSafeInteger(n) || n < 1) return false;

    let rest = n;
    while (rest % 2 === 0) rest /= 2;
    return rest === 1;
}

/** Show string in quotes so "8" and 8 look different in errors */
function show(value) {
    return typeof value === "string" ? `"${value}"` : String(value);
}

/** Throw an error naming the field, the value recieved, and the rule */
function fail(field, value, rule) {
    throw new Error(`Invalid ${field}: received ${show(value)}. ${rule}.`);
}

function checkBlockSize(value) {
    if (!isPowerOfTwo(value) || value < 2) {
        fail("blockSize", value, "Must be a power of 2, at least 2 words");
    }
}

// TODO: recheck specs
function checkCacheBlocks(value) {
    if (!isPowerOfTwo(value) || value < 4 || value > MAX_CACHE_BLOCKS) {
        fail("cacheBlocks", value, `Must be a power of 2, from 4 to ${MAX_CACHE_BLOCKS}`);
    }
}

function checkReadPolicy(value) {
    if (!READ_POLICIES.includes(value)) {
        fail("readPolicy", value, `Must be one of: ${READ_POLICIES.join(", ")}`);
    }
}

function checkAccessTime(field, value) {
    if (!Number.isSafeInteger(value) || value < 1) {
        fail(field, value, "Must be a whole number of time units, at least 1");
    }
}

/**
 * Throws a clear error if any config field breaks the spec
 * Return nothing when the config is valid
 * @param {import("./types.js").Config} config
 */
export function validateConfig(config) {
    if (config === null || typeof config !== "object") {
        fail("config", config, "Must be an object");
    }

    checkBlockSize(config.blockSize);
    checkCacheBlocks(config.cacheBlocks);
    checkReadPolicy(config.readPolicy);
    checkAccessTime("cacheAccessTime", config.cacheAccessTime);
    checkAccessTime("memoryAccessTime", config.memoryAccessTime);
}
import { MEMORY_BLOCKS, WAYS } from "./constants.js";
import { validateConfig } from "./validateConfig.js";

const POLICIES = ["LRU", "MRU"];

/** throws if block is not an integer in 0..MEMORY_BLOCKS - 1. index is 0-based */
export function checkBlock(block, index) {
    if (!Number.isSafeInteger(block) || block < 0 || block >= MEMORY_BLOCKS) {
        throw new Error(`Invalid block at access ${index + 1}: received ${block}. Must be an integer from 0 to ${MEMORY_BLOCKS - 1}.`);
    }
}

/** case-sensitive on purpose */
export function checkPolicy(policy) {
    if (!POLICIES.includes(policy)) {
        throw new Error(`Invalid policy: received ${policy}. Must be one of: ${POLICIES.join(", ")}`);
    }
}

/**
 * @param {number} cacheBlocks already validated: power of 2, >= 4
 * @returns {import("./types.js").CacheState} [set][way], all null
 */
export function createCache(cacheBlocks) {
    const sets = cacheBlocks / WAYS;
    
    return Array.from({ length: sets}, () => Array(WAYS).fill(null));
}

/** Set-associative mapping: block number and number of sets */
export function setIndexOf(block, numSets) {
    return block % numSets;
}

/** 
 * @param {number[]} order ways in this set, oldest first, newest last
 * @param {"LRU"|"MRU"} policy
 */
export function chooseVictim(order, policy) {
    return policy === "LRU" ? order[0] : order[order.length - 1];
}

/** mark `way` as most recently used: remove it (if present), then add it at the end */
export function touch(order, way) {
    const i = order.indexOf(way);

    if (i !== -1) order.splice(i, 1);
    order.push(way);
}

export function copyCache(cache) {
    return cache.map((row) => [...row]);
}

/**
 * runs the access sequence through a 4-way BSA
 * @param {import("./types.js").Config} config
 * @param {"LRU"|"MRU"} policy
 * @param {number[]} sequence memory block numbers
 * @returns {import("./types.js").Step[]} one Step per access, cache snapshot after the access
 */
export function simulate(config, policy, sequence) {
    // fail fast
    validateConfig(config);
    checkPolicy(policy);
    if (!Array.isArray(sequence)) throw new Error("Invalid sequence: must be an array of block numbers");
    sequence.forEach(checkBlock);

    const cache = createCache(config.cacheBlocks);
    const recency = cache.map(() => []);
    const steps = [];

    for (const block of sequence) {
        const set = setIndexOf(block, cache.length);
        const row = cache[set];
        const order = recency[set];

        let way = row.indexOf(block);
        const hit = way !== -1;
        let evicted = null;

        if (!hit) {
            way = row.indexOf(null);
            
            if (way === -1) {
                way = chooseVictim(order, policy);
                evicted = row[way];
            }

            row[way] = block;
        }

        touch(order, way);
        steps.push({ block, set, way, hit, evicted, cache: copyCache(cache) });
    }

    return steps;
}

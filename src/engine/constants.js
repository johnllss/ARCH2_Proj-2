// constants from specs

// MM = 1024 capped
export const MEMORY_BLOCKS = 1024;

// Machine 7: 4-way block-set-associative
export const WAYS = 4;

// Group decision: cacheBlocks <= 512, so test sequences (up to block 2n-1) stay within memory
export const MAX_CACHE_BLOCKS = 512;
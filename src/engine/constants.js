// constants from specs

// MM = 1024 capped
export const MEMORY_BLOCKS = 1024;

// Machine 7: 4-way block-set-associative
export const WAYS = 4;

// highest block the sequential and mid-repeat tests read is 2n - 1, so they only fit in MM while n <= MEMORY_BLOCKS / 2
export const MAX_PATTERN_CACHE_BLOCKS = MEMORY_BLOCKS / 2;
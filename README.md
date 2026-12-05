# ARCH2 Project #2 — Machine 7: 4-Way BSA Cache Simulator (LRU vs. MRU)

## Introduction

This repository implements the **Machine 7 Cache Memory Simulator** for **CSARCH2 Case Study Project #2**. It models and compares two replacement policies on a **4-Way Block Set Associative (BSA)** cache:

- **4-Way BSA + LRU** (Least Recently Used)
- **4-Way BSA + MRU** (Most Recently Used)

The web application (built with **Vite**, **React**, and **Vitest**) executes both policies side by side on the exact same validated configuration and memory-block access sequence, displaying all seven required performance metrics, an interactive **step-by-step animated cache trace**, a **final cache snapshot grid**, and an **always-visible line-by-line access log**.

---

## System Specifications & Parameters

| Parameter | Specification |
| --- | --- |
| **Cache Organization** | 4-Way Block Set Associative ($W = 4$ ways per set) |
| **Number of Sets ($S$)** | $S = n / 4$, where $n$ is the total number of cache blocks |
| **Set Mapping Function** | $\text{setIndex} = \text{blockNumber} \bmod S$ |
| **Cache Size ($n$)** | Power of 2, $4 \le n \le 512$ blocks (default: $16$ blocks = $4$ sets $\times$ $4$ ways) |
| **Block Size ($B$)** | Power of 2, $B \ge 2$ words (default: $16$ words) |
| **Main Memory Size** | Fixed at $1{,}024$ blocks (block indices `0–1023`) |
| **Replacement Policies** | `LRU` vs. `MRU` (compared side by side on identical traces) |
| **Read Policies** | `non-load-through` and `load-through` |
| **Default Access Latencies** | Cache access time $t_{\text{cache}} = 1\text{ ns}$, Main memory access time $t_{\text{mem}} = 10\text{ ns}$ (configurable positive integers) |

### Timing & Performance Formulas

Given $H$ cache hits, $M$ cache misses, and $N = H + M$ total memory accesses:

1. **Total Memory Accesses:** $N = H + M$
2. **Cache Hit Rate (%):** $\text{Hit Rate} = \frac{H}{N} \times 100\%$
3. **Cache Miss Rate (%):** $\text{Miss Rate} = \frac{M}{N} \times 100\%$
4. **Miss Penalty ($t_{\text{miss}}$):**
   - **Non-Load-Through:** $t_{\text{miss}} = t_{\text{cache}} + (B \times t_{\text{mem}}) + t_{\text{cache}}$
     *(With $B = 16$, $t_{\text{cache}} = 1\text{ ns}$, $t_{\text{mem}} = 10\text{ ns}$: $t_{\text{miss}} = 1 + 160 + 1 = 162\text{ ns}$.)*
   - **Load-Through:** $t_{\text{miss}} = t_{\text{cache}} + t_{\text{mem}}$
     *(With $t_{\text{cache}} = 1\text{ ns}$, $t_{\text{mem}} = 10\text{ ns}$: $t_{\text{miss}} = 1 + 10 = 11\text{ ns}$.)*
5. **Total Memory Access Time:**
   $$T_{\text{total}} = (H \times t_{\text{cache}}) + (M \times t_{\text{miss}})$$
6. **Average Memory Access Time (AMAT):**
   $$\text{AMAT} = \frac{T_{\text{total}}}{N} = \left(\frac{H}{N}\right) t_{\text{cache}} + \left(\frac{M}{N}\right) t_{\text{miss}}$$

---

## Getting Started

```bash
# Install dependencies
npm install

# Start the development server
npm run dev

# Run the Vitest unit test suite
npm test

# Run the Oxlint linter
npm run lint

# Build for production
npm run build
```

### Project Structure

- `src/engine/constants.js` & `src/engine/types.js` — Shared Machine 7 constants and JSDoc typedefs (`Config`, `Step`, `Stats`).
- `src/engine/validateConfig.js` — Configuration validator enforcing power-of-2 and range constraints.
- `src/engine/simulate.js` — 4-Way BSA cache engine supporting both `LRU` and `MRU`.
- `src/engine/sequences.js` — Test case sequence generators (`generateSequential`, `generateMidRepeat`, `generateRandom`).
- `src/engine/statistics.js` — Seven statistics & timing calculator (`computeMissPenalty`, `computeStats`).
- `src/engine/logFormatter.js` — Human-readable single-line and multiline trace log formatters (`formatStep`, `formatLogLines`, `formatLog`).
- `src/components/` — `ConfigForm`, `StatsPanel`, `TraceViewer`, `CacheGrid`, and `LogPanel`.
- `src/App.jsx` — Side-by-side LRU vs. MRU simulation controller wired to the engine modules.

---

## Test Case Analysis

### 1. Sequential Sequence Analysis

> *Pattern: Blocks `0` to `2n - 1`, repeated twice ($4n$ total accesses).*
>
> *TODO T22*

---

### 2. Mid-Repeat Sequence Analysis

**Pattern Specification:** Start at blocks `0` to `n - 1`, then repeat `0` to `2n - 1` twice; afterward, reverse each part in the same order (`n - 1` down to `0`, then `2n - 1` down to `0` twice). Total length = $2(n + 2 \cdot 2n) = 10n$ accesses.

- For $n = 4$ ($40$ accesses): `0..3`, `0..7`, `0..7`, `3..0`, `7..0`, `7..0`
- For $n = 8$ ($80$ accesses): `0..7`, `0..15`, `0..15`, `7..0`, `15..0`, `15..0`
- For $n = 16$ ($160$ accesses): `0..15`, `0..31`, `0..31`, `15..0`, `31..0`, `31..0`

All runs below use the simulator defaults: **Block Size $B = 16$ words**, **$t_{\text{cache}} = 1\text{ ns}$**, and **$t_{\text{mem}} = 10\text{ ns}$**.

#### Table 2A — Non-Load-Through Policy ($t_{\text{miss}} = 1 + 16 \times 10 + 1 = 162\text{ ns}$)

| Cache Blocks ($n$) | Sets ($S = n/4$) | Policy | Accesses | Hits | Misses | Hit Rate | Miss Rate | AMAT (ns) | Total Time (ns) |
| ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 4 | 1 | 4-Way BSA + LRU | 40 | 4 | 36 | 10.00% | 90.00% | 145.90 | 5,836 |
| 4 | 1 | 4-Way BSA + MRU | 40 | 17 | 23 | 42.50% | 57.50% | 93.58 *(93.575)* | 3,743 |
| 8 | 2 | 4-Way BSA + LRU | 80 | 8 | 72 | 10.00% | 90.00% | 145.90 | 11,672 |
| 8 | 2 | 4-Way BSA + MRU | 80 | 34 | 46 | 42.50% | 57.50% | 93.58 *(93.575)* | 7,486 |
| 16 | 4 | 4-Way BSA + LRU | 160 | 16 | 144 | 10.00% | 90.00% | 145.90 | 23,344 |
| 16 | 4 | 4-Way BSA + MRU | 160 | 68 | 92 | 42.50% | 57.50% | 93.58 *(93.575)* | 14,972 |

#### Table 2B — Load-Through Policy ($t_{\text{miss}} = 1 + 10 = 11\text{ ns}$)

| Cache Blocks ($n$) | Sets ($S = n/4$) | Policy | Accesses | Hits | Misses | Hit Rate | Miss Rate | AMAT (ns) | Total Time (ns) |
| ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 4 | 1 | 4-Way BSA + LRU | 40 | 4 | 36 | 10.00% | 90.00% | 10.00 | 400 |
| 4 | 1 | 4-Way BSA + MRU | 40 | 17 | 23 | 42.50% | 57.50% | 6.75 | 270 |
| 8 | 2 | 4-Way BSA + LRU | 80 | 8 | 72 | 10.00% | 90.00% | 10.00 | 800 |
| 8 | 2 | 4-Way BSA + MRU | 80 | 34 | 46 | 42.50% | 57.50% | 6.75 | 540 |
| 16 | 4 | 4-Way BSA + LRU | 160 | 16 | 144 | 10.00% | 90.00% | 10.00 | 1,600 |
| 16 | 4 | 4-Way BSA + MRU | 160 | 68 | 92 | 42.50% | 57.50% | 6.75 | 1,080 |

#### Per-Segment Breakdown ($n = 4$, 1 Set $\times$ 4 Ways)

| Segment | Accesses | LRU Hits | LRU End Cache | MRU Hits | MRU End Cache |
| --- | --- | --- | --- | --- | --- |
| 1. Forward warmup (`0..3`) | 4 | 0/4 (`—`) | `[0, 1, 2, 3]` | 0/4 (`—`) | `[0, 1, 2, 3]` |
| 2. Forward sweep 1 (`0..7`) | 8 | 4/8 (`0, 1, 2, 3`) | `[4, 5, 6, 7]` | 4/8 (`0, 1, 2, 3`) | `[0, 1, 2, 7]` |
| 3. Forward sweep 2 (`0..7`) | 8 | 0/8 (`—`) | `[4, 5, 6, 7]` | 4/8 (`0, 1, 2, 7`) | `[0, 1, 6, 7]` |
| 4. Reversed warmup (`3..0`) | 4 | 0/4 (`—`) | `[3, 2, 1, 0]` | 2/4 (`1, 0`) | `[0, 1, 6, 2]` |
| 5. Reversed sweep 1 (`7..0`) | 8 | 0/8 (`—`) | `[3, 2, 1, 0]` | 3/8 (`6, 2, 1`) | `[7, 0, 3, 2]` |
| 6. Reversed sweep 2 (`7..0`) | 8 | 0/8 (`—`) | `[3, 2, 1, 0]` | 4/8 (`7, 3, 2, 0`) | `[4, 0, 3, 1]` |
| **Total** | **40** | **4/40 (10.00%)** | — | **17/40 (42.50%)** | — |

#### Technical Explanation

1. **Why LRU thrashes on cyclic $2n$ sweeps:**
   The Mid-Repeat working set spans $2n$ blocks—exactly **twice** the cache capacity ($n$ blocks). After the initial `0..n-1` warmup fills the cache, the first half of forward sweep 1 (`0..n-1`) hits, yielding all $n$ of LRU's hits. Once the upper half (`n..2n-1`) arrives, LRU evicts the oldest blocks (`0..n-1`) in order. When forward sweep 2 restarts at block `0`, every block needed next was just evicted, causing **0% hits** for the entire rest of the trace (both the second forward sweep and the entire reversed half).
2. **Why MRU outperforms LRU (+32.50 percentage points, 4.25$\times$ more hits):**
   When a miss occurs on a full set, MRU evicts only the **most recently used** way rather than the oldest way. During `4, 5, 6, 7` at $n = 4$, MRU repeatedly reuses a single slot (`3 -> 4 -> 5 -> 6 -> 7`), keeping the oldest three blocks (`0, 1, 2`) pinned in the cache for the next cycle. As a result, MRU scores hits on **every** subsequent segment (4/8 in forward sweep 2, 2/4 in reversed warmup, 3/8 in reversed sweep 1, and 4/8 in reversed sweep 2).
3. **Why hit rate, miss rate, and AMAT are invariant across $n = 4, 8, 16$:**
   Because the modulo mapping $\text{setIndex} = \text{block} \bmod S$ with $S = n / 4$ stripes consecutive blocks round-robin across all $S$ sets, each individual 4-way set receives an isomorphic 40-access sub-trace of 8 distinct blocks ($2W$ blocks in a $W$-way set). Scaling $n$ doubles the number of sets and doubles the sequence length ($10n$), so hits, misses, and total access time scale linearly by $2\times$ while hit rate ($10.00\%$ LRU vs. $42.50\%$ MRU), miss rate ($90.00\%$ vs. $57.50\%$), and AMAT remain exact constants.
4. **Impact of Read Policy:**
   Switching from `non-load-through` ($t_{\text{miss}} = 162\text{ ns}$) to `load-through` ($t_{\text{miss}} = 11\text{ ns}$) cuts the miss penalty by $93.21\%$ by forwarding the requested word directly to the CPU instead of waiting for all 16 words to transfer before reading the cache. Under both policies, MRU delivers substantial latency savings over LRU: **35.86% lower AMAT and total time** under non-load-through (`145.90 ns -> 93.58 ns`) and **32.50% lower AMAT and total time** under load-through (`10.00 ns -> 6.75 ns`).

---

### 3. Random Sequence Analysis (TODO T24)

> *Pattern: 64 uniformly random block indices in `0..1023` (identical sequence fed to both LRU and MRU per run).*
>
> *TODO(T24): Insert Random sequence tables and comparative analysis.*

---

## Screenshots ()

> * todo: add screenshots*

---

## Video Walkthrough

> *todo: t26*

---

## Conclusion

The 4-Way Block Set Associative cache simulator demonstrates how replacement policy effectiveness depends strongly on the memory access pattern relative to cache capacity. When cyclic access patterns exceed cache size (such as the $2n$-block sweeps in the Mid-Repeat workload), **LRU suffers severe thrashing** ($10.00\%$ hit rate) because it consistently evicts the exact blocks that will be needed earliest in the next iteration. In contrast, **MRU preserves older resident blocks** by confining evictions to the most recently accessed way, raising the Mid-Repeat hit rate to **$42.50\%$** and reducing AMAT and total memory access time by **$35.86\%$** (non-load-through) and **$32.50\%$** (load-through). Pairing an appropriate replacement policy with a **load-through** read policy further minimizes miss penalties by eliminating full-block transfer stalls on the critical path.

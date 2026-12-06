# ARCH2 Project #2 — Machine 7: 4-Way BSA Cache Simulator (LRU vs. MRU)

## Introduction

**Live Demo:** [https://arch2-proj-2.onrender.com](https://arch2-proj-2.onrender.com)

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
| **Cache Size ($n$)** | Power of 2, $n \ge 4$ (no fixed maximum). Sequential and Mid-Repeat need $n \le 512$ so blocks $0$ to $2n-1$ stay inside the 1,024-block main memory. |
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

In the Mid-Repeat test, the working set spans 2n blocks-twice the cache capacity (n blocks)- causing **LRU** to thrash after its initial n hits. As blocks `n..2n-1` arrive, **LRU** removes the oldest blocks (`0..n-1`), leaving every block needed for the next sweep missing and yielding **0%** hits for the rest of the trace. On the other hand, **MRU** evicts only the most recently used way when a set fills, repeatedly reusing a single slot while keeping the three oldest blocks pinned for subsequent passes, which earns **4.25x** more hits.

Because modulo set mapping (`block mod (n/4)`) distributes consecutive blocks evenly across all sets, scaling n across 4, 8, and 16 doubles both the set count and sequence length (10n), keeping hit rates, miss rates, and AMAT identical across all the aforementioned sizes. Switching from **non-load through** (162ns miss penalty) to **load-through** (11ns miss penalty) cuts the miss penalty by **93.21%** by forwarding the requested word directly to the CPU, with **MRU** lowering AMAT and total access time by **35.86%** under **non-load through** and by **32.50%** under **load-through**.


---

### 3. Random Sequence Analysis

**Pattern Specification:** Generate a sequence of $64$ uniformly random main memory block indices within `0..1023` ($1{,}024$ total main memory blocks). Because each run samples a fresh random trace, results vary slightly per execution; within each run, the exact same $64$-access sequence is fed simultaneously to both **4-Way BSA + LRU** and **4-Way BSA + MRU**.

All runs below use the simulator defaults: **Block Size $B = 16$ words**, **$t_{\text{cache}} = 1\text{ ns}$**, and **$t_{\text{mem}} = 10\text{ ns}$**.

#### Table 3A — Non-Load-Through Policy ($t_{\text{miss}} = 1 + 16 \times 10 + 1 = 162\text{ ns}$)

| Cache Blocks ($n$) | Sets ($S = n/4$) | Policy | Accesses | Hits | Misses | Hit Rate | Miss Rate | AMAT (ns) | Total Time (ns) |
| ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 4 | 1 | 4-Way BSA + LRU | 64 | 0 | 64 | 0.00% | 100.00% | 162.00 | 10,368 |
| 4 | 1 | 4-Way BSA + MRU | 64 | 0 | 64 | 0.00% | 100.00% | 162.00 | 10,368 |
| 8 | 2 | 4-Way BSA + LRU | 64 | 0 | 64 | 0.00% | 100.00% | 162.00 | 10,368 |
| 8 | 2 | 4-Way BSA + MRU | 64 | 0 | 64 | 0.00% | 100.00% | 162.00 | 10,368 |
| 16 | 4 | 4-Way BSA + LRU | 64 | 1 | 63 | 1.56% | 98.44% | 159.48 *(159.484)* | 10,207 |
| 16 | 4 | 4-Way BSA + MRU | 64 | 0 | 64 | 0.00% | 100.00% | 162.00 | 10,368 |
| 32 | 8 | 4-Way BSA + LRU | 64 | 1 | 63 | 1.56% | 98.44% | 159.48 *(159.484)* | 10,207 |
| 32 | 8 | 4-Way BSA + MRU | 64 | 0 | 64 | 0.00% | 100.00% | 162.00 | 10,368 |

#### Table 3B — Load-Through Policy ($t_{\text{miss}} = 1 + 10 = 11\text{ ns}$)

| Cache Blocks ($n$) | Sets ($S = n/4$) | Policy | Accesses | Hits | Misses | Hit Rate | Miss Rate | AMAT (ns) | Total Time (ns) |
| ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 4 | 1 | 4-Way BSA + LRU | 64 | 0 | 64 | 0.00% | 100.00% | 11.00 | 704 |
| 4 | 1 | 4-Way BSA + MRU | 64 | 0 | 64 | 0.00% | 100.00% | 11.00 | 704 |
| 8 | 2 | 4-Way BSA + LRU | 64 | 0 | 64 | 0.00% | 100.00% | 11.00 | 704 |
| 8 | 2 | 4-Way BSA + MRU | 64 | 1 | 63 | 1.56% | 98.44% | 10.84 *(10.844)* | 694 |
| 16 | 4 | 4-Way BSA + LRU | 64 | 1 | 63 | 1.56% | 98.44% | 10.84 *(10.844)* | 694 |
| 16 | 4 | 4-Way BSA + MRU | 64 | 0 | 64 | 0.00% | 100.00% | 11.00 | 704 |

#### Technical Explanation

**4-Way BSA + LRU and 4-Way BSA + MRU perform almost identically on Random sequences, with both policies averaging near a 0% hit rate.** Having 64 uniform random blocks from 1,024 main memory addresses (`0..1023`) eliminates temporal and spatial locality, making duplicate requests very rare and turning almost every access into a compulsory miss (0 hits in three of the seven runs, and at most 1 hit or 1.56% in the rest). Because random sampling is memoryless, neither policy holds a structural advantage, and eviction choices only matter when a repeated block maps to a set that has already filled all 4 ways. Short-gap repeats favor LRU, such as Block `645` (`n = 16`, Non-Load-Through), Block `109` (`n = 32`, Non-Load-Through), and Block `181` (`n = 16`, Load-Through), because the block still resides inside the 4-way set when requested again, whereas MRU immediately evicts the most recently placed block. Long-gap repeats like Block `306` (`n = 8`, Load-Through) favor MRU when more than 4 misses occur in that set before the repeat, leaving both policies nearly tied across all 448 total accesses (3 hits for LRU vs. 1 hit for MRU).

**Increasing cache size does not reliably improve Random hit rates, whereas switching to `load-through` drastically cuts access latency without changing hit counts.** Unlike Sequential and Mid-Repeat workloads, scaling from `n = 4` (1 set) to `n = 32` (8 sets) still leaves compulsory misses dominant because 64 accesses cover only a small part of the 1,024-block address space. Hit and miss counts depend only on the block sequence and replacement policy, which stay between 0 and 1 hits (0.00%–1.56%) under both `non-load-through` and `load-through`. However, `load-through` forwards the requested word immediately instead of waiting for the full 16-word block transfer, cutting the miss penalty by 93.21% (from 162 ns to 11 ns), reducing AMAT from 159.48–162.00 ns down to 10.84–11.00 ns, and lowering total memory access time from 10,207–10,368 ns to 694–704 ns.

---

## Screenshots ()

> * todo: add screenshots*

---

## Video Walkthrough

**YouTube:** [PASTE_YOUTUBE_LINK_HERE](PASTE_YOUTUBE_LINK_HERE)

> *TODO: replace both placeholders above with the final video URL.*

---

## Conclusion

The 4-Way Block Set Associative cache simulator demonstrates how replacement policy effectiveness depends strongly on the memory access pattern relative to cache capacity. When cyclic access patterns exceed cache size (such as the $2n$-block sweeps in the Mid-Repeat workload), **LRU suffers severe thrashing** ($10.00\%$ hit rate) because it consistently evicts the exact blocks that will be needed earliest in the next iteration. In contrast, **MRU preserves older resident blocks** by confining evictions to the most recently accessed way, raising the Mid-Repeat hit rate to **$42.50\%$** and reducing AMAT and total memory access time by **$35.86\%$** (non-load-through) and **$32.50\%$** (load-through). Pairing an appropriate replacement policy with a **load-through** read policy further minimizes miss penalties by eliminating full-block transfer stalls on the critical path.

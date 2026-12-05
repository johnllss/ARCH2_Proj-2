// T11 + T12: Cache simulator layout combining ConfigForm, side-by-side
// LRU vs. MRU comparison columns, StatsPanel, and TraceViewer.

import { useMemo, useState } from "react";
import ConfigForm from "./components/ConfigForm.jsx";
import StatsPanel from "./components/StatsPanel.jsx";
import TraceViewer from "./components/TraceViewer.jsx";
import { simulate } from "./engine/simulate.js";
import {
  computeStats,
  DEFAULT_CACHE_ACCESS_TIME,
  DEFAULT_MEMORY_ACCESS_TIME,
} from "./engine/statistics.js";
import { MEMORY_BLOCKS, WAYS } from "./engine/constants.js";
import {
  generateSequential,
  generateMidRepeat,
  generateRandom,
} from "./engine/sequences.js";
import "./App.css";

const INITIAL_CONFIG = {
  blockSize: 16,
  cacheBlocks: 16,
  readPolicy: "non-load-through",
  cacheAccessTime: DEFAULT_CACHE_ACCESS_TIME,
  memoryAccessTime: DEFAULT_MEMORY_ACCESS_TIME,
};

const INITIAL_TEST_CASE = "sequential";

const TEST_CASE_LABELS = {
  sequential: "Sequential",
  "mid-repeat": "Mid-repeat",
  random: "Random",
};

const READ_POLICY_LABELS = {
  "non-load-through": "Non-load-through",
  "load-through": "Load-through",
};

const POLICY_COLUMNS = [
  {
    key: "lru",
    title: "4-Way BSA + LRU",
    badge: "Least Recently Used",
    statsTitle: "LRU Statistics",
    traceTitle: "Cache Trace (LRU)",
  },
  {
    key: "mru",
    title: "4-Way BSA + MRU",
    badge: "Most Recently Used",
    statsTitle: "MRU Statistics",
    traceTitle: "Cache Trace (MRU)",
  },
];

/**
 * Build the memory block sequence for the chosen test case (T06 generators).
 * n is the number of cache blocks. Random makes a new sequence on every Run.
 *
 * @param {"sequential" | "mid-repeat" | "random"} testCase
 * @param {number} cacheBlocks n
 * @returns {{ sequence: number[], sourceNote: string }}
 */
function buildSequence(testCase, cacheBlocks) {
  const n = cacheBlocks;

  if (testCase === "sequential") {
    return {
      sequence: generateSequential(n),
      sourceNote: `Blocks 0–${2 * n - 1}, repeated twice (n = ${n})`,
    };
  }

  if (testCase === "mid-repeat") {
    return {
      sequence: generateMidRepeat(n),
      sourceNote: `0–${n - 1}, then 0–${2 * n - 1} twice, then each part reversed (n = ${n})`,
    };
  }

  if (testCase === "random") {
    return {
      sequence: generateRandom(),
      sourceNote: `64 random blocks from 0–${MEMORY_BLOCKS - 1}, new on every Run`,
    };
  }

  throw new Error(`Unknown test case: ${testCase}`);
}

/**
 * Execute both LRU and MRU on the exact same validated config and access sequence.
 * The sequence is built once here, so a random run gives both policies the same blocks.
 *
 * @param {import("./engine/types.js").Config} config
 * @param {"sequential" | "mid-repeat" | "random"} testCase
 */
function runComparison(config, testCase) {
  const { sequence, sourceNote } = buildSequence(testCase, config.cacheBlocks);
  const lruSteps = simulate(config, "LRU", sequence);
  const mruSteps = simulate(config, "MRU", sequence);

  return {
    config,
    testCase,
    sourceNote,
    sequence,
    numSets: config.cacheBlocks / WAYS,
    lru: {
      steps: lruSteps,
      stats: computeStats(lruSteps, config),
    },
    mru: {
      steps: mruSteps,
      stats: computeStats(mruSteps, config),
    },
  };
}

function App() {
  const [runRequest, setRunRequest] = useState({
    config: INITIAL_CONFIG,
    testCase: INITIAL_TEST_CASE,
    runId: 0,
  });

  const run = useMemo(
    () => runComparison(runRequest.config, runRequest.testCase),
    [runRequest]
  );

  function handleRun({ config, testCase }) {
    setRunRequest((prev) => ({
      config,
      testCase,
      runId: prev.runId + 1,
    }));
  }

  return (
    <main className="app">
      <header className="app__head">
        <h1>4-Way BSA Cache: LRU vs. MRU</h1>
        <p className="app__subtitle">
          4-Way Block Set Associative Cache Memory Simulator comparing Least
          Recently Used (LRU) and Most Recently Used (MRU) replacement policies.
        </p>
      </header>

      <ConfigForm
        initialConfig={INITIAL_CONFIG}
        initialTestCase={INITIAL_TEST_CASE}
        onRun={handleRun}
      />

      <section className="app__summary" aria-label="Active simulation summary">
        <div className="app__summary-meta">
          <span>
            <strong>Block Size:</strong> {run.config.blockSize} words
          </span>
          <span>
            <strong>Cache:</strong> {run.config.cacheBlocks} blocks ({run.numSets}{" "}
            {run.numSets === 1 ? "set" : "sets"} × {WAYS} ways)
          </span>
          <span>
            <strong>Main Memory:</strong> {MEMORY_BLOCKS} blocks (0–
            {MEMORY_BLOCKS - 1})
          </span>
          <span>
            <strong>Read Policy:</strong>{" "}
            {READ_POLICY_LABELS[run.config.readPolicy]}
          </span>
          <span>
            <strong>Test Case:</strong> {TEST_CASE_LABELS[run.testCase]}
          </span>
          <span className="app__summary-source">{run.sourceNote}</span>
        </div>
        <p className="app__seq">
          Sequence ({run.sequence.length} accesses): {run.sequence.join(", ")}
        </p>
      </section>

      <div className="app__compare">
        {POLICY_COLUMNS.map((policy) => {
          const result = run[policy.key];
          return (
            <section
              key={policy.key}
              className="policy-column"
              aria-label={policy.title}
            >
              <header className="policy-column__head">
                <h2>{policy.title}</h2>
                <span className="policy-column__badge">{policy.badge}</span>
              </header>

              <StatsPanel stats={result.stats} title={policy.statsTitle} />

              <TraceViewer
                key={`${policy.key}-${runRequest.runId}`}
                title={policy.traceTitle}
                steps={result.steps}
                numSets={run.numSets}
                blockSize={run.config.blockSize}
              />
            </section>
          );
        })}
      </div>
    </main>
  );
}

export default App;

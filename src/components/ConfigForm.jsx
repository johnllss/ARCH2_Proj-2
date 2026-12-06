// T11: Configuration form, test case selector, validation, and Run control

import { checkTestCaseFits } from "../engine/sequences.js";

import { useState } from "react";
import { MEMORY_BLOCKS, WAYS } from "../engine/constants.js";
import {
  DEFAULT_CACHE_ACCESS_TIME,
  DEFAULT_MEMORY_ACCESS_TIME,
} from "../engine/statistics.js";
import { isPowerOfTwo, validateConfig } from "../engine/validateConfig.js";
import "./ConfigForm.css";

const READ_POLICY_OPTIONS = [
  { value: "non-load-through", label: "Non-load-through" },
  { value: "load-through", label: "Load-through" },
];

const TEST_CASE_OPTIONS = [
  {
    value: "sequential",
    label: "Sequential",
    description: "0 to 2n - 1, repeated twice",
  },
  {
    value: "mid-repeat",
    label: "Mid-repeat",
    description: "0 to n-1, 0 to 2n-1 twice, then reversed",
  },
  {
    value: "random",
    label: "Random",
    description: "64 random blocks from main memory (0–1023)",
  },
];

const VALID_BASELINE = {
  blockSize: 16,
  cacheBlocks: 16,
  readPolicy: "non-load-through",
  cacheAccessTime: DEFAULT_CACHE_ACCESS_TIME,
  memoryAccessTime: DEFAULT_MEMORY_ACCESS_TIME,
};

const CONFIG_FIELDS = [
  "blockSize",
  "cacheBlocks",
  "readPolicy",
  "cacheAccessTime",
  "memoryAccessTime",
];

function parseNumericField(raw) {
  const trimmed = String(raw).trim();
  if (trimmed === "") return "";
  const parsed = Number(trimmed);
  return Number.isNaN(parsed) ? trimmed : parsed;
}

/**
 * Validate every field through `validateConfig` so all error messages come
 * verbatim from the engine validator, even when multiple fields are invalid.
 */
function collectValidationErrors(candidate) {
  const fieldErrors = {};

  for (const field of CONFIG_FIELDS) {
    try {
      validateConfig({ ...VALID_BASELINE, [field]: candidate[field] });
    } catch (err) {
      fieldErrors[field] = err instanceof Error ? err.message : String(err);
    }
  }

  if (Object.keys(fieldErrors).length === 0) {
    try {
      validateConfig(candidate);
    } catch (err) {
      fieldErrors.form = err instanceof Error ? err.message : String(err);
    }
  }

  return fieldErrors;
}

/**
 * @param {{
 *   initialConfig?: import("../engine/types.js").Config,
 *   initialTestCase?: "sequential" | "mid-repeat" | "random",
 *   onRun: (payload: {
 *     config: import("../engine/types.js").Config,
 *     testCase: "sequential" | "mid-repeat" | "random",
 *   }) => void,
 * }} props
 */
export default function ConfigForm({
  initialConfig = VALID_BASELINE,
  initialTestCase = "sequential",
  onRun,
}) {
  const [blockSize, setBlockSize] = useState(String(initialConfig.blockSize));
  const [cacheBlocks, setCacheBlocks] = useState(String(initialConfig.cacheBlocks));
  const [readPolicy, setReadPolicy] = useState(initialConfig.readPolicy);
  const [cacheAccessTime, setCacheAccessTime] = useState(
    String(initialConfig.cacheAccessTime ?? DEFAULT_CACHE_ACCESS_TIME)
  );
  const [memoryAccessTime, setMemoryAccessTime] = useState(
    String(initialConfig.memoryAccessTime ?? DEFAULT_MEMORY_ACCESS_TIME)
  );
  const [testCase, setTestCase] = useState(initialTestCase);
  const [errors, setErrors] = useState({});

  const parsedCacheBlocks = parseNumericField(cacheBlocks);
  const validSetCount =
    typeof parsedCacheBlocks === "number" &&
    isPowerOfTwo(parsedCacheBlocks) &&
    parsedCacheBlocks >= WAYS
      ? parsedCacheBlocks / WAYS
      : null;

  function clearFieldError(field) {
    setErrors((prev) => {
      if (!prev[field] && !prev.form) return prev;
      const next = { ...prev };
      delete next[field];
      delete next.form;
      return next;
    });
  }

  function handleSubmit(event) {
    event.preventDefault();

    const candidate = {
      blockSize: parseNumericField(blockSize),
      cacheBlocks: parseNumericField(cacheBlocks),
      readPolicy,
      cacheAccessTime: parseNumericField(cacheAccessTime),
      memoryAccessTime: parseNumericField(memoryAccessTime),
    };

    const nextErrors = collectValidationErrors(candidate);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    try {
      checkTestCaseFits(candidate.cacheBlocks, testCase);
    } catch (err) {
      setErrors({ form: err.message });
      return;
    }

    setErrors({});
    onRun({ config: candidate, testCase });
  }

  const errorMessages = Object.values(errors);

  return (
    <form className="config-form" onSubmit={handleSubmit} noValidate aria-label="Simulation configuration">
      <div className="config-form__header">
        <h2>Configuration</h2>
        <span className="config-form__spec">4-Way Block Set Associative · LRU vs. MRU</span>
      </div>

      <div className="config-form__grid">
        <div className="config-field">
          <label htmlFor="config-block-size">Block Size (words)</label>
          <input
            id="config-block-size"
            name="blockSize"
            type="number"
            inputMode="numeric"
            value={blockSize}
            onChange={(e) => {
              setBlockSize(e.target.value);
              clearFieldError("blockSize");
            }}
            aria-invalid={Boolean(errors.blockSize)}
            aria-describedby="config-block-size-hint"
          />
          <span id="config-block-size-hint" className="config-field__hint">
            Power of 2, min 2 (16+ recommended)
          </span>
        </div>

        <div className="config-field">
          <label htmlFor="config-cache-blocks">Cache Blocks (n)</label>
          <input
            id="config-cache-blocks"
            name="cacheBlocks"
            type="number"
            inputMode="numeric"
            value={cacheBlocks}
            onChange={(e) => {
              setCacheBlocks(e.target.value);
              clearFieldError("cacheBlocks");
            }}
            aria-invalid={Boolean(errors.cacheBlocks)}
            aria-describedby="config-cache-blocks-hint"
          />
          <span id="config-cache-blocks-hint" className="config-field__hint">
            Power of 2, at least 4 (16+ recommended)
            {validSetCount !== null &&
              ` · ${validSetCount} set${validSetCount === 1 ? "" : "s"} × ${WAYS} ways`}
          </span>
        </div>

        <div className="config-field">
          <label htmlFor="config-memory-size">Main Memory Size</label>
          <input
            id="config-memory-size"
            name="memorySize"
            type="text"
            value={`${MEMORY_BLOCKS} blocks (0–${MEMORY_BLOCKS - 1})`}
            readOnly
            aria-readonly="true"
            className="config-field__readonly"
          />
          <span className="config-field__hint">Fixed main memory capacity</span>
        </div>

        <div className="config-field">
          <label htmlFor="config-read-policy">Read Policy</label>
          <select
            id="config-read-policy"
            name="readPolicy"
            value={readPolicy}
            onChange={(e) => {
              setReadPolicy(e.target.value);
              clearFieldError("readPolicy");
            }}
            aria-invalid={Boolean(errors.readPolicy)}
          >
            {READ_POLICY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <span className="config-field__hint">
            {readPolicy === "load-through"
              ? "Miss penalty: cache + memory"
              : "Miss penalty: cache + (block × memory) + cache"}
          </span>
        </div>

        <div className="config-field">
          <label htmlFor="config-cache-time">Cache Access Time (ns)</label>
          <input
            id="config-cache-time"
            name="cacheAccessTime"
            type="number"
            inputMode="numeric"
            value={cacheAccessTime}
            onChange={(e) => {
              setCacheAccessTime(e.target.value);
              clearFieldError("cacheAccessTime");
            }}
            aria-invalid={Boolean(errors.cacheAccessTime)}
          />
          <span className="config-field__hint">Default: {DEFAULT_CACHE_ACCESS_TIME} ns</span>
        </div>

        <div className="config-field">
          <label htmlFor="config-memory-time">Memory Access Time (ns)</label>
          <input
            id="config-memory-time"
            name="memoryAccessTime"
            type="number"
            inputMode="numeric"
            value={memoryAccessTime}
            onChange={(e) => {
              setMemoryAccessTime(e.target.value);
              clearFieldError("memoryAccessTime");
            }}
            aria-invalid={Boolean(errors.memoryAccessTime)}
          />
          <span className="config-field__hint">Default: {DEFAULT_MEMORY_ACCESS_TIME} ns</span>
        </div>
      </div>

      <div className="config-form__controls">
        <fieldset className="config-test-cases">
          <legend>Test Case</legend>
          <div className="config-test-cases__options">
            {TEST_CASE_OPTIONS.map((option) => {
              const checked = testCase === option.value;
              return (
                <label
                  key={option.value}
                  className={`config-test-case${checked ? " is-selected" : ""}`}
                >
                  <input
                    type="radio"
                    name="testCase"
                    value={option.value}
                    checked={checked}
                    onChange={(e) => setTestCase(e.target.value)}
                  />
                  <span className="config-test-case__label">{option.label}</span>
                  <span className="config-test-case__desc">{option.description}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="config-form__actions">
          <button type="submit" className="config-form__run">
            Run Simulation
          </button>
        </div>
      </div>

      {errorMessages.length > 0 && (
        <div className="config-form__errors" role="alert" aria-live="assertive">
          <p className="config-form__errors-title">
            Please fix the following configuration{" "}
            {errorMessages.length === 1 ? "error" : "errors"}:
          </p>
          <ul>
            {Object.entries(errors).map(([field, message]) => (
              <li key={field}>{message}</li>
            ))}
          </ul>
        </div>
      )}
    </form>
  );
}

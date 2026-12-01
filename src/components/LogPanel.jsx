// T12: Scrollable, always-visible line-by-line access log formatted via logFormatter.js.

import { useMemo } from "react";
import { formatLogLines } from "../engine/logFormatter.js";
import "./LogPanel.css";

/**
 * @param {{
 *   steps: import("../engine/types.js").Step[],
 *   title?: string,
 * }} props
 */
export default function LogPanel({ steps, title = "Access Log" }) {
  const lines = useMemo(() => formatLogLines(steps), [steps]);

  return (
    <section className="log-panel" aria-label={title}>
      <header className="log-panel__header">
        <h3 className="log-panel__title">{title}</h3>
        <span className="log-panel__count">
          {steps.length.toLocaleString()} {steps.length === 1 ? "access" : "accesses"}
        </span>
      </header>

      {lines.length === 0 ? (
        <p className="log-panel__empty">No memory accesses recorded.</p>
      ) : (
        <ol className="log-panel__list">
          {lines.map((line, index) => {
            const step = steps[index];
            const kind = step.hit
              ? "hit"
              : step.evicted !== null
                ? "evict"
                : "fill";
            return (
              <li key={index} className={`log-panel__item log-panel__item--${kind}`}>
                {line}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

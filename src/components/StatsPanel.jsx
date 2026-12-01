// T12: Displays the 7 cache performance metrics computed by src/engine/statistics.js.

import "./StatsPanel.css";

function formatPercent(value) {
  return `${value.toFixed(2)}%`;
}

function formatAmat(value) {
  return `${value.toFixed(2)} ns`;
}

function formatTotalTime(value) {
  const formatted = Number.isInteger(value)
    ? value.toLocaleString()
    : value.toFixed(2);
  return `${formatted} ns`;
}

/**
 * @param {{
 *   stats: import("../engine/types.js").Stats,
 *   title?: string,
 * }} props
 */
export default function StatsPanel({ stats, title = "Statistics" }) {
  const metrics = [
    {
      label: "Total Memory Accesses",
      value: stats.accesses.toLocaleString(),
      tone: "neutral",
    },
    {
      label: "Cache Hits",
      value: stats.hits.toLocaleString(),
      tone: "hit",
    },
    {
      label: "Cache Misses",
      value: stats.misses.toLocaleString(),
      tone: "miss",
    },
    {
      label: "Cache Hit Rate",
      value: formatPercent(stats.hitRate),
      tone: "hit",
    },
    {
      label: "Cache Miss Rate",
      value: formatPercent(stats.missRate),
      tone: "miss",
    },
    {
      label: "Average Memory Access Time (AMAT)",
      value: formatAmat(stats.amat),
      tone: "accent",
    },
    {
      label: "Total Memory Access Time",
      value: formatTotalTime(stats.totalTime),
      tone: "accent",
    },
  ];

  return (
    <section className="stats-panel" aria-label={title}>
      <h3 className="stats-panel__title">{title}</h3>
      <dl className="stats-panel__grid">
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className={`stats-panel__card stats-panel__card--${metric.tone}`}
          >
            <dt className="stats-panel__label">{metric.label}</dt>
            <dd className="stats-panel__value">{metric.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

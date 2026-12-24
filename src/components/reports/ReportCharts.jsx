import { useState } from "react";
import { BarChart3 } from "lucide-react";
import { EmptyState } from "../ui/index.js";

const SERIES_COLORS = [
  "var(--gv-color-primary)",
  "var(--gv-color-accent)",
  "var(--gv-color-info)",
  "var(--gv-color-error)",
  "var(--gv-color-warning)",
];

const formatCompactTick = (val, formatter) => {
  if (formatter) return formatter(val);
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) return `${(val / 1_000).toFixed(1)}k`;
  return String(val);
};

const formatXAxisLabel = (raw, xLabelFormatter) => {
  if (xLabelFormatter) return xLabelFormatter(raw);
  const s = String(raw || "");
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s.slice(5);
  if (/^\d{4}-\d{2}$/.test(s)) return s;
  if (s.startsWith("Week of ") && s.length >= 18) {
    return `Wk ${s.slice(13)}`;
  }
  return s;
};

/**
 * Accessible SVG chart supporting grouped/multi-series bars or polylines
 * styled strictly with Green Valley Eggs `--gv-*` design tokens.
 */
export function TimeSeriesChart({
  data = [],
  xKey = "date",
  series = [],
  mode = "bar",
  valueFormatter,
  tickFormatter,
  xLabelFormatter,
  emptyTitle = "No records in selected range",
  emptyDescription = "Adjust your filters or select a different Asia/Kolkata date range.",
  ariaLabel = "Time series operational chart",
}) {
  const [hoverIdx, setHoverIdx] = useState(null);

  if (!data || data.length === 0) {
    return (
      <EmptyState
        icon={BarChart3}
        title={emptyTitle}
        description={emptyDescription}
      />
    );
  }

  const width = 640;
  const height = 232;
  const pad = { top: 16, right: 14, bottom: 38, left: 72 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  let maxVal = 0;
  for (const row of data) {
    for (const s of series) {
      const v = Number(row[s.key] || 0);
      if (v > maxVal) maxVal = v;
    }
  }
  const safeMax = maxVal > 0 ? maxVal * 1.12 : 1;

  const rawFractions =
    !tickFormatter && !valueFormatter && maxVal > 0 && maxVal <= 4
      ? Array.from(
          { length: Math.ceil(maxVal) + 1 },
          (_, i) => i / safeMax
        ).filter((f) => f <= 1.001)
      : [0, 0.25, 0.5, 0.75, 1];

  const seenTickLabels = new Set();
  const ticks = rawFractions
    .map((f) => {
      const rawVal = Math.round(safeMax * f);
      const label = formatCompactTick(rawVal, tickFormatter || valueFormatter);
      return {
        value: rawVal,
        label,
        y: pad.top + plotH - Math.min(1, f) * plotH,
      };
    })
    .filter((t, idx) => {
      if (idx === 0) {
        seenTickLabels.add(t.label);
        return true;
      }
      if (seenTickLabels.has(t.label)) return false;
      seenTickLabels.add(t.label);
      return true;
    });

  const stepCount = Math.max(1, data.length);
  const labelInterval = Math.max(1, Math.ceil(stepCount / 6));
  const activeIdx =
    hoverIdx !== null && hoverIdx < data.length ? hoverIdx : null;
  const activeRow = activeIdx !== null ? data[activeIdx] : null;

  return (
    <div className="space-y-3 font-sans">
      {/* Legend & Live Interactive Readout */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          {series.map((s, idx) => (
            <div key={s.key} className="flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-2.5 rounded-xs"
                style={{
                  backgroundColor:
                    s.color || SERIES_COLORS[idx % SERIES_COLORS.length],
                }}
              />
              <span className="font-medium text-ink-secondary">{s.label}</span>
            </div>
          ))}
        </div>

        {activeRow ? (
          <div
            role="status"
            aria-live="polite"
            className="rounded border border-line bg-surface-subtle px-2.5 py-1 text-[11px] tabular-nums text-ink-primary"
          >
            <strong className="mr-2">{activeRow[xKey]}</strong>
            {series.map((s, idx) => (
              <span key={s.key} className={idx > 0 ? "ml-2.5" : ""}>
                {s.label}:{" "}
                <strong>
                  {valueFormatter
                    ? valueFormatter(activeRow[s.key] || 0)
                    : Number(activeRow[s.key] || 0).toLocaleString("en-IN")}
                </strong>
              </span>
            ))}
          </div>
        ) : (
          <span className="text-[11px] text-ink-muted">
            Hover or focus a point for values
          </span>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={ariaLabel}
          className="h-auto w-full min-w-[320px] select-none font-sans"
          style={{ fontFamily: "var(--gv-font-sans)" }}
          onMouseLeave={() => setHoverIdx(null)}
        >
          <title>{ariaLabel}</title>
          {/* Horizontal grid lines */}
          {ticks.map((t, idx) => (
            <g key={idx}>
              <line
                x1={pad.left}
                y1={t.y}
                x2={width - pad.right}
                y2={t.y}
                stroke="var(--gv-color-border)"
                strokeDasharray={idx === 0 ? undefined : "3 3"}
                strokeWidth="1"
              />
              <text
                x={pad.left - 8}
                y={t.y + 4}
                textAnchor="end"
                fontSize="10"
                fill="var(--gv-color-text-muted)"
              >
                {t.label}
              </text>
            </g>
          ))}

          {mode === "line" &&
            series.map((s, sIdx) => {
              const color =
                s.color || SERIES_COLORS[sIdx % SERIES_COLORS.length];
              const pts = data.map((row, idx) => {
                const x =
                  data.length === 1
                    ? pad.left + plotW / 2
                    : pad.left + (idx / (data.length - 1)) * plotW;
                const val = Number(row[s.key] || 0);
                const y = pad.top + plotH - (val / safeMax) * plotH;
                return { x, y, val, label: row[xKey] };
              });
              const polylineStr = pts.map((p) => `${p.x},${p.y}`).join(" ");
              return (
                <g key={s.key}>
                  <polyline
                    fill="none"
                    stroke={color}
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    points={polylineStr}
                  />
                  {pts.map((p, idx) => (
                    <circle
                      key={`${s.key}-${idx}`}
                      cx={p.x}
                      cy={p.y}
                      r={activeIdx === idx ? 4.5 : 2.8}
                      fill="var(--gv-color-surface)"
                      stroke={color}
                      strokeWidth="2"
                    />
                  ))}
                </g>
              );
            })}

          {mode === "bar" &&
            data.map((row, idx) => {
              const groupW = plotW / data.length;
              const barGap = 2;
              const innerW = Math.max(4, groupW * 0.72);
              const singleW = Math.max(
                2,
                (innerW - barGap * (series.length - 1)) / series.length
              );
              const groupX = pad.left + idx * groupW + (groupW - innerW) / 2;

              return (
                <g key={`bar-group-${idx}`}>
                  {series.map((s, sIdx) => {
                    const color =
                      s.color || SERIES_COLORS[sIdx % SERIES_COLORS.length];
                    const val = Number(row[s.key] || 0);
                    const barH = Math.max(0, (val / safeMax) * plotH);
                    const x = groupX + sIdx * (singleW + barGap);
                    const y = pad.top + plotH - barH;
                    return (
                      <rect
                        key={s.key}
                        x={x}
                        y={y}
                        width={singleW}
                        height={barH}
                        rx="2"
                        fill={color}
                        opacity={
                          activeIdx === null || activeIdx === idx ? 0.92 : 0.55
                        }
                      />
                    );
                  })}
                </g>
              );
            })}

          {/* Interactive hit zones + X-axis labels */}
          {data.map((row, idx) => {
            const slotW = plotW / data.length;
            const slotX =
              mode === "line" && data.length > 1
                ? pad.left +
                  (idx / (data.length - 1)) * plotW -
                  plotW / Math.max(2, data.length * 2)
                : pad.left + idx * slotW;
            const centerX =
              mode === "line"
                ? data.length === 1
                  ? pad.left + plotW / 2
                  : pad.left + (idx / (data.length - 1)) * plotW
                : pad.left + (idx + 0.5) * slotW;
            const showLabel =
              idx === 0 || idx === data.length - 1 || idx % labelInterval === 0;

            return (
              <g key={`hit-${idx}`}>
                {activeIdx === idx && (
                  <line
                    x1={centerX}
                    y1={pad.top}
                    x2={centerX}
                    y2={pad.top + plotH}
                    stroke="var(--gv-color-border-strong)"
                    strokeDasharray="2 2"
                    strokeWidth="1"
                  />
                )}
                {showLabel && (
                  <text
                    x={centerX}
                    y={height - 14}
                    textAnchor="middle"
                    fontSize="10"
                    fill="var(--gv-color-text-secondary)"
                  >
                    {formatXAxisLabel(row[xKey], xLabelFormatter)}
                  </text>
                )}
                <rect
                  x={Math.max(pad.left, slotX)}
                  y={pad.top}
                  width={Math.max(8, slotW)}
                  height={plotH + 14}
                  fill="transparent"
                  tabIndex={0}
                  aria-label={`${row[xKey]}: ${series
                    .map(
                      (s) =>
                        `${s.label} ${
                          valueFormatter
                            ? valueFormatter(row[s.key] || 0)
                            : row[s.key] || 0
                        }`
                    )
                    .join(", ")}`}
                  className="cursor-pointer outline-none focus:outline-2 focus:outline-[var(--gv-color-primary)]"
                  onMouseEnter={() => setHoverIdx(idx)}
                  onFocus={() => setHoverIdx(idx)}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

/**
 * Horizontal proportional distribution chart using accessible SVG + Tailwind bars.
 */
export function DistributionChart({
  items = [],
  labelKey = "label",
  valueKey = "value",
  secondaryFormatter,
  valueFormatter,
  emptyTitle = "No distribution data",
  emptyDescription = "No records found matching the active filters.",
  ariaLabel = "Category distribution chart",
}) {
  if (!items || items.length === 0) {
    return (
      <EmptyState
        icon={BarChart3}
        title={emptyTitle}
        description={emptyDescription}
      />
    );
  }

  const total = items.reduce((s, it) => s + Number(it[valueKey] || 0), 0);
  const safeTotal = total > 0 ? total : 1;

  return (
    <ul
      aria-label={ariaLabel}
      className="space-y-2.5 font-sans list-none p-0 m-0"
    >
      {items.map((item, idx) => {
        const val = Number(item[valueKey] || 0);
        const pct = Math.round((val / safeTotal) * 100);
        const barPct = Math.max(val > 0 ? 2 : 0, pct);
        const color =
          item.color || SERIES_COLORS[idx % SERIES_COLORS.length];
        return (
          <li key={String(item[labelKey])} className="space-y-1 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-ink-primary truncate">
                {item[labelKey]}
              </span>
              <span className="shrink-0 tabular-nums text-ink-secondary">
                <strong className="text-ink-primary">
                  {valueFormatter
                    ? valueFormatter(val)
                    : val.toLocaleString("en-IN")}
                </strong>{" "}
                ({pct}%)
                {secondaryFormatter ? ` · ${secondaryFormatter(item)}` : ""}
              </span>
            </div>
            <svg
              viewBox="0 0 100 6"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="h-2.5 w-full overflow-hidden rounded-full bg-surface-muted"
            >
              <rect
                x="0"
                y="0"
                width={barPct}
                height="6"
                rx="3"
                fill={color}
              />
            </svg>
          </li>
        );
      })}
    </ul>
  );
}

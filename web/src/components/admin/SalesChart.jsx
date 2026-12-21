import { useState } from "react";
import { formatAxisValue, getNiceTicks, pickLabelIndexes } from "../../utils/chart.js";
import { formatDayLabel, formatMoney } from "../../utils/format.js";

// Line chart of revenue drawn with plain SVG (no chart library).
// points: [{ date, revenue, orders }] oldest first.
// Hover (or use the arrow keys) to see the value of each point; by default
// the newest point is highlighted, like the design.

const WIDTH = 640;
const HEIGHT = 285;
const PAD = { top: 22, right: 22, bottom: 34, left: 42 };
const INNER_W = WIDTH - PAD.left - PAD.right;
const INNER_H = HEIGHT - PAD.top - PAD.bottom;

export default function SalesChart({ points, range }) {
  const [activeIndex, setActiveIndex] = useState(null);

  if (points.length === 0) {
    return <p className="empty">No sales in this period yet.</p>;
  }

  const ticks = getNiceTicks(Math.max(...points.map((point) => point.revenue)));
  const top = ticks[ticks.length - 1];
  const step = points.length > 1 ? INNER_W / (points.length - 1) : 0;
  const getX = (index) => (points.length > 1 ? PAD.left + index * step : PAD.left + INNER_W / 2);
  const getY = (value) => PAD.top + INNER_H - (value / top) * INNER_H;

  const line = points.map((point, index) => (index === 0 ? "M" : "L") + getX(index) + " " + getY(point.revenue)).join(" ");
  const bottom = PAD.top + INNER_H;
  const area = line + " L" + getX(points.length - 1) + " " + bottom + " L" + getX(0) + " " + bottom + " Z";

  // A stale index (from a longer range) falls back to the newest point
  const active = activeIndex !== null && activeIndex < points.length ? activeIndex : points.length - 1;
  const activePoint = points[active];
  const monthOnly = range === "1Y";

  // Tooltip box above the active point, kept inside the chart
  const tipText = formatMoney(activePoint.revenue, false);
  const tipDate = formatDayLabel(activePoint.date, monthOnly);
  const tipWidth = 30 + (tipText.length + tipDate.length) * 7.4;
  const tipX = Math.min(Math.max(getX(active) - tipWidth / 2, PAD.left), WIDTH - PAD.right - tipWidth);
  const tipY = Math.max(getY(activePoint.revenue) - 46, 2);

  function handlePointerMove(event) {
    if (points.length < 2) return;
    const box = event.currentTarget.getBoundingClientRect();
    const svgX = ((event.clientX - box.left) / box.width) * WIDTH;
    const index = Math.round((svgX - PAD.left) / step);
    setActiveIndex(Math.min(points.length - 1, Math.max(0, index)));
  }

  function handleKeyDown(event) {
    if (event.key === "ArrowLeft") setActiveIndex(Math.max(0, active - 1));
    if (event.key === "ArrowRight") setActiveIndex(Math.min(points.length - 1, active + 1));
  }

  const total = points.reduce((sum, point) => sum + point.revenue, 0);

  return (
    <>
      <svg
        className="sales-chart"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={`Revenue chart. ${formatMoney(total, false)} in total. Use the arrow keys to read each point.`}
        tabIndex={0}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setActiveIndex(null)}
        onKeyDown={handleKeyDown}
      >
        <defs>
          <linearGradient id="sales-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e08a4a" stopOpacity="0.5" />
            <stop offset="1" stopColor="#e08a4a" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Horizontal grid lines with the axis values */}
        {ticks.map((tick) => (
          <g key={tick}>
            <line className="chart-grid" x1={PAD.left} x2={WIDTH - PAD.right} y1={getY(tick)} y2={getY(tick)} />
            <text className="chart-axis" x={PAD.left - 12} y={getY(tick) + 4} textAnchor="end">
              {formatAxisValue(tick)}
            </text>
          </g>
        ))}

        {/* Dates along the bottom, with faint vertical guides */}
        {pickLabelIndexes(points.length).map((index) => (
          <g key={index}>
            <line className="chart-grid is-vertical" x1={getX(index)} x2={getX(index)} y1={PAD.top} y2={bottom} />
            <text
              className="chart-axis"
              x={getX(index)}
              y={HEIGHT - 10}
              textAnchor={index === 0 ? "start" : index === points.length - 1 ? "end" : "middle"}
            >
              {formatDayLabel(points[index].date, monthOnly)}
            </text>
          </g>
        ))}

        {/* The key makes React redraw these paths when the range changes, so
            the CSS draw-in animation plays again (pathLength="1" lets the
            dash animation work for any line length) */}
        <path key={"area-" + range} className="chart-area" d={area} fill="url(#sales-fill)" />
        <path key={"line-" + range} className="chart-line" d={line} pathLength="1" />

        {points.map((point, index) => (
          <circle
            key={point.date}
            className={index === active ? "chart-dot is-active" : "chart-dot"}
            cx={getX(index)}
            cy={getY(point.revenue)}
            r={index === active ? 6 : points.length > 40 ? 0 : 3.2}
          />
        ))}

        <g className="chart-tip" transform={`translate(${tipX} ${tipY})`}>
          <rect width={tipWidth} height="32" rx="9" />
          <circle cx="14" cy="16" r="3.5" />
          <text x="24" y="21">
            <tspan className="chart-tip-value">{tipText}</tspan>
            <tspan className="chart-tip-date" dx="6">
              {tipDate}
            </tspan>
          </text>
        </g>
      </svg>
      <p className="visually-hidden" aria-live="polite">
        {tipDate}: {formatMoney(activePoint.revenue, false)} from {activePoint.orders} orders
      </p>
    </>
  );
}

import { ArrowDownIcon, ArrowUpIcon } from "./AdminIcons.jsx";

// One of the four coloured cards along the top of the dashboard.
// tone: "copper" | "green" | "gold" | "blue"
// isText: the value is a word (e.g. a dish name) rather than a number
// order: position in the row, so the cards fade in one after another
// data-tilt: the card tilts towards the mouse (see hooks/useTilt.js)
export default function StatCard({ tone, icon, label, value, isText = false, order = 0, children }) {
  return (
    <section
      className={"stat-tile dash-reveal tone-" + tone + (isText ? " is-text" : "")}
      style={{ "--i": order }}
      aria-label={label}
      data-tilt
    >
      <span className="stat-tile-icon">{icon}</span>
      <div className="stat-tile-text">
        <h2>{label}</h2>
        <strong>{value}</strong>
        <div className="stat-tile-note">{children}</div>
      </div>
    </section>
  );
}

// "↑ +12% vs previous 30 days" (or red and pointing down when it's negative)
// `change` is null when there is nothing to compare with yet.
export function Trend({ change }) {
  if (change === null) return <span className="trend">First 30 days</span>;

  const down = change < 0;
  return (
    <span className={down ? "trend is-down" : "trend"}>
      {down ? <ArrowDownIcon size={14} /> : <ArrowUpIcon size={14} />}
      <b>
        {down ? "" : "+"}
        {change}%
      </b>{" "}
      vs previous 30 days
    </span>
  );
}

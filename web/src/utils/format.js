// e.g. "13 December 2026"
export function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

// "$12,480" or "$24.50"
export function formatMoney(value, showCents = true) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: showCents ? 2 : 0,
    maximumFractionDigits: showCents ? 2 : 0,
  }).format(value || 0);
}

// "1,245"
export function formatNumber(value) {
  return new Intl.NumberFormat("en-US").format(value || 0);
}

// "Dec 21, 2026" for the dashboard header
export function formatLongDate(date) {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

// "just now", "5m ago", "3h ago", "2d ago"
export function formatTimeAgo(value, now = Date.now()) {
  const minutes = Math.floor((now - new Date(value).getTime()) / 60000);
  if (Number.isNaN(minutes)) return "—";
  if (minutes < 1) return "just now";
  if (minutes < 60) return minutes + "m ago";
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours + "h ago";
  return Math.floor(hours / 24) + "d ago";
}

// Chart labels from a "2026-12-06" day key: "Dec 06" (or "Dec" for months).
// Noon local time, so the date can't slip to the day before.
export function formatDayLabel(dayKey, monthOnly = false) {
  const date = new Date(dayKey + "T12:00:00");
  return monthOnly
    ? date.toLocaleDateString("en-US", { month: "short" })
    : date.toLocaleDateString("en-US", { month: "short", day: "2-digit" });
}

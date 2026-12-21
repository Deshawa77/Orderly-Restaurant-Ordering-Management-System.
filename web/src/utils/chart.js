// Small maths helpers for the SVG sales chart (components/admin/SalesChart.jsx)

// Round axis steps: 0, 2K, 4K, 6K, 8K instead of 0, 1733, 3466...
export function getNiceTicks(maxValue, count = 4) {
  if (!maxValue || maxValue <= 0) return [0, 1, 2, 3, 4].slice(0, count + 1);
  const roughStep = maxValue / count;
  const power = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const step = [1, 2, 2.5, 5, 10].map((n) => n * power).find((n) => n >= roughStep);
  const ticks = [];
  for (let i = 0; i <= count; i++) ticks.push(Math.round(step * i * 100) / 100);
  return ticks;
}

// 8000 -> "8K", 1500 -> "1.5K", 800 -> "800"
export function formatAxisValue(value) {
  if (value >= 1000) {
    const thousands = value / 1000;
    return (Number.isInteger(thousands) ? thousands : thousands.toFixed(1)) + "K";
  }
  return String(value);
}

// Which points get an x-axis label: about `wanted` of them, spread evenly
// and always including the newest point
export function pickLabelIndexes(length, wanted = 5) {
  if (length <= wanted) return [...Array(length).keys()];
  const indexes = [];
  const gap = (length - 1) / (wanted - 1);
  for (let i = 0; i < wanted; i++) indexes.push(Math.round(i * gap));
  return indexes;
}

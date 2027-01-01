import { formatMoney } from "../../utils/format.js";

// The dishes with their prices and the total.
// lines: [{ name, quantity, price }]
export default function OrderSummary({ lines, total }) {
  return (
    <div className="summary">
      <ul>
        {lines.map((line) => (
          <li key={line.name}>
            <span className="summary-count">{line.quantity}×</span>
            <span>{line.name}</span>
            <span>{formatMoney(line.price * line.quantity)}</span>
          </li>
        ))}
      </ul>
      <p className="summary-total">
        <span>Total</span>
        <strong>{formatMoney(total)}</strong>
      </p>
    </div>
  );
}

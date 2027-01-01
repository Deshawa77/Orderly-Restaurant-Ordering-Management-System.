import { CheckIcon } from "../auth/Icons.jsx";
import { getOrderSteps } from "../../utils/orders.js";

// Placed → Confirmed → Preparing → Ready → On the way → Delivered
export default function OrderProgress({ order }) {
  if (order.status === "CANCELLED") {
    return <p className="cancelled-note">This order was cancelled.</p>;
  }
  return (
    <ol className="progress">
      {getOrderSteps(order).map((step) => (
        <li key={step.status} className={"is-" + step.state} aria-current={step.state === "current" ? "step" : undefined}>
          <span className="progress-dot">{step.state === "done" && <CheckIcon />}</span>
          <span>{step.label}</span>
        </li>
      ))}
    </ol>
  );
}

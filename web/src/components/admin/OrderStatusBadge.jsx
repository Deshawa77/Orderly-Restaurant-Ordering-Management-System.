import { ORDER_STATUS_LABELS } from "../../utils/orders.js";

// Coloured pill for an order's status
export default function OrderStatusBadge({ status }) {
  return (
    <span className={"order-status status-" + status.toLowerCase()}>{ORDER_STATUS_LABELS[status] || status}</span>
  );
}

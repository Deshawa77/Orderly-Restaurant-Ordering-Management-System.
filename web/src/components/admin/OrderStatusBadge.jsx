import { getStatusLabel } from "../../utils/orders.js";

// Coloured pill for an order's status
export default function OrderStatusBadge({ order }) {
  return <span className={"order-status status-" + order.status.toLowerCase()}>{getStatusLabel(order)}</span>;
}

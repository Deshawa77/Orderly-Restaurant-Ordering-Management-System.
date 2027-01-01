// Order rules shared by the pages. They copy orders.service.ts in the API,
// so the buttons only offer steps the API will accept.

export const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PREPARING",
  "READY",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
];

// Orders that aren't finished yet
export const ACTIVE_STATUSES = ["PENDING", "CONFIRMED", "PREPARING", "READY", "OUT_FOR_DELIVERY"];

export const ORDER_STATUS_LABELS = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  PREPARING: "Preparing",
  READY: "Ready",
  OUT_FOR_DELIVERY: "On the way",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

// Pickup orders end when the customer collects them, but the API uses the
// same DELIVERED status for both
export function getStatusLabel(order) {
  if (order.order_type === "PICKUP" && order.status === "DELIVERED") return "Collected";
  return ORDER_STATUS_LABELS[order.status] || order.status;
}

const NEXT_STATUSES = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY"],
  READY: ["OUT_FOR_DELIVERY", "DELIVERED"],
  OUT_FOR_DELIVERY: ["DELIVERED"],
};

// The statuses an order can move to next
export function getNextStatuses(order) {
  const next = NEXT_STATUSES[order.status] || [];
  if (order.status !== "READY") return next;
  return order.order_type === "PICKUP" ? ["DELIVERED"] : ["OUT_FOR_DELIVERY"];
}

export function canCancel(order) {
  return order.status === "PENDING" || order.status === "CONFIRMED";
}

export function isActiveOrder(order) {
  return ACTIVE_STATUSES.includes(order.status);
}

// Orders have no short number in the API, so the end of the id is used:
// "6954c0f0a1b2c3d4e5f60718" -> "#F60718"
export function getOrderCode(orderOrId) {
  const id = typeof orderOrId === "string" ? orderOrId : orderOrId?._id;
  return id ? "#" + id.slice(-6).toUpperCase() : "#—";
}

export function countItems(items) {
  return items.reduce((count, item) => count + item.quantity, 0);
}

// "2 × Kottu, 1 × Iced coffee"
export function describeItems(items) {
  return items.map((item) => item.quantity + " × " + item.name).join(", ");
}

// The steps of the progress bar on the order page
export function getOrderSteps(order) {
  const steps = [
    { status: "PENDING", label: "Order placed" },
    { status: "CONFIRMED", label: "Confirmed" },
    { status: "PREPARING", label: "Preparing" },
    { status: "READY", label: order.order_type === "PICKUP" ? "Ready to collect" : "Ready" },
  ];
  if (order.order_type === "DELIVERY") steps.push({ status: "OUT_FOR_DELIVERY", label: "On the way" });
  steps.push({ status: "DELIVERED", label: order.order_type === "PICKUP" ? "Collected" : "Delivered" });

  const current = steps.findIndex((step) => step.status === order.status);
  return steps.map((step, index) => ({
    ...step,
    state: index < current || order.status === "DELIVERED" ? "done" : index === current ? "current" : "next",
  }));
}

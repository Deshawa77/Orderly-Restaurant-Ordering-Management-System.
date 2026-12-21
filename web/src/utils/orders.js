// Order rules shared by the pages, the services and the sample data

export const ORDER_STATUSES = ["PENDING", "CONFIRMED", "PREPARING", "DELIVERED", "CANCELLED"];

// Orders that still need the kitchen or the floor staff
export const ACTIVE_STATUSES = ["PENDING", "CONFIRMED", "PREPARING"];

// Adds up in cents so 0.1 + 0.2 style rounding errors can't creep in
export function getOrderTotal(items) {
  const cents = items.reduce((sum, item) => sum + Math.round(item.price * 100) * item.quantity, 0);
  return cents / 100;
}

export const ORDER_STATUS_LABELS = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  PREPARING: "Preparing",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

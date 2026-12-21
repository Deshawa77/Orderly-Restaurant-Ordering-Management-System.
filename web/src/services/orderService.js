import { request } from "./api.js";
import { buildQuery } from "../utils/query.js";
import { USE_SAMPLE_DATA } from "../config.js";
import * as sample from "../data/sampleStore.js";

// Orders for the admin dashboard (ORDER_VIEW_ALL, ORDER_UPDATE_STATUS,
// ORDER_MANAGE_INCOMING in rolePermissions.ts).
// The API has no orders module yet, so while USE_SAMPLE_DATA is on these
// read the in-memory sample data. The real calls below are the endpoints
// the pages expect; adjust the paths here if the backend names them
// differently - the pages themselves won't need to change.

// 200 { orders, pagination: { current_page, limit, total_orders, total_pages } }
// filters: { status (or "ACTIVE"), search, page, limit, sort_order }
export function getOrders(filters) {
  if (USE_SAMPLE_DATA) return sample.listOrders(filters);
  return request("/orders" + buildQuery(filters), { auth: true });
}

// 200 { total_orders, total_revenue, orders_change, revenue_change, active_orders }
// (totals are for the last 30 days; *_change is % against the 30 days before)
export function getOrderSummary() {
  if (USE_SAMPLE_DATA) return sample.getOrderSummary();
  return request("/orders/summary", { auth: true });
}

// 200 { range, points: [{ start, date, revenue, orders }], total_revenue }
// range: "7D" | "30D" | "90D" | "1Y"
export function getSalesOverview(range) {
  if (USE_SAMPLE_DATA) return sample.getSales(range);
  return request("/orders/sales" + buildQuery({ range }), { auth: true });
}

// 201 { message, order } - order: { customer_name, items: [{ name, quantity, price }] }
export async function createOrder(order) {
  const data = USE_SAMPLE_DATA
    ? await sample.addOrder(order)
    : await request("/orders", { method: "POST", auth: true, body: order });
  return data.order;
}

// 200 { message, order }
export async function updateOrderStatus(orderId, status) {
  const data = USE_SAMPLE_DATA
    ? await sample.setOrderStatus(orderId, status)
    : await request("/orders/" + orderId + "/status", { method: "PATCH", auth: true, body: { status } });
  return data.order;
}

// 200 { message }
export function deleteOrder(orderId) {
  if (USE_SAMPLE_DATA) return sample.removeOrder(orderId);
  return request("/orders/" + orderId, { method: "DELETE", auth: true });
}

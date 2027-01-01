import { request } from "./api.js";
import { buildQuery } from "../utils/query.js";
import { ACTIVE_STATUSES } from "../utils/orders.js";
import { toDayKey } from "../utils/analytics.js";

// Routes from api/src/modules/orders/orders.routes.ts (mounted at /api/orders).

// 200 { orders, pagination: { current_page, limit, total_orders, total_pages } }
// Customers only get their own orders; staff and admins get everyone's.
// filters: { status, start_date, end_date, search (a full order id), page,
//            limit (up to 100), sort_by, sort_order }
export function getOrders(filters) {
  return request("/orders" + buildQuery(filters), { auth: true });
}

// 200 { order }
export async function getOrder(orderId) {
  const data = await request("/orders/" + orderId, { auth: true });
  return data.order;
}

// 201 { message, order } - customers only (ORDER_CREATE)
// order: { items: [{ menu_item, quantity }], order_type: "DELIVERY" | "PICKUP",
//          delivery_address: { address, city, postal_code }, notes }
export async function createOrder(order) {
  const data = await request("/orders", { method: "POST", auth: true, body: order });
  return data.order;
}

// 200 { message, order } - admin and kitchen (ORDER_UPDATE_STATUS).
// The order that comes back has the user's id instead of their name.
export async function updateOrderStatus(orderId, status) {
  const data = await request("/orders/" + orderId + "/status", {
    method: "PATCH",
    auth: true,
    body: { status },
  });
  return data.order;
}

// 200 { message, order } - the customer's own order, while PENDING or CONFIRMED
export async function cancelMyOrder(orderId) {
  const data = await request("/orders/" + orderId + "/cancel", { method: "PATCH", auth: true });
  return data.order;
}

// How many orders still need work (the badge in the admin sidebar)
export async function getActiveOrderCount() {
  const pages = await Promise.all(ACTIVE_STATUSES.map((status) => getOrders({ status, limit: 1 })));
  return pages.reduce((total, page) => total + page.pagination.total_orders, 0);
}

const MAX_PAGES = 10;

// Every order of the last year for the dashboard figures, newest first.
// The API sends at most 100 at a time. It stops at 1,000 orders so a busy
// restaurant can't make the browser download everything (truncated: true).
export async function getOrderHistory() {
  const start = new Date();
  start.setDate(start.getDate() - 366);
  const filters = { start_date: toDayKey(start), limit: 100, sort_order: "desc" };

  const first = await getOrders({ ...filters, page: 1 });
  const pageCount = Math.min(MAX_PAGES, first.pagination.total_pages);
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, pageCount - 1) }, (_, index) => getOrders({ ...filters, page: index + 2 }))
  );
  return {
    orders: [first, ...rest].flatMap((page) => page.orders),
    truncated: first.pagination.total_pages > MAX_PAGES,
  };
}

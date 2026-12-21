// A pretend backend that keeps the sample data in memory, so adding and
// deleting work while the page is open (a reload starts again).
// Each function answers the way the real endpoint should, including the
// { ..., pagination } shape used by GET /api/users, and returns a Promise
// like fetch does. The services in src/services/ call these only while
// USE_SAMPLE_DATA is on.
import { ApiError } from "../services/ApiError.js";
import { ACTIVE_STATUSES, ORDER_STATUSES, getOrderTotal } from "../utils/orders.js";
import { SAMPLE_MENU_ITEMS, makeSampleOrders, makeSalesSeries, toDayKey } from "./sampleData.js";

const DELAY_MS = 120; // a little wait so loading states are visible

let orders = [];
let menuItems = [];
let sales = [];
let nextOrderNumber = 249;
let nextMenuId = 11;

// Fresh copy of everything (also used by the unit tests)
export function resetSampleData(now = Date.now()) {
  orders = makeSampleOrders(now);
  menuItems = SAMPLE_MENU_ITEMS.map((item) => ({ ...item }));
  sales = makeSalesSeries(new Date(now));
  nextOrderNumber = 249;
  nextMenuId = 11;
}
resetSampleData();

function reply(value) {
  // structuredClone so the page can't change our copy by accident
  return new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), DELAY_MS));
}

function fail(message, status) {
  return new Promise((resolve, reject) => setTimeout(() => reject(new ApiError(message, status)), DELAY_MS));
}

function paginate(list, page = 1, limit = 10) {
  const currentPage = Math.max(1, Number(page) || 1);
  const size = Math.min(100, Math.max(1, Number(limit) || 10));
  const start = (currentPage - 1) * size;
  return {
    rows: list.slice(start, start + size),
    pagination: { current_page: currentPage, limit: size, total_pages: Math.ceil(list.length / size) },
  };
}

// Keep the sales chart in step when orders are added or deleted
function changeSales(order, sign) {
  if (order.status === "CANCELLED") return;
  const day = sales.find((entry) => entry.date === toDayKey(new Date(order.createdAt)));
  if (day) {
    day.revenue = Math.max(0, Math.round(day.revenue + sign * order.total));
    day.orders = Math.max(0, day.orders + sign);
  }
}

// ---------- Orders ----------

// GET /api/orders?status&search&page&limit&sort_order
export function listOrders(filters = {}) {
  let list = orders.filter((order) => {
    if (filters.status === "ACTIVE" && !ACTIVE_STATUSES.includes(order.status)) return false;
    if (filters.status && filters.status !== "ACTIVE" && order.status !== filters.status) return false;
    if (filters.search) {
      const search = filters.search.toLowerCase();
      return (
        order.customer_name.toLowerCase().includes(search) || order.order_number.toLowerCase().includes(search)
      );
    }
    return true;
  });
  list = list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (filters.sort_order === "asc") list.reverse();

  const { rows, pagination } = paginate(list, filters.page, filters.limit);
  return reply({ orders: rows, pagination: { ...pagination, total_orders: list.length } });
}

// POST /api/orders { customer_name, items: [{ name, quantity, price }] }
export function addOrder(details) {
  const order = {
    _id: "o" + nextOrderNumber,
    order_number: "ORD-" + nextOrderNumber,
    customer_name: details.customer_name,
    items: details.items,
    total: getOrderTotal(details.items),
    status: "PENDING",
    createdAt: new Date().toISOString(),
  };
  nextOrderNumber++;
  orders.unshift(order);
  changeSales(order, 1);
  return reply({ message: "Order created successfully", order });
}

// PATCH /api/orders/:id/status { status }
export function setOrderStatus(id, status) {
  const order = orders.find((item) => item._id === id);
  if (!order) return fail("Order not found", 404);
  if (!ORDER_STATUSES.includes(status)) return fail("Invalid order status", 400);
  changeSales(order, -1);
  order.status = status;
  changeSales(order, 1);
  return reply({ message: "Order status updated", order });
}

// DELETE /api/orders/:id
export function removeOrder(id) {
  const order = orders.find((item) => item._id === id);
  if (!order) return fail("Order not found", 404);
  orders = orders.filter((item) => item._id !== id);
  changeSales(order, -1);
  return reply({ message: "Order deleted successfully" });
}

// GET /api/orders/summary - the four numbers at the top of the dashboard
export function getOrderSummary() {
  const last30 = sales.slice(-30);
  const previous30 = sales.slice(-60, -30);
  const sum = (days, key) => days.reduce((total, day) => total + day[key], 0);
  const change = (now, before) => (before ? Math.round(((now - before) / before) * 100) : 0);

  return reply({
    total_orders: sum(last30, "orders"),
    total_revenue: sum(last30, "revenue"),
    orders_change: change(sum(last30, "orders"), sum(previous30, "orders")),
    revenue_change: change(sum(last30, "revenue"), sum(previous30, "revenue")),
    active_orders: orders.filter((order) => ACTIVE_STATUSES.includes(order.status)).length,
  });
}

// ---------- Sales chart ----------

// Groups the daily figures into one point per day, week or month
export function groupSales(days, range) {
  if (range === "7D") return days.slice(-7).map((day) => ({ ...day, start: day.date }));
  if (range === "30D") return days.slice(-30).map((day) => ({ ...day, start: day.date }));

  const groups = [];
  if (range === "90D") {
    // 13 weeks of 7 days, oldest first
    const recent = days.slice(-91);
    for (let index = 0; index < recent.length; index += 7) {
      groups.push(recent.slice(index, index + 7));
    }
  } else {
    // 1Y: calendar months, keeping the last 12
    for (const day of days) {
      const month = day.date.slice(0, 7);
      const last = groups[groups.length - 1];
      if (last && last[0].date.slice(0, 7) === month) last.push(day);
      else groups.push([day]);
    }
    groups.splice(0, groups.length - 12);
  }

  return groups.map((group) => ({
    start: group[0].date,
    date: group[group.length - 1].date,
    revenue: group.reduce((total, day) => total + day.revenue, 0),
    orders: group.reduce((total, day) => total + day.orders, 0),
  }));
}

// GET /api/orders/sales?range=7D|30D|90D|1Y
export function getSales(range = "30D") {
  const points = groupSales(sales, range);
  return reply({
    range,
    points,
    total_revenue: points.reduce((total, point) => total + point.revenue, 0),
  });
}

// ---------- Menu items ----------

// GET /api/menu-items?search&category&page&limit
export function listMenuItems(filters = {}) {
  const search = (filters.search || "").toLowerCase();
  const list = menuItems.filter(
    (item) =>
      (!filters.category || item.category === filters.category) &&
      (!search || item.name.toLowerCase().includes(search))
  );
  const { rows, pagination } = paginate(list, filters.page, filters.limit);
  return reply({ menu_items: rows, pagination: { ...pagination, total_items: list.length } });
}

// GET /api/menu-items/popular?limit
export function getPopularItems(limit = 4) {
  const sorted = [...menuItems].sort((a, b) => b.order_count - a.order_count);
  return reply({ items: sorted.slice(0, limit) });
}

// POST /api/menu-items { name, category, price }
export function addMenuItem(details) {
  const item = {
    _id: "m" + String(nextMenuId).padStart(2, "0"),
    name: details.name,
    category: details.category,
    price: details.price,
    kind: "plate",
    order_count: 0,
    is_available: true,
  };
  nextMenuId++;
  menuItems.push(item);
  return reply({ message: "Menu item created successfully", menu_item: item });
}

// PATCH /api/menu-items/:id { is_available }
export function setMenuItemAvailable(id, isAvailable) {
  const item = menuItems.find((entry) => entry._id === id);
  if (!item) return fail("Menu item not found", 404);
  item.is_available = isAvailable;
  return reply({ message: "Menu item updated", menu_item: item });
}

// DELETE /api/menu-items/:id
export function removeMenuItem(id) {
  if (!menuItems.some((item) => item._id === id)) return fail("Menu item not found", 404);
  menuItems = menuItems.filter((item) => item._id !== id);
  return reply({ message: "Menu item deleted successfully" });
}

export function getMenuCategories() {
  return [...new Set(menuItems.map((item) => item.category))].sort();
}

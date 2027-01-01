// Turns the list of orders from GET /api/orders into the dashboard numbers.
// (The API has no summary or sales endpoint, so the browser adds them up.)
import { isActiveOrder } from "./orders.js";
import { getFoodKind } from "./foodKind.js";

// "2026-12-21" in local time (toISOString would use UTC)
export function toDayKey(value) {
  const date = new Date(value);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return date.getFullYear() + "-" + month + "-" + day;
}

// One entry for each of the last `count` days, oldest first:
// { date, revenue, orders }. Cancelled orders don't count as sales.
export function getDailySales(orders, count, today = new Date()) {
  const days = [];
  const byDate = {};
  for (let daysAgo = count - 1; daysAgo >= 0; daysAgo--) {
    const date = new Date(today);
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() - daysAgo);
    const day = { date: toDayKey(date), revenue: 0, orders: 0 };
    days.push(day);
    byDate[day.date] = day;
  }

  for (const order of orders) {
    const day = byDate[toDayKey(order.createdAt)];
    if (!day || order.status === "CANCELLED") continue;
    // rounded to cents so 0.1 + 0.2 style errors can't creep in
    day.revenue = Math.round((day.revenue + order.total_amount) * 100) / 100;
    day.orders += 1;
  }
  return days;
}

// Groups the daily figures into one point per day, week or month
export function groupSales(days, range) {
  if (range === "7D") return days.slice(-7);
  if (range === "30D") return days.slice(-30);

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
      const last = groups[groups.length - 1];
      if (last && last[0].date.slice(0, 7) === day.date.slice(0, 7)) last.push(day);
      else groups.push([day]);
    }
    groups.splice(0, groups.length - 12);
  }

  return groups.map((group) => ({
    date: group[group.length - 1].date,
    revenue: group.reduce((total, day) => total + day.revenue, 0),
    orders: group.reduce((total, day) => total + day.orders, 0),
  }));
}

// The numbers on the stat cards: the last 30 days, and how they compare
// (in %) with the 30 days before. null means there is nothing to compare.
export function getSummary(orders, today = new Date()) {
  const days = getDailySales(orders, 60, today);
  const sum = (list, key) => list.reduce((total, day) => total + day[key], 0);
  const change = (now, before) => (before ? Math.round(((now - before) / before) * 100) : null);
  const [previous, recent] = [days.slice(0, 30), days.slice(30)];

  return {
    total_orders: sum(recent, "orders"),
    total_revenue: sum(recent, "revenue"),
    orders_change: change(sum(recent, "orders"), sum(previous, "orders")),
    revenue_change: change(sum(recent, "revenue"), sum(previous, "revenue")),
    active_orders: orders.filter(isActiveOrder).length,
  };
}

// Best-selling dishes: { _id, name, kind, order_count } with the most sold first
export function getPopularItems(orders, limit) {
  const items = {};
  for (const order of orders) {
    if (order.status === "CANCELLED") continue;
    for (const line of order.items) {
      const item = items[line.menu_item] || {
        _id: line.menu_item,
        name: line.name,
        kind: getFoodKind(line.name),
        order_count: 0,
      };
      item.order_count += line.quantity;
      items[line.menu_item] = item;
    }
  }
  return Object.values(items)
    .sort((a, b) => b.order_count - a.order_count || a.name.localeCompare(b.name))
    .slice(0, limit);
}

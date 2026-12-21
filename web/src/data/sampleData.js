// Sample data for the parts of the admin dashboard the API can't serve yet
// (orders, menu items, sales). The shapes copy the style of the real API
// (_id, snake_case fields, createdAt, upper-case enums) so the pages won't
// need to change when the real endpoints arrive.
// Every name here is made up.
import { getOrderTotal } from "../utils/orders.js";

// `kind` picks the little food drawing in components/admin/FoodThumb.jsx
export const SAMPLE_MENU_ITEMS = [
  { _id: "m01", name: "Chicken Biryani", category: "Rice", price: 12.5, kind: "biryani", order_count: 124 },
  { _id: "m02", name: "Beef Burger", category: "Burgers", price: 9.75, kind: "burger", order_count: 98 },
  { _id: "m03", name: "Margherita Pizza", category: "Pizza", price: 14, kind: "pizza", order_count: 76 },
  { _id: "m04", name: "French Fries", category: "Sides", price: 4.25, kind: "fries", order_count: 65 },
  { _id: "m05", name: "Chicken Kottu", category: "Rice", price: 10.5, kind: "biryani", order_count: 58 },
  { _id: "m06", name: "Iced Coffee", category: "Drinks", price: 3.5, kind: "drink", order_count: 51 },
  { _id: "m07", name: "Chocolate Lava Cake", category: "Desserts", price: 6, kind: "dessert", order_count: 44 },
  { _id: "m08", name: "Seafood Fried Rice", category: "Rice", price: 13.25, kind: "biryani", order_count: 39 },
  { _id: "m09", name: "Garlic Bread", category: "Sides", price: 4, kind: "fries", order_count: 31 },
  { _id: "m10", name: "Fresh Lime Juice", category: "Drinks", price: 2.75, kind: "drink", order_count: 27 },
].map((item) => ({ ...item, is_available: true }));

// [order number, customer, minutes ago, status, [[menu item index, quantity], ...]]
const ORDER_ROWS = [
  [248, "Kavindu Perera", 2, "PREPARING", [[0, 1], [5, 2], [3, 1]]],
  [247, "Nimali Silva", 5, "CONFIRMED", [[2, 2], [9, 1]]],
  [246, "Kasun Fernando", 12, "DELIVERED", [[1, 1], [3, 1]]],
  [245, "Dilini Wickramasinghe", 15, "DELIVERED", [[4, 2], [5, 1], [9, 1]]],
  [244, "Tharindu Jayasinghe", 20, "CANCELLED", [[7, 2], [8, 1]]],
  [243, "Ruwani Herath", 34, "PENDING", [[1, 2], [3, 1]]],
  [242, "Sahan Dissanayake", 48, "DELIVERED", [[0, 2], [6, 1]]],
  [241, "Ishara Gunawardena", 65, "DELIVERED", [[2, 1], [8, 1], [5, 1]]],
  [240, "Chamath Rajapaksha", 80, "DELIVERED", [[4, 1], [9, 2]]],
  [239, "Hiruni Bandara", 95, "DELIVERED", [[7, 1], [6, 1]]],
  [238, "Pasindu Weerasinghe", 120, "CANCELLED", [[1, 1]]],
  [237, "Sachini Karunaratne", 150, "DELIVERED", [[0, 1], [3, 2], [5, 1]]],
  [236, "Nuwan Ekanayake", 185, "DELIVERED", [[2, 1], [1, 1]]],
  [235, "Madhavi Senanayake", 220, "DELIVERED", [[4, 2], [8, 1]]],
  [234, "Janith Abeysekara", 260, "DELIVERED", [[7, 1], [9, 1], [6, 1]]],
  [233, "Oshadi Pathirana", 300, "DELIVERED", [[0, 1], [5, 2]]],
].map(([number, customer, minutes, status, lines]) => ({ number, customer, minutes, status, lines }));

export function makeSampleOrders(now) {
  return ORDER_ROWS.map((row) => {
    const items = row.lines.map(([index, quantity]) => ({
      name: SAMPLE_MENU_ITEMS[index].name,
      quantity,
      price: SAMPLE_MENU_ITEMS[index].price,
    }));
    return {
      _id: "o" + row.number,
      order_number: "ORD-" + row.number,
      customer_name: row.customer,
      items,
      total: getOrderTotal(items),
      status: row.status,
      createdAt: new Date(now - row.minutes * 60 * 1000).toISOString(),
    };
  });
}

// "2026-12-21" in local time (toISOString would use UTC)
export function toDayKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return date.getFullYear() + "-" + month + "-" + day;
}

// Same numbers every time, so the chart doesn't jump around on reload
function seededRandom(seed) {
  let value = seed;
  return function () {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

// One entry per day for the last 365 days: { date, revenue, orders }.
// Business slowly grows through the year and weekends are busier.
export function makeSalesSeries(today) {
  const random = seededRandom(20261221);
  const days = [];
  for (let daysAgo = 364; daysAgo >= 0; daysAgo--) {
    const date = new Date(today);
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() - daysAgo);

    const growth = 0.55 + 0.45 * ((364 - daysAgo) / 364);
    const weekend = date.getDay() === 0 || date.getDay() === 6 ? 1.25 : 1;
    const revenue = Math.round(390 * growth * weekend * (0.8 + random() * 0.4));
    days.push({ date: toDayKey(date), revenue, orders: Math.max(1, Math.round(revenue / 50)) });
  }
  return days;
}

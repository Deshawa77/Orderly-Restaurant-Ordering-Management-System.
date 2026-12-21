import { request } from "./api.js";
import { buildQuery } from "../utils/query.js";
import { USE_SAMPLE_DATA } from "../config.js";
import * as sample from "../data/sampleStore.js";

// Menu items (MENU_VIEW to read, MENU_MANAGE to change).
// Same idea as orderService.js: sample data until the API has a
// menu-items module, then the real calls below are used.

// 200 { menu_items, pagination: { current_page, limit, total_items, total_pages } }
// filters: { search, category, page, limit }
export function getMenuItems(filters) {
  if (USE_SAMPLE_DATA) return sample.listMenuItems(filters);
  return request("/menu-items" + buildQuery(filters), { auth: true });
}

// 200 { items } - most ordered first, each with order_count
export function getPopularItems(limit) {
  if (USE_SAMPLE_DATA) return sample.getPopularItems(limit);
  return request("/menu-items/popular" + buildQuery({ limit }), { auth: true });
}

// 201 { message, menu_item } - item: { name, category, price }
export async function createMenuItem(item) {
  const data = USE_SAMPLE_DATA
    ? await sample.addMenuItem(item)
    : await request("/menu-items", { method: "POST", auth: true, body: item });
  return data.menu_item;
}

// 200 { message, menu_item }
export async function updateMenuItemAvailability(itemId, isAvailable) {
  const data = USE_SAMPLE_DATA
    ? await sample.setMenuItemAvailable(itemId, isAvailable)
    : await request("/menu-items/" + itemId, {
        method: "PATCH",
        auth: true,
        body: { is_available: isAvailable },
      });
  return data.menu_item;
}

// 200 { message }
export function deleteMenuItem(itemId) {
  if (USE_SAMPLE_DATA) return sample.removeMenuItem(itemId);
  return request("/menu-items/" + itemId, { method: "DELETE", auth: true });
}

// Category names for the "add item" form. With the real API these come
// from GET /api/categories (categoryService.js).
export function getSampleMenuCategories() {
  return sample.getMenuCategories();
}

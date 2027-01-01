import { request } from "./api.js";
import { buildQuery } from "../utils/query.js";

// Routes from api/src/modules/menu/menu.routes.ts (mounted at /api/menu).
// Any signed-in user can read the menu; changing it needs MENU_MANAGE.

// 200 { menu_items, pagination: { current_page, limit, total_menu_items, total_pages } }
// filters: { name, category (id), is_available ("true"/"false"), page,
//            limit (up to 100), sort_by ("name" | "price" | "createdAt"), sort_order }
export function getMenuItems(filters) {
  return request("/menu" + buildQuery(filters), { auth: true });
}

// 201 { message, menu } - item: { name (2-50), description (up to 200),
// price, category (id), image (URL, optional) }
export async function createMenuItem(item) {
  const data = await request("/menu", { method: "POST", auth: true, body: item });
  return data.menu;
}

// 200 { message, menu } - any of the fields above, or is_available.
// `category` comes back as an id, not as { _id, name }.
export async function updateMenuItem(itemId, changes) {
  const data = await request("/menu/" + itemId, { method: "PATCH", auth: true, body: changes });
  return data.menu;
}

// 200 { message }
export function deleteMenuItem(itemId) {
  return request("/menu/" + itemId, { method: "DELETE", auth: true });
}

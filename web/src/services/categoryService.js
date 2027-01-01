import { request } from "./api.js";
import { buildQuery } from "../utils/query.js";

// Routes from api/src/modules/categories/categories.routes.ts, mounted at
// /api/categories. Any signed-in user can read them; changes need
// CATEGORY_MANAGE (admin only).

// 200 { categories, pagination: { current_page, limit, total_categories, total_pages } }
// filters: { name, is_active ("true"/"false"), page, limit, sort_by, sort_order }
export function getCategories(filters) {
  return request("/categories" + buildQuery(filters), { auth: true });
}

// The active categories in A-Z order, for menus and drop-downs
export async function getActiveCategories() {
  const data = await getCategories({ is_active: "true", limit: 100, sort_by: "name" });
  return data.categories;
}

// 201 { message, category }
// category: { name (2-50), description (up to 200, optional), image (URL, optional) }
export async function createCategory(category) {
  const data = await request("/categories", { method: "POST", auth: true, body: category });
  return data.category;
}

// 200 { message, category } - any of the fields above, or is_active
export async function updateCategory(categoryId, changes) {
  const data = await request("/categories/" + categoryId, { method: "PATCH", auth: true, body: changes });
  return data.category;
}

// 200 { message } - a category that still has dishes is deactivated instead
// of deleted, and the message says which of the two happened
export async function deleteCategory(categoryId) {
  const data = await request("/categories/" + categoryId, { method: "DELETE", auth: true });
  return data.message;
}

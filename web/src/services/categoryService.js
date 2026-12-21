import { request } from "./api.js";
import { buildQuery } from "../utils/query.js";

// Routes from api/src/modules/categories/categories.routes.ts, mounted at
// /api/categories. They are on the backend/api branch only; main's API has
// no categories yet and answers 404, which the page explains to the admin.

// Any signed-in user.
// 200 { categories, pagination: { current_page, limit, total_categories, total_pages } }
// filters: { name, is_active ("true"/"false"), page, limit, sort_by, sort_order }
export function getCategories(filters) {
  return request("/categories" + buildQuery(filters), { auth: true });
}

// CATEGORY_MANAGE (admin only). 201 { message, category }
// category: { name (2-50), description (up to 200, optional), image (URL, optional) }
export async function createCategory(category) {
  const data = await request("/categories", { method: "POST", auth: true, body: category });
  return data.category;
}

// CATEGORY_MANAGE. 200 { message }
// The API doesn't have this route yet (logged in claude logs.xlsx), so it
// answers 404 for now and the page explains that. Once the backend adds
// DELETE /api/categories/:id this starts working with no other changes.
export function deleteCategory(categoryId) {
  return request("/categories/" + categoryId, { method: "DELETE", auth: true });
}

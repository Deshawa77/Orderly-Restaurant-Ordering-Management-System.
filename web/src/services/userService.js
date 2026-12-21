import { request } from "./api.js";
import { buildQuery } from "../utils/query.js";
import { withoutPassword } from "../utils/account.js";

// Routes from api/src/modules/users/users.routes.ts (mounted at /api/users).
// Every route needs the access token. The admin ones also need the
// USER_MANAGE permission (only ADMIN has it).

// 200 { user } - the full profile, including role (login doesn't return role)
export async function getMyProfile() {
  const data = await request("/users/me", { auth: true });
  return withoutPassword(data.user);
}

// 200 { message, user } - name (1-50 chars) and/or profile_picture (URL)
export async function updateMyProfile(changes) {
  const data = await request("/users/me", { method: "PATCH", auth: true, body: changes });
  return withoutPassword(data.user);
}

// ---------- Admin only (USER_MANAGE) ----------

// 200 { users, pagination: { current_page, limit, total_users, total_pages } }
// filters: { search, role, page, limit, sort_by, sort_order }
export function getUsers(filters) {
  return request("/users" + buildQuery(filters), { auth: true });
}

// 200 { user } - user is null when no account has that id
export async function getUser(userId) {
  const data = await request("/users/" + userId, { auth: true });
  return withoutPassword(data.user);
}

// 200 { message, user }
export async function updateUserRole(userId, role) {
  const data = await request("/users/" + userId + "/role", {
    method: "PATCH",
    auth: true,
    body: { role },
  });
  return withoutPassword(data.user);
}

// 200 { message } (no user is sent back). Setting is_active to false also
// ends that user's sessions. This route is on the backend/api branch;
// main's API answers 404, which the pages explain.
export function updateUserStatus(userId, isActive) {
  return request("/users/" + userId + "/status", {
    method: "PATCH",
    auth: true,
    body: { is_active: isActive },
  });
}

// 200 { message }
export function deleteUser(userId) {
  return request("/users/" + userId, { method: "DELETE", auth: true });
}

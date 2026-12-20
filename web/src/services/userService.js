import { request } from "./api.js";

// Routes from api/src/modules/users/users.routes.ts (mounted at /api/users).
// Every route needs the access token. The admin ones also need the
// USER_MANAGE permission (only ADMIN has it).

// 200 { user } - the full profile, including role (login doesn't return role)
export async function getMyProfile() {
  const data = await request("/users/me", { auth: true });
  return withoutPassword(data.user);
}

// The API's PATCH /users/me response currently includes the password hash.
// Never keep that in the browser (it would end up in localStorage).
function withoutPassword(user) {
  const safeUser = { ...user };
  delete safeUser.password;
  return safeUser;
}

// 200 { message, user } - name (1-50 chars) and/or profile_picture (URL)
export async function updateMyProfile(changes) {
  const data = await request("/users/me", { method: "PATCH", auth: true, body: changes });
  return withoutPassword(data.user);
}

// 200 { users, pagination: { current_page, limit, total_users, total_pages } }
// filters: { search, role, page, limit, sort_by, sort_order }
export function getUsers(filters) {
  const params = new URLSearchParams();
  for (const key in filters) {
    // The API rejects an empty search string, so leave empty values out
    if (filters[key] !== "" && filters[key] !== undefined && filters[key] !== null) {
      params.set(key, filters[key]);
    }
  }
  return request("/users?" + params.toString(), { auth: true });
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

// 200 { message }
export function deleteUser(userId) {
  return request("/users/" + userId, { method: "DELETE", auth: true });
}

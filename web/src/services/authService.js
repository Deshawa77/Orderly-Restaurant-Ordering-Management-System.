import { request } from "./api.js";

// All routes are in api/src/modules/auth/auth.routes.ts (mounted at /api/auth).
// Login and signup also set the httpOnly refresh_token cookie.

// 201 { message, access_token, user: { id, name, email, createdAt, updatedAt } }
export function signupUser({ name, email, password }) {
  return request("/auth/signup", {
    method: "POST",
    body: { name: name.trim(), email: email.trim(), password },
  });
}

// 200 { message, access_token, user }
export function loginUser({ email, password }) {
  return request("/auth/login", {
    method: "POST",
    body: { email: email.trim(), password },
  });
}

// 204 - revokes the session and clears the cookie
export function logoutUser() {
  return request("/auth/logout", { method: "POST" });
}

// 200 { message } - always the same message, so nobody can test which
// emails have accounts. The API emails a link to FRONTEND_URL/reset-password?token=...
export function requestPasswordReset(email) {
  return request("/auth/forgot-password", {
    method: "POST",
    body: { email: email.trim() },
  });
}

// 200 { message } - also signs the user out everywhere
export function resetPassword(token, newPassword) {
  return request("/auth/reset-password", {
    method: "POST",
    body: { token, new_password: newPassword },
  });
}

// 200 { message } - needs the access token; revokes every session afterwards
export function changePassword(currentPassword, newPassword) {
  return request("/auth/change-password", {
    method: "POST",
    auth: true,
    body: { current_password: currentPassword, new_password: newPassword },
  });
}

// Google sign in is a full page redirect, not a fetch call
export const GOOGLE_LOGIN_URL = (import.meta.env.VITE_API_BASE_URL || "/api") + "/auth/google";

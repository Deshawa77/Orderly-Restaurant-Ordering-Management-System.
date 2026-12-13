import { request } from "./api.js";

// POST /api/auth/signup  ->  201 { message, access_token, refresh_token, user }
export function signupUser({ name, email, password }) {
  return request("/auth/signup", {
    method: "POST",
    body: { name: name.trim(), email: email.trim(), password },
  });
}

// POST /api/auth/login  ->  200 { message, access_token, refresh_token, user }
export function loginUser({ email, password }) {
  return request("/auth/login", {
    method: "POST",
    body: { email: email.trim(), password },
  });
}

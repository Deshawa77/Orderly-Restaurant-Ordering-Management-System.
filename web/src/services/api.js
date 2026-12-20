import { ApiError } from "./ApiError.js";
import { getAccessToken, saveAccessToken } from "../utils/storage.js";

// "/api" goes through the Vite proxy in development and Nginx in Docker.
// Being on the same origin also means the browser sends the API's httpOnly
// refresh_token cookie to /api/auth/* without any extra work.
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

// AuthContext registers a function here so we can log the user out when
// their session can't be saved (e.g. revoked, or 24h of inactivity).
let handleSessionExpired = () => {};

export function setSessionExpiredHandler(handler) {
  handleSessionExpired = handler;
}

// Sends one request and returns { response, data }
async function send(path, options) {
  const headers = {};
  if (options.body) {
    headers["Content-Type"] = "application/json";
  }

  // Protected routes expect "Authorization: Bearer <token>" (authenticate.ts)
  const token = getAccessToken();
  if (options.auth && token) {
    headers.Authorization = "Bearer " + token;
  }

  let response;
  try {
    response = await fetch(API_BASE_URL + path, {
      method: options.method || "GET",
      headers,
      credentials: "same-origin",
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError("Network error", 0);
  }

  // 204 has no body, and some errors (e.g. a 404 from Express) are HTML
  let data;
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  return { response, data };
}

// Only one refresh at a time, even if several requests fail together
let refreshing = null;

// POST /api/auth/refresh uses the refresh_token cookie and returns
// { token } with a new access token.
export function refreshAccessToken() {
  if (!refreshing) {
    refreshing = send("/auth/refresh", { method: "POST" })
      .then(({ response, data }) => {
        if (!response.ok || !data.token) {
          throw new ApiError(data.error || "Session expired", response.status);
        }
        saveAccessToken(data.token);
        return data.token;
      })
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

// Sends a request to the backend and returns the parsed JSON body.
// Throws an ApiError for network problems and non-2xx responses.
//
// options: { method, body, auth } - set auth: true for protected routes.
// If the access token has expired (it only lasts 1 hour), we get a new one
// with the refresh cookie and try the request once more.
export async function request(path, options = {}) {
  const { response, data } = await send(path, options);

  if (response.ok) {
    return data;
  }

  const message = data.error || response.statusText || "Request failed";

  if (response.status === 401 && options.auth) {
    // Expired access token -> refresh and retry once
    if (/access token/i.test(message) && !options.retried) {
      try {
        await refreshAccessToken();
      } catch {
        handleSessionExpired();
        throw new ApiError("Your session has ended", 401);
      }
      return request(path, { ...options, retried: true });
    }

    // Revoked or idle session -> the user has to sign in again.
    // (Other 401s, like a wrong current password, are left to the page.)
    if (/session|authorization header|user not found/i.test(message)) {
      handleSessionExpired();
    }
  }

  throw new ApiError(message, response.status);
}

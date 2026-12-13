import { ApiError } from "./ApiError.js";
import { getAccessToken } from "../utils/storage.js";

// "/api" goes through the Vite proxy in development and Nginx in Docker
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

// Sends a request to the backend and returns the parsed JSON body.
// Throws an ApiError for network problems and non-2xx responses.
export async function request(path, options = {}) {
  const headers = { "Content-Type": "application/json" };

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
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError("Network error", 0);
  }

  // Some errors (e.g. a 404 from Express) come back as HTML, not JSON
  let data;
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (!response.ok) {
    throw new ApiError(data.error || response.statusText || "Request failed", response.status);
  }

  return data;
}

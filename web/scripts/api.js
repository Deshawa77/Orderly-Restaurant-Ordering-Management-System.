// Shared by the scripts in this folder: reads web/.env and calls the API
// the same way the app does.
import { fileURLToPath } from "node:url";

export function loadEnv() {
  try {
    process.loadEnvFile(fileURLToPath(new URL("../.env", import.meta.url)));
  } catch {
    console.error("web/.env was not found. Copy web/.env.example to web/.env and fill in the values.");
    process.exit(1);
  }
}

export function getApiUrl() {
  return (process.env.API_PROXY_TARGET || "http://localhost:8080") + "/api";
}

// Small fetch wrapper: returns the status, the JSON body and the
// refresh_token cookie (needed to log out again at the end)
export async function callApi(path, options = {}) {
  const headers = { ...options.headers };
  if (options.body) headers["Content-Type"] = "application/json";
  if (options.token) headers.Authorization = "Bearer " + options.token;
  if (options.cookie) headers.Cookie = options.cookie;

  const response = await fetch(getApiUrl() + path, {
    method: options.method || "GET",
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const text = await response.text();
  const setCookie = response.headers.get("set-cookie") || "";
  return {
    status: response.status,
    data: text ? JSON.parse(text) : {},
    cookie: setCookie.split(";")[0],
  };
}

export function showError(error) {
  if (error.cause && error.cause.code === "ECONNREFUSED") {
    console.error("Can't reach the API at " + getApiUrl() + ". Start it first (npm run dev in api/).");
  } else {
    console.error(error.message);
  }
  // exitCode instead of process.exit(), which can crash Node on Windows
  // while fetch connections are still closing
  process.exitCode = 1;
}

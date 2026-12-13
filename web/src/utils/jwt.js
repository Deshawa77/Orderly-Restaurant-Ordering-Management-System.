// Small helpers to read the access token the API gives us.
// We only *read* the payload here (to know when it expires) - the token is
// still verified by the server on every protected request.

function decodeBase64Url(text) {
  const base64 = text.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  return atob(padded);
}

export function getTokenPayload(token) {
  if (typeof token !== "string") {
    return null;
  }
  const parts = token.split(".");
  if (parts.length !== 3) {
    return null;
  }
  try {
    return JSON.parse(decodeBase64Url(parts[1]));
  } catch {
    return null;
  }
}

// `now` is passed in so the function is easy to unit test
export function isTokenExpired(token, now = Date.now()) {
  const payload = getTokenPayload(token);
  if (!payload || typeof payload.exp !== "number") {
    return true;
  }
  // exp is in seconds, Date.now() is in milliseconds
  return payload.exp * 1000 <= now;
}

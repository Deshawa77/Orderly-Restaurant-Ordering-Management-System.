// Keeps the logged-in session in localStorage (see Session 8) so a page
// refresh doesn't log the user out. localStorage only holds strings, so the
// user object is stored as JSON.
//
// The refresh token is NOT stored here: the API now sets it as an httpOnly
// cookie, so JavaScript can't read it (safer against XSS). The browser sends
// it automatically to /api/auth/refresh and /api/auth/logout.

const ACCESS_TOKEN_KEY = "orderly.accessToken";
const USER_KEY = "orderly.user";
const OLD_REFRESH_TOKEN_KEY = "orderly.refreshToken"; // from the first version

export function saveSession(accessToken, user) {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  localStorage.removeItem(OLD_REFRESH_TOKEN_KEY);
}

export function saveAccessToken(accessToken) {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
}

export function saveUser(user) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function loadSession() {
  const accessToken = localStorage.getItem(ACCESS_TOKEN_KEY);
  const userText = localStorage.getItem(USER_KEY);

  if (accessToken === null || userText === null) {
    return null;
  }

  try {
    return { accessToken, user: JSON.parse(userText) };
  } catch {
    // Someone edited localStorage by hand - start again
    clearSession();
    return null;
  }
}

export function getAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function clearSession() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(OLD_REFRESH_TOKEN_KEY);
}

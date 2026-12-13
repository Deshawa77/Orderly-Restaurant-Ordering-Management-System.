// Keeps the logged-in session in localStorage (see Session 8) so a page
// refresh doesn't log the user out. localStorage only holds strings, so the
// user object is stored as JSON.

const ACCESS_TOKEN_KEY = "orderly.accessToken";
const REFRESH_TOKEN_KEY = "orderly.refreshToken";
const USER_KEY = "orderly.user";

export function saveSession(session) {
  localStorage.setItem(ACCESS_TOKEN_KEY, session.access_token);
  localStorage.setItem(REFRESH_TOKEN_KEY, session.refresh_token);
  localStorage.setItem(USER_KEY, JSON.stringify(session.user));
}

export function loadSession() {
  const accessToken = localStorage.getItem(ACCESS_TOKEN_KEY);
  const userText = localStorage.getItem(USER_KEY);

  if (accessToken === null || userText === null) {
    return null;
  }

  try {
    return {
      accessToken,
      refreshToken: localStorage.getItem(REFRESH_TOKEN_KEY),
      user: JSON.parse(userText),
    };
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
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

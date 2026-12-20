import { useEffect, useState } from "react";
import { AuthContext } from "./authContext.js";
import { loginUser, signupUser, logoutUser } from "../services/authService.js";
import { getMyProfile } from "../services/userService.js";
import { refreshAccessToken, setSessionExpiredHandler } from "../services/api.js";
import { saveSession, saveUser, loadSession, clearSession } from "../utils/storage.js";
import { isTokenExpired } from "../utils/jwt.js";

const savedSession = loadSession();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(savedSession ? savedSession.user : null);
  // While true we're asking the API for a new access token (page reload
  // after the 1 hour token ran out) - protected pages wait for this.
  const [checking, setChecking] = useState(
    Boolean(savedSession && isTokenExpired(savedSession.accessToken))
  );
  // A message for the sign in page, e.g. "Password changed, please sign in again"
  const [notice, setNotice] = useState("");

  function endSession(message) {
    clearSession();
    setUser(null);
    setNotice(message || "");
  }

  // Runs once on start-up
  useEffect(() => {
    setSessionExpiredHandler(() => {
      clearSession();
      setUser(null);
      setNotice("Your session has ended. Please sign in again.");
    });

    if (!savedSession) return;

    // Get a fresh access token if needed, then reload the profile so the
    // role and name are up to date (an admin may have changed the role).
    const ready = isTokenExpired(savedSession.accessToken)
      ? refreshAccessToken()
      : Promise.resolve();

    ready
      .then(() => getMyProfile())
      .then((profile) => {
        saveUser(profile);
        setUser(profile);
      })
      .catch(() => {
        clearSession();
        setUser(null);
      })
      .finally(() => setChecking(false));
  }, []);

  // Login and signup only return { id, name, email, ... } without the role,
  // so we load the full profile from GET /api/users/me straight after.
  async function startSession(data) {
    saveSession(data.access_token, data.user);
    let profile = data.user;
    try {
      profile = await getMyProfile();
      saveUser(profile);
    } catch {
      // Not fatal - the basic user from the login response is enough
    }
    setNotice("");
    setUser(profile);
    return profile;
  }

  async function login(values) {
    return startSession(await loginUser(values));
  }

  async function signup(values) {
    return startSession(await signupUser(values));
  }

  async function logout() {
    try {
      await logoutUser();
    } catch {
      // Already logged out on the server (no cookie / revoked) - that's fine
    }
    endSession("");
  }

  function updateUser(newUser) {
    saveUser(newUser);
    setUser(newUser);
  }

  const value = {
    user,
    isLoggedIn: user !== null,
    checking,
    notice,
    setNotice,
    login,
    signup,
    logout,
    endSession,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

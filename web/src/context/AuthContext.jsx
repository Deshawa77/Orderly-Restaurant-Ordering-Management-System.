import { useState } from "react";
import { AuthContext } from "./authContext.js";
import { loginUser, signupUser } from "../services/authService.js";
import { saveSession, loadSession, clearSession } from "../utils/storage.js";
import { isTokenExpired } from "../utils/jwt.js";

// Read any saved session once when the app starts. An expired access token
// is thrown away (the API has no refresh endpoint yet), so the user just
// signs in again.
function getInitialUser() {
  const session = loadSession();
  if (!session || isTokenExpired(session.accessToken)) {
    clearSession();
    return null;
  }
  return session.user;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getInitialUser);

  async function login(values) {
    const data = await loginUser(values);
    saveSession(data);
    setUser(data.user);
    return data.user;
  }

  // The API logs the new user in straight away (it returns tokens on 201)
  async function signup(values) {
    const data = await signupUser(values);
    saveSession(data);
    setUser(data.user);
    return data.user;
  }

  function logout() {
    clearSession();
    setUser(null);
  }

  const value = { user, isLoggedIn: user !== null, login, signup, logout };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

import { createContext } from "react";

// Holds { user, isLoggedIn, checking, notice, login, signup, logout, ... }
// - filled in by AuthProvider
export const AuthContext = createContext(null);

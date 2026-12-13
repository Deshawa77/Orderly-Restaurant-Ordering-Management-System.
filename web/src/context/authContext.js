import { createContext } from "react";

// Holds { user, isLoggedIn, login, signup, logout } - filled in by AuthProvider
export const AuthContext = createContext(null);

import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth.js";
import { getHomePath } from "../../utils/permissions.js";

// The login and sign up pages make no sense if you're already logged in.
// We only check when the page first opens: when someone logs in *on* this
// page, the page does its own navigate() (with its own state), and we must
// not redirect over the top of it.
export default function GuestRoute({ children }) {
  const { isLoggedIn, user } = useAuth();
  const [wasLoggedInOnArrival] = useState(isLoggedIn);

  if (wasLoggedInOnArrival) {
    return <Navigate to={getHomePath(user)} replace />;
  }
  return children;
}

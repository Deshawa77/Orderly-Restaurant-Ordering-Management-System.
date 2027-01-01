import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth.js";
import { getHomePath, hasPermission } from "../../utils/permissions.js";
import LoadingScreen from "./LoadingScreen.jsx";

// Only lets logged-in users through. Everyone else is sent to the login
// page, which sends them back here after they sign in.
// Pass `permission` to also check the user's role (e.g. "USER_MANAGE").
export default function ProtectedRoute({ permission, children }) {
  const { isLoggedIn, checking, user } = useAuth();
  const location = useLocation();

  if (checking) {
    return <LoadingScreen />;
  }
  if (!isLoggedIn) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (permission && !hasPermission(user.role, permission)) {
    return <Navigate to={getHomePath(user)} replace />;
  }
  return children;
}

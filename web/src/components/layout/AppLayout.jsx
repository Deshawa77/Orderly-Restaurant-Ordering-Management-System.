import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth.js";
import { getHomePath, hasPermission, ROLE_LABELS } from "../../utils/permissions.js";
import Avatar from "../account/Avatar.jsx";
import logo from "../../assets/logo-mark.svg";
import "../../styles/app.css";

// Frame for every signed-in page: top bar with navigation and sign out
export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="app-page">
      <header className="app-bar">
        <NavLink className="brand" to={getHomePath(user)} aria-label="Orderly home">
          <img src={logo} alt="" width="34" height="34" />
          <span>Orderly</span>
        </NavLink>

        <nav className="app-nav" aria-label="Main">
          <NavLink to="/home" end>
            Home
          </NavLink>
          <NavLink to="/profile">Profile</NavLink>
          {hasPermission(user.role, "USER_MANAGE") && <NavLink to="/admin">Admin</NavLink>}
        </nav>

        <div className="app-user">
          <Avatar user={user} size={36} />
          <span className="app-user-text">
            <strong>{user.name}</strong>
            <small>{ROLE_LABELS[user.role] || "Guest"}</small>
          </span>
          <button type="button" className="btn-ghost" onClick={handleLogout}>
            Sign out
          </button>
        </div>
      </header>

      <Outlet />
    </div>
  );
}

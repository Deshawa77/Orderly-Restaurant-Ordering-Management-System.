import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth.js";
import { useCart } from "../../hooks/useCart.js";
import { useDeliveryConnection } from "../../hooks/useDeliveryConnection.js";
import { CartProvider } from "../../context/CartContext.jsx";
import { getHomePath, hasPermission, ROLE_LABELS } from "../../utils/permissions.js";
import Avatar from "../account/Avatar.jsx";
import NotificationBell from "../common/NotificationBell.jsx";
import { BasketIcon, LogoutIcon } from "../admin/AdminIcons.jsx";
import logo from "../../assets/logo-mark.svg";
import "../../styles/app.css";
import "../../styles/shop.css";

// The links in the top bar depend on what the role is allowed to do
function getLinks(role) {
  const can = (permission) => hasPermission(role, permission);
  return [
    can("DELIVERY_UPDATE_OWN") && { to: "/rider", label: "Deliveries" },
    !can("DELIVERY_UPDATE_OWN") && !can("ORDER_VIEW_ALL") && { to: "/home", label: "Home" },
    can("USER_MANAGE") && { to: "/admin", label: "Dashboard" },
    can("ORDER_VIEW_ALL") && { to: "/kitchen", label: "Kitchen" },
    can("DELIVERY_VIEW_ALL") && { to: "/deliveries", label: "Deliveries" },
    can("MENU_VIEW") && { to: "/menu", label: "Menu" },
    can("ORDER_VIEW_OWN") && { to: "/orders", label: "My orders" },
  ].filter(Boolean);
}

function BasketLink() {
  const { enabled, count } = useCart();
  if (!enabled) return null;

  return (
    <NavLink className="round-button" to="/cart" aria-label={`Basket, ${count} items`} title="Basket">
      <BasketIcon size={19} />
      {/* The key restarts the little "pop" animation when the number changes */}
      {count > 0 && (
        <span className="count-badge" key={count}>
          {count}
        </span>
      )}
    </NavLink>
  );
}

// Frame for every signed-in page outside the admin dashboard: the top bar
// with navigation, basket, notifications and sign out
export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  useDeliveryConnection();

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <CartProvider>
      <div className="app-page">
        <header className="app-bar">
          <NavLink className="brand" to={getHomePath(user)} aria-label="Orderly home">
            <img src={logo} alt="" width="34" height="34" />
            <span>Orderly</span>
          </NavLink>

          <nav className="app-nav" aria-label="Main">
            {getLinks(user.role).map((link) => (
              <NavLink key={link.to} to={link.to}>
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="app-user">
            <BasketLink />
            <NotificationBell />
            <NavLink className="user-chip" to="/profile" title="Your profile">
              <Avatar user={user} size={36} />
              <span className="app-user-text">
                <strong>{user.name}</strong>
                <small>{ROLE_LABELS[user.role] || "Guest"}</small>
              </span>
            </NavLink>
            <button type="button" className="round-button" onClick={handleLogout} aria-label="Sign out" title="Sign out">
              <LogoutIcon size={18} />
            </button>
          </div>
        </header>

        <Outlet />
      </div>
    </CartProvider>
  );
}

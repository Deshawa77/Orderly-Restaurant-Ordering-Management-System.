import { useCallback, useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth.js";
import { useDeliveryConnection } from "../../hooks/useDeliveryConnection.js";
import { useTilt } from "../../hooks/useTilt.js";
import { hasPermission, ROLE_LABELS } from "../../utils/permissions.js";
import { getMyProfile } from "../../services/userService.js";
import { getActiveOrderCount } from "../../services/orderService.js";
import Avatar from "../account/Avatar.jsx";
import {
  AnalyticsIcon,
  BarsIcon,
  BikeIcon,
  CategoriesIcon,
  ChevronDownIcon,
  CloseIcon,
  DashboardIcon,
  LogoutIcon,
  MenuIcon,
  OrdersIcon,
  SettingsIcon,
  UsersIcon,
  UtensilsIcon,
} from "../admin/AdminIcons.jsx";
import "../../styles/app.css";
import "../../styles/admin.css";

// Frame for every /admin page: the sidebar from the dashboard design, the
// dining-room background, and shared data for the pages (server status and
// the number of active orders for the Orders badge).
// App.jsx only lets users with USER_MANAGE (admins) in.
export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false); // sidebar on small screens
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [apiOnline, setApiOnline] = useState(null);
  const [activeOrders, setActiveOrders] = useState(0);
  const backdropRef = useRef(null);

  // 3D tilt for the cards marked data-tilt, and a slight background parallax
  useTilt(backdropRef);
  useDeliveryConnection();

  // Pages call this after updating or cancelling an order
  const refreshCounts = useCallback(() => {
    getActiveOrderCount()
      .then(setActiveOrders)
      .catch(() => setActiveOrders(0));
  }, []);

  useEffect(() => {
    refreshCounts();

    // "Restaurant Online" = the API answers. Checked now and every minute.
    function checkServer() {
      getMyProfile()
        .then(() => setApiOnline(true))
        .catch((error) => setApiOnline(error.status !== 0 && error.status < 500));
    }
    checkServer();
    const timer = setInterval(() => {
      checkServer();
      refreshCounts();
    }, 60000);
    return () => clearInterval(timer);
  }, [refreshCounts]);

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  function closeMenus() {
    setMenuOpen(false);
    setUserMenuOpen(false);
  }

  const links = [
    { to: "/admin", label: "Dashboard", icon: <DashboardIcon />, end: true },
    { to: "/admin/orders", label: "Orders", icon: <OrdersIcon />, badge: activeOrders },
    { to: "/admin/deliveries", label: "Deliveries", icon: <BikeIcon /> },
    { to: "/admin/menu", label: "Menu", icon: <MenuIcon /> },
    hasPermission(user.role, "CATEGORY_MANAGE") && {
      to: "/admin/categories",
      label: "Categories",
      icon: <CategoriesIcon />,
    },
    { to: "/admin/users", label: "Users", icon: <UsersIcon /> },
    { to: "/admin/analytics", label: "Analytics", icon: <AnalyticsIcon /> },
    { to: "/admin/settings", label: "Settings", icon: <SettingsIcon /> },
  ].filter(Boolean);

  return (
    <div className={menuOpen ? "admin-shell is-menu-open" : "admin-shell"}>
      <div className="venue-backdrop" ref={backdropRef} aria-hidden="true" />

      <aside className="admin-sidebar" id="admin-sidebar" aria-label="Admin">
        <div className="sidebar-top">
          <Link className="admin-brand" to="/admin" onClick={closeMenus}>
            <span className="admin-brand-mark">
              <UtensilsIcon size={30} />
            </span>
            <span>
              <strong>Orderly</strong>
              <small>Restaurant Management</small>
            </span>
          </Link>
          <button
            type="button"
            className="icon-button sidebar-close"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
          >
            <CloseIcon />
          </button>
        </div>

        <nav className="sidebar-nav">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} onClick={closeMenus}>
              {link.icon}
              <span>{link.label}</span>
              {link.badge > 0 && (
                <span className="nav-badge" aria-label={link.badge + " active orders"}>
                  {link.badge}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-foot">
          <div className="sidebar-user">
            <button
              type="button"
              className="sidebar-user-button"
              aria-expanded={userMenuOpen}
              aria-controls="sidebar-user-menu"
              onClick={() => setUserMenuOpen(!userMenuOpen)}
            >
              <Avatar user={user} size={42} />
              <span className="sidebar-user-text">
                <strong>{user.name}</strong>
                <small>{ROLE_LABELS[user.role]}</small>
              </span>
              <ChevronDownIcon size={18} />
            </button>
            {userMenuOpen && (
              <div className="sidebar-user-menu" id="sidebar-user-menu">
                <Link to="/profile" onClick={closeMenus}>
                  My profile
                </Link>
                <Link to="/kitchen" onClick={closeMenus}>
                  Kitchen board
                </Link>
                <Link to="/home" onClick={closeMenus}>
                  Customer view
                </Link>
              </div>
            )}
          </div>
          <button type="button" className="sidebar-logout" onClick={handleLogout}>
            <LogoutIcon />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Click outside the sidebar to close it on small screens */}
      <button type="button" className="sidebar-scrim" tabIndex={-1} aria-hidden="true" onClick={() => setMenuOpen(false)} />

      <div className="admin-main">
        <div className="admin-mobile-bar">
          <button
            type="button"
            className="icon-button"
            aria-label="Open menu"
            aria-expanded={menuOpen}
            aria-controls="admin-sidebar"
            onClick={() => setMenuOpen(true)}
          >
            <BarsIcon />
          </button>
          <span className="admin-brand-mark">
            <UtensilsIcon size={24} />
          </span>
          <strong>Orderly</strong>
        </div>

        <main className="admin-content">
          <Outlet context={{ apiOnline, activeOrders, refreshCounts }} />
        </main>
      </div>
    </div>
  );
}

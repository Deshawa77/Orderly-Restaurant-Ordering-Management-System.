import { useOutletContext } from "react-router-dom";
import { CalendarIcon } from "./AdminIcons.jsx";
import { formatLongDate } from "../../utils/format.js";
import NotificationBell from "../common/NotificationBell.jsx";

// Page title on the left; server status and today's date on the right.
// AdminLayout passes `apiOnline` down through the router's Outlet context.
export default function AdminHeader({ title, subtitle }) {
  const { apiOnline } = useOutletContext();

  let statusText = "Checking…";
  if (apiOnline === true) statusText = "Restaurant Online";
  if (apiOnline === false) statusText = "Server offline";

  return (
    <header className="admin-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="admin-header-meta">
        <span className={"status-dot-text" + (apiOnline === false ? " is-offline" : "")} role="status">
          <span className="status-dot" aria-hidden="true" />
          {statusText}
        </span>
        <span className="header-divider" aria-hidden="true" />
        <span className="header-date">
          <CalendarIcon size={18} />
          {formatLongDate(new Date())}
        </span>
        <NotificationBell />
      </div>
    </header>
  );
}

import { NavLink } from "react-router-dom";
import { BellIcon } from "../admin/AdminIcons.jsx";
import { useResource } from "../../hooks/useResource.js";
import { getUnreadCount } from "../../services/notificationService.js";

// Link to the notifications page with the number of unread ones.
// Checked when the page opens and then every minute.
export default function NotificationBell() {
  const unread = useResource(getUnreadCount, "unread", 60000).data || 0;

  return (
    <NavLink
      className="round-button"
      to="/notifications"
      aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
      title="Notifications"
    >
      <BellIcon size={19} />
      {unread > 0 && <span className="count-badge">{unread > 99 ? "99+" : unread}</span>}
    </NavLink>
  );
}

import { useState } from "react";
import { Link } from "react-router-dom";
import AlertMessage from "../components/auth/AlertMessage.jsx";
import EmptyState from "../components/common/EmptyState.jsx";
import Pager from "../components/common/Pager.jsx";
import { BellIcon } from "../components/admin/AdminIcons.jsx";
import { useAuth } from "../hooks/useAuth.js";
import { usePageTitle } from "../hooks/usePageTitle.js";
import { useResource } from "../hooks/useResource.js";
import { getNotifications, markNotificationRead } from "../services/notificationService.js";
import { getErrorMessage } from "../utils/errorMessages.js";
import { formatTimeAgo } from "../utils/format.js";
import { hasPermission } from "../utils/permissions.js";

// Messages about the user's orders. The API doesn't create any yet, so the
// list stays empty until it does.
export default function NotificationsPage() {
  usePageTitle("Notifications");
  const { user } = useAuth();
  const canOpenOrders = hasPermission(user.role, "ORDER_VIEW_OWN");
  const [page, setPage] = useState(1);
  const [saveError, setSaveError] = useState("");
  const { data, error, loading, reload } = useResource(() => getNotifications({ page, limit: 15 }), "page" + page, 60000);

  const notifications = data?.notifications || [];
  const unread = notifications.filter((item) => !item.is_read);

  async function markRead(items) {
    setSaveError("");
    try {
      await Promise.all(items.map((item) => markNotificationRead(item._id)));
    } catch (markError) {
      setSaveError(getErrorMessage(markError));
    }
    reload();
  }

  return (
    <main className="page is-narrow">
      <header className="page-head">
        <h1 className="page-title">Notifications</h1>
        {unread.length > 0 && (
          <button type="button" className="btn-link" onClick={() => markRead(unread)}>
            Mark these as read
          </button>
        )}
      </header>

      {(error || saveError) && <AlertMessage>{saveError || getErrorMessage(error)}</AlertMessage>}
      {!data && loading && <p className="empty">Loading…</p>}
      {data && notifications.length === 0 && (
        <EmptyState icon={<BellIcon size={30} />} title="Nothing new">
          Updates about your orders will appear here.
        </EmptyState>
      )}

      <ul className="notification-list">
        {notifications.map((item) => (
          <li key={item._id} className={item.is_read ? "" : "is-unread"}>
            <div>
              <strong>{item.title}</strong>
              <p>{item.message}</p>
              <small className="muted">{formatTimeAgo(item.createdAt)}</small>
            </div>
            {canOpenOrders && (
              <Link className="btn-small" to={"/orders/" + item.order}>
                View order
              </Link>
            )}
            {!item.is_read && (
              <button type="button" className="btn-link" onClick={() => markRead([item])}>
                Mark as read
              </button>
            )}
          </li>
        ))}
      </ul>

      <Pager
        pagination={data?.pagination}
        total={data?.pagination.total_notifications}
        noun="notifications"
        disabled={loading}
        onChange={setPage}
      />
    </main>
  );
}

import { request } from "./api.js";
import { buildQuery } from "../utils/query.js";

// Routes from api/src/modules/notifications/notifications.routes.ts
// (mounted at /api/notification).

// { notifications, pagination: { total_notifications, total_pages, current_page, limit } }
// filters: { is_read ("true"/"false"), page, limit, sort_order }
export async function getNotifications(filters) {
  const data = await request("/notification" + buildQuery(filters), { auth: true });
  return data.data;
}

// GET /notification/unread-count doesn't answer yet (the API reads
// "unread-count" as an id), so the count comes from the unread list
export async function getUnreadCount() {
  const data = await getNotifications({ is_read: "false", limit: 1 });
  return data.pagination.total_notifications;
}

export async function markNotificationRead(notificationId) {
  const data = await request("/notification/" + notificationId + "/read", { method: "PATCH", auth: true });
  return data.data;
}

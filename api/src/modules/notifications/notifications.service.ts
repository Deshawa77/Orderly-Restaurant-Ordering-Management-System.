import { Notification, NotificationType } from "../../models/notifications.model.js";
import type { GetNotificationsInput } from "./notifications.validation.js";
import { CustomNotFoundError } from "../../errors/CustomNotFoundError.js";
import { no } from "zod/v4/locales";
import { notification } from "./notifications.routes.js";

export async function create_notification(
  user_id: string,
  order_id: string,
  type: NotificationType,
  title: string,
  message: string
) {
  const notification = new Notification({
    user: user_id,
    order: order_id,
    type,
    title,
    message,
    is_read: false,
    read_at: null,
  });

  await notification.save();

  return notification;
}

export async function get_notifications(
  user_id: string,
  filters: GetNotificationsInput
) {
  const { is_read, search, page, limit, sort_by, sort_order } = filters;

  const query: Record<string, any> = {
    user: user_id,
  };

  // Filter by read/unread status.
  if (is_read !== undefined) {
    query.is_read = is_read;
  }

  // Search notification titles and messages.
  if (search) {
    const escaped_search = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    query.$or = [
      { title: { $regex: escaped_search, $options: "i" } },
      { message: { $regex: escaped_search, $options: "i" } },
    ];
  }

  const skip = (page - 1) * limit;

  const sort_options = {
    [sort_by]: sort_order === "asc" ? 1 : -1,
  } as const;

  const [notifications, total_notifications] = await Promise.all([
    Notification.find(query)
      .sort(sort_options)
      .skip(skip)
      .limit(limit),

    Notification.countDocuments(query),
  ]);

  return {
    notifications,
    pagination: {
      total_notifications,
      total_pages: Math.ceil(total_notifications / limit),
      current_page: page,
      limit,
    },
  };
}


export async function get_notification_by_id(user_id: string, notification_id: string) {

  const notification = await Notification.findOne({
    _id: notification_id,
    user: user_id,
  });

  if (!notification) {
    throw new CustomNotFoundError("Notification not found");
  }

  return notification;
}

export async function mark_notification_as_read(user_id: string, notification_id: string) {
  const notification = await Notification.findOne({
    _id: notification_id,
    user: user_id,
  });

  if (!notification) {
    throw new CustomNotFoundError("Notification not found");
  }

  if (!notification.is_read) {
    notification.is_read = true;
    notification.read_at = new Date();

    await notification.save();
  }

  return notification;
}

export async function mark_all_notifications_as_read(user_id: string) {
  const result = await Notification.updateMany(
    {
      user: user_id,
      is_read: false,
    },
    {
      $set: {
        is_read: true,
        read_at: new Date(),
      },
    }
  );

  return result;
}

export async function get_unread_notification_count(user_id: string) {
  const unreadCount = await Notification.countDocuments({
    user: user_id,
    is_read: false,
  });

  return unreadCount;
}

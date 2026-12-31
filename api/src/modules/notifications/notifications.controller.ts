import { Request, Response } from "express";
import { get_notifications_schema, notification_id_schema } from "./notifications.validation.js";
import { get_notifications, get_notification_by_id, mark_notification_as_read, mark_all_notifications_as_read, get_unread_notification_count } from "./notifications.service.js";
import { ValidationError } from "../../errors/ValidationError.js";

export async function getNotifications(req: Request, res: Response) {
  const user_id = res.locals.user_id;

  const results = get_notifications_schema.safeParse(req.query);

  if (!results.success) {
    throw new ValidationError("Invalid notifications data");
  }

  const notifications = await get_notifications(user_id, results.data);

  res.status(200).json({
    success: true,
    message: "Notifications retrieved successfully",
    data: notifications,
  });
}

export async function getNotificationById(req: Request, res: Response) {
  const user_id = res.locals.user_id;

  const results = notification_id_schema.safeParse(req.params);

  if (!results.success) {
    throw new ValidationError("Invalid notifications data");
  }

  const { id } = results.data;
  const notifications = await get_notification_by_id(user_id, id);

  res.status(200).json({
    success: true,
    message: "Notifications retrieved successfully",
    data: notifications,
  });
}

export async function markNotificationAsRead(req: Request, res: Response) {
  const user_id = res.locals.user_id;

  const results = notification_id_schema.safeParse(req.params);

  if (!results.success) {
    throw new ValidationError("Invalid notifications data");
  }

  const { id } = results.data;

  const notifications = await mark_notification_as_read(user_id, id);

  res.status(200).json({
    success: true,
    message: "Notifications read successfully",
    data: notifications,
  });
}

export async function markAllNotificationsAsRead(req: Request, res: Response) {
  const user_id = res.locals.user_id;

  const notifications = await mark_all_notifications_as_read(user_id);

  res.status(200).json({
    success: true,
    message: "All notifications read successfully",
    data: notifications,
  });
}

export async function getUnreadNotificationCount(req: Request, res: Response) {
  const user_id = res.locals.user_id;

  const notifications = await get_unread_notification_count(user_id);

  res.status(200).json({
    count: notifications,
  });
}

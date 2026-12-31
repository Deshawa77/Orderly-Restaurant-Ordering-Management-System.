import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { getNotifications, getNotificationById, getUnreadNotificationCount, markNotificationAsRead, markAllNotificationsAsRead } from "./notifications.controller.js";

export const notification = Router();

notification.get("/", authenticate, authorize("NOTIFICATION_VIEW_OWN"), getNotifications);

notification.get("/:id", authenticate, authorize("NOTIFICATION_VIEW_OWN"), getNotificationById);

notification.get("/unread-count", authenticate, authorize("NOTIFICATION_VIEW_OWN"), getUnreadNotificationCount);

notification.patch("/:id/read", authenticate, authorize("NOTIFICATION_VIEW_OWN"), markNotificationAsRead);

notification.patch("/:id/read", authenticate, authorize("NOTIFICATION_VIEW_OWN"), markAllNotificationsAsRead);

import type { UserRole } from "../types/user.types.js";
import type { Permission } from "../types/permission.types.js";

export const role_permissions: Record<UserRole, Permission[]> = {
  CUSTOMER: [
    "MENU_VIEW",
    "CART_MANAGE",
    "ORDER_CREATE",
    "ORDER_VIEW_OWN",
    "ORDER_CANCEL_OWN",
    "DELIVERY_CREATE",
    "DELIVERY_VIEW_OWN",
    "NOTIFICATION_VIEW_OWN",
  ],

  ADMIN: [
    "MENU_VIEW",
    "MENU_MANAGE",
    "CATEGORY_MANAGE",
    "ORDER_VIEW_ALL",
    "ORDER_UPDATE_STATUS",
    "ORDER_MANAGE_INCOMING",
    "DELIVERY_CREATE",
    "DELIVERY_VIEW_ALL",
    "DELIVERY_ASSIGN",
    "USER_MANAGE",
    "NOTIFICATION_VIEW_OWN",
  ],

  KITCHEN_STAFF: [
    "MENU_VIEW",
    "ORDER_VIEW_ALL",
    "ORDER_UPDATE_STATUS",
    "DELIVERY_VIEW_ALL",
    "NOTIFICATION_VIEW_OWN",
  ],

  STAFF: [
    "MENU_VIEW",
    "ORDER_VIEW_ALL",
    "ORDER_MANAGE_INCOMING",
    "DELIVERY_CREATE",
    "DELIVERY_VIEW_ALL",
    "DELIVERY_ASSIGN",
    "NOTIFICATION_VIEW_OWN",
  ],

  RIDER: [
    "DELIVERY_VIEW_OWN",
    "DELIVERY_UPDATE_OWN",
    "NOTIFICATION_VIEW_OWN",
  ],
};

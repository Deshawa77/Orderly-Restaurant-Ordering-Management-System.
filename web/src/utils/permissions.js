// Copy of api/src/config/rolePermissions.ts, used only to decide what to
// SHOW (e.g. the "Manage users" link). The API still checks every request.

export const ROLES = ["CUSTOMER", "ADMIN", "KITCHEN_STAFF", "STAFF"];

export const ROLE_LABELS = {
  CUSTOMER: "Customer",
  ADMIN: "Admin",
  KITCHEN_STAFF: "Kitchen staff",
  STAFF: "Staff",
};

const ROLE_PERMISSIONS = {
  CUSTOMER: ["MENU_VIEW", "CART_MANAGE", "ORDER_CREATE", "ORDER_VIEW_OWN", "NOTIFICATION_VIEW_OWN"],
  ADMIN: [
    "MENU_VIEW",
    "MENU_MANAGE",
    "CATEGORY_MANAGE",
    "ORDER_VIEW_ALL",
    "ORDER_UPDATE_STATUS",
    "ORDER_MANAGE_INCOMING",
    "USER_MANAGE",
    "NOTIFICATION_VIEW_OWN",
  ],
  KITCHEN_STAFF: ["MENU_VIEW", "ORDER_VIEW_ALL", "ORDER_UPDATE_STATUS", "NOTIFICATION_VIEW_OWN"],
  STAFF: ["MENU_VIEW", "ORDER_VIEW_ALL", "ORDER_MANAGE_INCOMING", "NOTIFICATION_VIEW_OWN"],
};

export function hasPermission(role, permission) {
  const permissions = ROLE_PERMISSIONS[role];
  return Boolean(permissions && permissions.includes(permission));
}

// Where to land after signing in: admins go to their dashboard,
// everyone else to the normal home page
export function getHomePath(user) {
  return user && hasPermission(user.role, "USER_MANAGE") ? "/admin" : "/home";
}

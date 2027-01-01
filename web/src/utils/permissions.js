// Copy of api/src/config/rolePermissions.ts, used only to decide what to
// SHOW (e.g. the "Admin" link). The API still checks every request.

export const ROLES = ["CUSTOMER", "ADMIN", "KITCHEN_STAFF", "STAFF", "RIDER"];

export const ROLE_LABELS = {
  CUSTOMER: "Customer",
  ADMIN: "Admin",
  KITCHEN_STAFF: "Kitchen staff",
  STAFF: "Staff",
  RIDER: "Rider",
};

const ROLE_PERMISSIONS = {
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
  RIDER: ["DELIVERY_VIEW_OWN", "DELIVERY_UPDATE_OWN", "NOTIFICATION_VIEW_OWN"],
};

export function hasPermission(role, permission) {
  const permissions = ROLE_PERMISSIONS[role];
  return Boolean(permissions && permissions.includes(permission));
}

const HOME_PATHS = {
  ADMIN: "/admin",
  KITCHEN_STAFF: "/kitchen",
  STAFF: "/kitchen",
  RIDER: "/rider",
};

// Where to land after signing in: each role starts on its own work page,
// customers start on the shop's home page
export function getHomePath(user) {
  return (user && HOME_PATHS[user.role]) || "/home";
}

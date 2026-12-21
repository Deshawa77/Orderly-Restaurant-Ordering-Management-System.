// What an admin can do, one entry per area of rolePermissions.ts.
// source: "api"    - works with the real API now
//         "sample" - the page works, but on sample data until the API has
//                    these endpoints (see src/config.js)
//         "none"   - nothing to show yet
export const ADMIN_FEATURES = [
  {
    title: "Users",
    permissions: ["USER_MANAGE"],
    description: "Find accounts, change roles, deactivate or delete users.",
    path: "/admin/users",
    source: "api",
    endpoints: "/api/users",
  },
  {
    title: "Menu categories",
    permissions: ["CATEGORY_MANAGE"],
    description: "Create, browse and delete menu categories.",
    path: "/admin/categories",
    source: "api",
    endpoints: "/api/categories (backend/api branch)",
  },
  {
    title: "Menu items",
    permissions: ["MENU_VIEW", "MENU_MANAGE"],
    description: "Add dishes, prices and availability.",
    path: "/admin/menu",
    source: "sample",
    endpoints: "/api/menu-items",
  },
  {
    title: "Orders",
    permissions: ["ORDER_VIEW_ALL", "ORDER_UPDATE_STATUS", "ORDER_MANAGE_INCOMING"],
    description: "See every order, accept new ones and update their status.",
    path: "/admin/orders",
    source: "sample",
    endpoints: "/api/orders, /api/orders/summary, /api/orders/sales",
  },
  {
    title: "Notifications",
    permissions: ["NOTIFICATION_VIEW_OWN"],
    description: "Alerts about new orders and account changes.",
    path: null,
    source: "none",
    endpoints: "not designed yet",
  },
];

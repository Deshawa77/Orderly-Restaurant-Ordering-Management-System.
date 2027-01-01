// What an admin can do, one entry per area of rolePermissions.ts
export const ADMIN_FEATURES = [
  {
    title: "Orders",
    permissions: ["ORDER_VIEW_ALL", "ORDER_UPDATE_STATUS"],
    description: "See every order and move it from new to finished.",
    path: "/admin/orders",
    endpoints: "/api/orders",
  },
  {
    title: "Deliveries",
    permissions: ["DELIVERY_VIEW_ALL", "DELIVERY_ASSIGN"],
    description: "Follow riders on the live map and assign new deliveries.",
    path: "/admin/deliveries",
    endpoints: "/api/delivery, /api/socket.io",
  },
  {
    title: "Menu",
    permissions: ["MENU_VIEW", "MENU_MANAGE"],
    description: "Add and edit dishes, prices and availability.",
    path: "/admin/menu",
    endpoints: "/api/menu",
  },
  {
    title: "Categories",
    permissions: ["CATEGORY_MANAGE"],
    description: "Group the dishes on the menu.",
    path: "/admin/categories",
    endpoints: "/api/categories",
  },
  {
    title: "Users",
    permissions: ["USER_MANAGE"],
    description: "Find accounts, change roles (including riders), or deactivate them.",
    path: "/admin/users",
    endpoints: "/api/users",
  },
  {
    title: "Notifications",
    permissions: ["NOTIFICATION_VIEW_OWN"],
    description: "Messages about orders.",
    path: "/notifications",
    endpoints: "/api/notification",
  },
];

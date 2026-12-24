export const ROUTES = {
  // Public auth routes
  LOGIN: "/login",
  SIGNUP: "/signup",
  SIGNUP_ADMIN: "/signup/admin",
  PENDING_APPROVAL: "/pending-approval",
  FORGOT_PASSWORD: "/forgot-password",
  RESET_PASSWORD: "/reset-password",
  ACTIVATE_ACCOUNT: "/activate-account",
  CHANGE_PASSWORD: "/change-password",

  // Admin portal routes
  ADMIN_DASHBOARD: "/admin/dashboard",
  ADMIN_INVENTORY: "/admin/inventory",
  ADMIN_INVENTORY_DETAIL: "/admin/inventory/:id",
  ADMIN_SHOPS: "/admin/shops",
  ADMIN_SHOPS_CREATE: "/admin/shops/create",
  ADMIN_SHOPS_DETAIL: "/admin/shops/:id",
  ADMIN_DELIVERY_PERSONNEL: "/admin/delivery-personnel",
  ADMIN_DELIVERY_PERSONNEL_PENDING: "/admin/delivery-personnel/pending",
  ADMIN_DELIVERY_PERSONNEL_DETAIL: "/admin/delivery-personnel/:id",
  ADMIN_DELIVERIES: "/admin/deliveries",
  ADMIN_DELIVERIES_CREATE: "/admin/deliveries/create",
  ADMIN_DELIVERIES_DETAIL: "/admin/deliveries/:id",
  ADMIN_RECONCILIATIONS: "/admin/reconciliations",
  ADMIN_PAYMENTS: "/admin/payments",
  ADMIN_RETURNS: "/admin/returns",
  ADMIN_REPORTS: "/admin/reports",
  ADMIN_NOTIFICATIONS: "/admin/notifications",
  ADMIN_AUDIT_LOGS: "/admin/audit-logs",
  ADMIN_SETTINGS: "/admin/settings",
  ADMIN_PROFILE: "/admin/profile",

  // Delivery personnel portal routes
  DELIVERY_DASHBOARD: "/delivery/dashboard",
  DELIVERY_ASSIGNMENTS: "/delivery/assignments",
  DELIVERY_ACTIVE: "/delivery/active",
  DELIVERY_DETAIL: "/delivery/deliveries/:id",
  DELIVERY_RECONCILIATION: "/delivery/deliveries/:id/reconciliation",
  DELIVERY_RETURN: "/delivery/deliveries/:id/return",
  DELIVERY_PAYMENT: "/delivery/payment/:id",
  DELIVERY_HISTORY: "/delivery/history",
  DELIVERY_NOTIFICATIONS: "/delivery/notifications",
  DELIVERY_PROFILE: "/delivery/profile",

  // Shopkeeper portal routes
  SHOP_DASHBOARD: "/shop/dashboard",
  SHOP_PROFILE: "/shop/profile",
};

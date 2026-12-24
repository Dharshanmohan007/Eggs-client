import { ROUTES } from "../constants/routes.js";

export const ROLES = {
  SUPER_ADMIN: "SUPER_ADMIN",
  ADMIN: "ADMIN",
  DELIVERY_PERSONNEL: "DELIVERY_PERSONNEL",
  SHOPKEEPER: "SHOPKEEPER",
};

export const ADMIN_ROLES = [ROLES.SUPER_ADMIN, ROLES.ADMIN];

export const getDashboardRouteForRole = (role) => {
  if (role === ROLES.SUPER_ADMIN || role === ROLES.ADMIN) {
    return ROUTES.ADMIN_DASHBOARD;
  }
  if (role === ROLES.DELIVERY_PERSONNEL) {
    return ROUTES.DELIVERY_DASHBOARD;
  }
  if (role === ROLES.SHOPKEEPER) {
    return ROUTES.SHOP_DASHBOARD;
  }
  return ROUTES.LOGIN;
};

export const validatePasswordStrength = (password = "") => {
  if (password.length < 8) {
    return "Password must be at least 8 characters.";
  }
  if (!/[A-Z]/.test(password)) {
    return "Password must include at least one uppercase letter.";
  }
  if (!/[a-z]/.test(password)) {
    return "Password must include at least one lowercase letter.";
  }
  if (!/[0-9]/.test(password)) {
    return "Password must include at least one digit.";
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return "Password must include at least one special character.";
  }
  return "";
};

export const extractFieldErrors = (details) => {
  if (!Array.isArray(details)) return {};
  return details.reduce((acc, item) => {
    if (item?.field && item?.message && !acc[item.field]) {
      acc[item.field] = item.message;
    }
    return acc;
  }, {});
};

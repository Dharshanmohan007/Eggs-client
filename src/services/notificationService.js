import apiClient from "../lib/apiClient.js";

export const notificationService = {
  async listNotifications(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, val]) => val !== undefined && val !== null && val !== ""
      )
    );
    const response = await apiClient.get("/notifications", {
      params: cleanParams,
    });
    return {
      notifications: response.data?.data || [],
      unreadCount: response.data?.meta?.unreadCount || 0,
      pagination: response.data?.meta?.pagination || {
        page: 1,
        limit: 20,
        totalItems: 0,
        totalPages: 1,
      },
    };
  },

  async markAsRead(id) {
    const response = await apiClient.patch(`/notifications/${id}/read`);
    return response.data?.data?.notification || null;
  },

  async markAllAsRead() {
    const response = await apiClient.patch("/notifications/read-all");
    return response.data?.data || { modifiedCount: 0 };
  },
};

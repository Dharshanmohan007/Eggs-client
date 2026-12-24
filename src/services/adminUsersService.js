import apiClient from "../lib/apiClient.js";

export const adminUsersService = {
  async listUsers(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, val]) => val !== undefined && val !== null && val !== ""
      )
    );
    const response = await apiClient.get("/admin/users", { params: cleanParams });
    return {
      users: response.data?.data || [],
      pagination: response.data?.meta?.pagination || {
        page: 1,
        limit: 20,
        totalItems: 0,
        totalPages: 1,
      },
    };
  },

  async getUserById(id) {
    const response = await apiClient.get(`/admin/users/${id}`);
    return response.data?.data || null;
  },

  async createUser(payload) {
    const response = await apiClient.post("/admin/users", payload);
    return response.data?.data?.user || null;
  },

  async approveUser(id) {
    const response = await apiClient.patch(`/admin/users/${id}/approve`);
    return response.data?.data?.user || null;
  },

  async rejectUser(id, reason) {
    const response = await apiClient.patch(`/admin/users/${id}/reject`, {
      reason,
    });
    return response.data?.data?.user || null;
  },

  async suspendUser(id, reason) {
    const response = await apiClient.patch(`/admin/users/${id}/suspend`, {
      reason,
    });
    return response.data?.data?.user || null;
  },

  async reactivateUser(id, reason = "") {
    const response = await apiClient.patch(`/admin/users/${id}/reactivate`, {
      reason,
    });
    return response.data?.data?.user || null;
  },
};

import apiClient from "../lib/apiClient.js";

export const authService = {
  async login(payload) {
    const response = await apiClient.post("/auth/login", payload);
    return response.data?.data?.user || null;
  },

  async signupDelivery(payload) {
    const response = await apiClient.post("/auth/signup/delivery", payload);
    return {
      message: response.data?.message,
      user: response.data?.data?.user || null,
    };
  },

  async signupAdmin(payload) {
    const response = await apiClient.post("/auth/signup/admin", payload);
    return {
      message: response.data?.message,
      user: response.data?.data?.user || null,
    };
  },

  async createAdminInvitation(payload) {
    const response = await apiClient.post("/auth/invitations/admin", payload);
    return response.data?.data?.invitation || null;
  },

  async getCurrentUser() {
    const response = await apiClient.get("/auth/me");
    return response.data?.data?.user || null;
  },

  async logout() {
    await apiClient.post("/auth/logout");
  },

  async changePassword(payload) {
    const response = await apiClient.post("/auth/change-password", payload);
    return response.data?.data?.user || null;
  },

  async forgotPassword(payload) {
    const response = await apiClient.post("/auth/forgot-password", payload);
    return response.data?.message;
  },

  async resetPassword(payload) {
    const response = await apiClient.post("/auth/reset-password", payload);
    return response.data?.message;
  },
};

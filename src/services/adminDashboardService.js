import apiClient from "../lib/apiClient.js";

export const adminDashboardService = {
  async getMetrics() {
    const response = await apiClient.get("/admin/dashboard");
    return response.data?.data || null;
  },
};

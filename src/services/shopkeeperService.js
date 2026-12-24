import apiClient from "../lib/apiClient.js";

const cleanParams = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(
      ([, val]) => val !== undefined && val !== null && val !== ""
    )
  );

export const shopkeeperService = {
  async getDashboard(params = {}) {
    const response = await apiClient.get("/shopkeeper/dashboard", {
      params: cleanParams(params),
    });
    return {
      ...response.data?.data,
      pagination: response.data?.meta?.pagination || {
        page: 1,
        totalPages: 1,
        totalItems: 0,
      },
    };
  },

  async getProfile() {
    const response = await apiClient.get("/shopkeeper/profile");
    return response.data?.data || null;
  },
};

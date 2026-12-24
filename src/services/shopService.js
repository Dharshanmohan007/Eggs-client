import apiClient from "../lib/apiClient.js";

export const shopService = {
  async listShops(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, val]) => val !== undefined && val !== null && val !== ""
      )
    );
    const response = await apiClient.get("/shops", { params: cleanParams });
    return {
      shops: response.data?.data || [],
      pagination: response.data?.meta?.pagination || {
        page: 1,
        limit: 20,
        totalItems: 0,
        totalPages: 1,
      },
    };
  },

  async createShop(payload) {
    const response = await apiClient.post("/shops", payload);
    return response.data?.data?.shop || null;
  },

  async getShopById(id) {
    const response = await apiClient.get(`/shops/${id}`);
    return response.data?.data || null;
  },

  async updateShop(id, payload) {
    const response = await apiClient.patch(`/shops/${id}`, payload);
    return response.data?.data?.shop || null;
  },

  async updateShopStatus(id, status, reason = "") {
    const response = await apiClient.patch(`/shops/${id}/status`, {
      status,
      reason: reason || null,
    });
    return response.data?.data?.shop || null;
  },

  async provisionShopkeeper(shopId, payload) {
    const response = await apiClient.post(
      `/shops/${shopId}/shopkeeper`,
      payload
    );
    return response.data?.data || null;
  },

  async reissueShopkeeperActivation(shopId) {
    const response = await apiClient.post(
      `/shops/${shopId}/shopkeeper/reissue-activation`
    );
    return response.data?.data || null;
  },

  async unlinkShopkeeper(shopId, reason) {
    const response = await apiClient.post(
      `/shops/${shopId}/shopkeeper/unlink`,
      { reason }
    );
    return response.data?.data || null;
  },
};

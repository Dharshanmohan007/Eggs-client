import apiClient from "../lib/apiClient.js";

export const inventoryService = {
  async listItems(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, val]) => val !== undefined && val !== null && val !== ""
      )
    );
    const response = await apiClient.get("/inventory", { params: cleanParams });
    return {
      items: response.data?.data || [],
      pagination: response.data?.meta?.pagination || {
        page: 1,
        limit: 20,
        totalItems: 0,
        totalPages: 1,
      },
    };
  },

  async createItem(payload) {
    const response = await apiClient.post("/inventory", payload);
    return response.data?.data?.item || null;
  },

  async getItemById(id) {
    const response = await apiClient.get(`/inventory/${id}`);
    return response.data?.data?.item || null;
  },

  async updateMetadata(id, payload) {
    const response = await apiClient.patch(`/inventory/${id}`, payload);
    return response.data?.data?.item || null;
  },

  async stockIn(id, payload) {
    const response = await apiClient.post(`/inventory/${id}/stock-in`, payload);
    return response.data?.data || null;
  },

  async adjustStock(id, payload) {
    const response = await apiClient.post(`/inventory/${id}/adjust`, payload);
    return response.data?.data || null;
  },

  async listMovements(id, params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, val]) => val !== undefined && val !== null && val !== ""
      )
    );
    const response = await apiClient.get(`/inventory/${id}/movements`, {
      params: cleanParams,
    });
    return {
      movements: response.data?.data || [],
      pagination: response.data?.meta?.pagination || {
        page: 1,
        limit: 20,
        totalItems: 0,
        totalPages: 1,
      },
    };
  },
};

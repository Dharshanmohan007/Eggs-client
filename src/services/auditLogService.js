import apiClient from "../lib/apiClient.js";

export const auditLogService = {
  async listAuditLogs(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, val]) => val !== undefined && val !== null && val !== ""
      )
    );
    const response = await apiClient.get("/admin/audit-logs", {
      params: cleanParams,
    });
    return {
      logs: response.data?.data || [],
      pagination: response.data?.meta?.pagination || {
        page: 1,
        limit: 25,
        totalItems: 0,
        totalPages: 1,
      },
    };
  },
};

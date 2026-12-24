import apiClient from "../lib/apiClient.js";

const cleanParams = (params = {}) => {
  const out = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      out[key] = value;
    }
  }
  return out;
};

export const reportService = {
  async getDashboardAnalytics(params = {}) {
    const res = await apiClient.get("/reports/dashboard", {
      params: cleanParams(params),
    });
    return res.data.data;
  },

  async getDeliveriesReport(params = {}) {
    const res = await apiClient.get("/reports/deliveries", {
      params: cleanParams(params),
    });
    return {
      ...res.data.data,
      pagination: res.data.meta?.pagination || {
        page: 1,
        totalPages: 1,
        totalItems: 0,
      },
    };
  },

  async getSalesReport(params = {}) {
    const res = await apiClient.get("/reports/sales", {
      params: cleanParams(params),
    });
    return res.data.data;
  },

  async getPaymentsReport(params = {}) {
    const res = await apiClient.get("/reports/payments", {
      params: cleanParams(params),
    });
    return {
      ...res.data.data,
      pagination: res.data.meta?.pagination || {
        page: 1,
        totalPages: 1,
        totalItems: 0,
      },
    };
  },

  async getReceivablesReport(params = {}) {
    const res = await apiClient.get("/reports/receivables", {
      params: cleanParams(params),
    });
    return {
      ...res.data.data,
      pagination: res.data.meta?.pagination || {
        page: 1,
        totalPages: 1,
        totalItems: 0,
      },
    };
  },

  async getPaymentReconciliationReport(params = {}) {
    const res = await apiClient.get("/reports/payment-reconciliation", {
      params: cleanParams(params),
    });
    return {
      ...res.data.data,
      pagination: res.data.meta?.pagination || {
        page: 1,
        totalPages: 1,
        totalItems: 0,
      },
    };
  },

  async getInventoryReport(params = {}) {
    const res = await apiClient.get("/reports/inventory", {
      params: cleanParams(params),
    });
    return {
      ...res.data.data,
      pagination: res.data.meta?.pagination || {
        page: 1,
        totalPages: 1,
        totalItems: 0,
      },
    };
  },

  async getInventoryMovementsReport(params = {}) {
    const res = await apiClient.get("/reports/inventory-movements", {
      params: cleanParams(params),
    });
    return {
      ...res.data.data,
      pagination: res.data.meta?.pagination || {
        page: 1,
        totalPages: 1,
        totalItems: 0,
      },
    };
  },

  async getReturnsDiscrepancyReport(params = {}) {
    const res = await apiClient.get("/reports/returns", {
      params: cleanParams(params),
    });
    return {
      ...res.data.data,
      pagination: res.data.meta?.pagination || {
        page: 1,
        totalPages: 1,
        totalItems: 0,
      },
    };
  },

  async getShopPerformanceReport(params = {}) {
    const res = await apiClient.get("/reports/shops", {
      params: cleanParams(params),
    });
    return {
      ...res.data.data,
      pagination: res.data.meta?.pagination || {
        page: 1,
        totalPages: 1,
        totalItems: 0,
      },
    };
  },

  async getPersonnelPerformanceReport(params = {}) {
    const res = await apiClient.get("/reports/delivery-personnel", {
      params: cleanParams(params),
    });
    return {
      ...res.data.data,
      pagination: res.data.meta?.pagination || {
        page: 1,
        totalPages: 1,
        totalItems: 0,
      },
    };
  },

  async exportReport(reportType, format = "csv", params = {}) {
    const res = await apiClient.get(`/reports/export/${reportType}`, {
      params: cleanParams({ ...params, format }),
      responseType: "blob",
      timeout: 45000,
    });

    const disposition = res.headers?.["content-disposition"] || "";
    const match = /filename="([^"]+)"/i.exec(disposition);
    const filename = match?.[1] || `${reportType}-report.${format}`;

    const blob = new Blob([res.data], {
      type:
        res.headers?.["content-type"] ||
        (format === "xlsx"
          ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          : "text/csv;charset=utf-8"),
    });

    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);

    return { filename, sizeBytes: blob.size };
  },
};

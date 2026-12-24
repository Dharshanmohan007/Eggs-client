import apiClient from "../lib/apiClient.js";

const compactParams = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(
      ([, val]) => val !== undefined && val !== null && val !== ""
    )
  );

export const deliveryService = {
  async listDeliveries(params = {}) {
    const response = await apiClient.get("/deliveries", {
      params: compactParams(params),
    });
    return {
      deliveries: response.data?.data || [],
      pagination: response.data?.meta?.pagination || {
        page: 1,
        limit: 20,
        totalItems: 0,
        totalPages: 1,
      },
    };
  },

  async listMyDeliveries(params = {}) {
    const response = await apiClient.get("/deliveries/my", {
      params: compactParams(params),
    });
    return {
      deliveries: response.data?.data || [],
      pagination: response.data?.meta?.pagination || {
        page: 1,
        limit: 20,
        totalItems: 0,
        totalPages: 1,
      },
    };
  },

  async listAvailablePersonnel(params = {}) {
    const response = await apiClient.get("/deliveries/available-personnel", {
      params: compactParams(params),
    });
    return {
      users: response.data?.data || [],
      pagination: response.data?.meta?.pagination || {
        page: 1,
        limit: 50,
        totalItems: 0,
        totalPages: 1,
      },
    };
  },

  async getDeliveryById(id) {
    const response = await apiClient.get(`/deliveries/${id}`);
    return response.data?.data?.delivery || null;
  },

  async createDelivery(payload, idempotencyKey = null) {
    const config = idempotencyKey
      ? { headers: { "Idempotency-Key": idempotencyKey } }
      : undefined;
    const response = await apiClient.post("/deliveries", payload, config);
    return response.data?.data?.delivery || null;
  },

  async acceptAssignment(id) {
    const response = await apiClient.post(`/deliveries/${id}/accept`);
    return response.data?.data?.delivery || null;
  },

  async rejectAssignment(id, reason) {
    const response = await apiClient.post(`/deliveries/${id}/reject`, {
      reason,
    });
    return response.data?.data?.delivery || null;
  },

  async reassignDelivery(id, payload) {
    const response = await apiClient.post(`/deliveries/${id}/reassign`, payload);
    return response.data?.data?.delivery || null;
  },

  async cancelDelivery(id, reason) {
    const response = await apiClient.post(`/deliveries/${id}/cancel`, {
      reason,
    });
    return response.data?.data?.delivery || null;
  },

  async dispatchDelivery(id, dispatchNotes = "", idempotencyKey = null) {
    const config = idempotencyKey
      ? { headers: { "Idempotency-Key": idempotencyKey } }
      : undefined;
    const response = await apiClient.post(
      `/deliveries/${id}/dispatch`,
      { dispatchNotes },
      config
    );
    return response.data?.data?.delivery || null;
  },

  async startJourney(id, idempotencyKey = null) {
    const config = idempotencyKey
      ? { headers: { "Idempotency-Key": idempotencyKey } }
      : undefined;
    const response = await apiClient.post(`/deliveries/${id}/start`, {}, config);
    return response.data?.data?.delivery || null;
  },

  async reachedShop(id, idempotencyKey = null) {
    const config = idempotencyKey
      ? { headers: { "Idempotency-Key": idempotencyKey } }
      : undefined;
    const response = await apiClient.post(
      `/deliveries/${id}/reached-shop`,
      {},
      config
    );
    return response.data?.data?.delivery || null;
  },

  async listReconciliations(params = {}) {
    const response = await apiClient.get("/deliveries/reconciliations", {
      params: compactParams(params),
    });
    return {
      reconciliations: response.data?.data || [],
      pagination: response.data?.meta?.pagination || {
        page: 1,
        limit: 20,
        totalItems: 0,
        totalPages: 1,
      },
    };
  },

  async getDeliveryReconciliation(deliveryId) {
    const response = await apiClient.get(
      `/deliveries/${deliveryId}/reconciliation`
    );
    return response.data?.data || null;
  },

  async submitReconciliation(deliveryId, payload, idempotencyKey = null) {
    const config = idempotencyKey
      ? { headers: { "Idempotency-Key": idempotencyKey } }
      : undefined;
    const response = await apiClient.post(
      `/deliveries/${deliveryId}/reconciliation`,
      payload,
      config
    );
    return response.data?.data || null;
  },

  async resubmitReconciliation(deliveryId, payload, idempotencyKey = null) {
    const config = idempotencyKey
      ? { headers: { "Idempotency-Key": idempotencyKey } }
      : undefined;
    const response = await apiClient.post(
      `/deliveries/${deliveryId}/reconciliation/resubmit`,
      payload,
      config
    );
    return response.data?.data || null;
  },

  async approveReconciliation(deliveryId, notes = "", idempotencyKey = null) {
    const config = idempotencyKey
      ? { headers: { "Idempotency-Key": idempotencyKey } }
      : undefined;
    const response = await apiClient.post(
      `/deliveries/${deliveryId}/reconciliation/approve`,
      { notes },
      config
    );
    return response.data?.data || null;
  },

  async returnReconciliationForCorrection(
    deliveryId,
    reason,
    idempotencyKey = null
  ) {
    const config = idempotencyKey
      ? { headers: { "Idempotency-Key": idempotencyKey } }
      : undefined;
    const response = await apiClient.post(
      `/deliveries/${deliveryId}/reconciliation/return-for-correction`,
      { reason },
      config
    );
    return response.data?.data || null;
  },

  async rejectReconciliation(deliveryId, reason, idempotencyKey = null) {
    const config = idempotencyKey
      ? { headers: { "Idempotency-Key": idempotencyKey } }
      : undefined;
    const response = await apiClient.post(
      `/deliveries/${deliveryId}/reconciliation/reject`,
      { reason },
      config
    );
    return response.data?.data || null;
  },

  async expireSingleDelivery(id) {
    const response = await apiClient.post(`/deliveries/${id}/expire`);
    return response.data?.data?.delivery || null;
  },

  async expireOverdueDeliveries() {
    const response = await apiClient.post("/deliveries/expire-overdue");
    return response.data?.data || { processedCount: 0, expiredDeliveries: [] };
  },

  async listPayments(params = {}) {
    const response = await apiClient.get("/deliveries/payments", {
      params: compactParams(params),
    });
    return {
      payments: response.data?.data || [],
      pagination: response.data?.meta?.pagination || {
        page: 1,
        limit: 20,
        totalItems: 0,
        totalPages: 1,
      },
    };
  },

  async getDeliveryPaymentsOverview(deliveryId) {
    const response = await apiClient.get(`/deliveries/${deliveryId}/payments`);
    return response.data?.data || null;
  },

  async getPaymentDetail(paymentId) {
    const response = await apiClient.get(`/deliveries/payments/${paymentId}`);
    return response.data?.data || null;
  },

  async submitDeliveryPayment(
    deliveryId,
    payloadOrFormData,
    idempotencyKey = null,
    onUploadProgress = null
  ) {
    const config = {
      ...(idempotencyKey
        ? { headers: { "Idempotency-Key": idempotencyKey } }
        : {}),
      ...(typeof onUploadProgress === "function" ? { onUploadProgress } : {}),
    };
    const response = await apiClient.post(
      `/deliveries/${deliveryId}/payments`,
      payloadOrFormData,
      config
    );
    return response.data?.data || null;
  },

  async verifyPayment(paymentId, notes = "", idempotencyKey = null) {
    const config = idempotencyKey
      ? { headers: { "Idempotency-Key": idempotencyKey } }
      : undefined;
    const response = await apiClient.post(
      `/deliveries/payments/${paymentId}/verify`,
      { notes },
      config
    );
    return response.data?.data || null;
  },

  async rejectPayment(paymentId, reason, idempotencyKey = null) {
    const config = idempotencyKey
      ? { headers: { "Idempotency-Key": idempotencyKey } }
      : undefined;
    const response = await apiClient.post(
      `/deliveries/payments/${paymentId}/reject`,
      { reason },
      config
    );
    return response.data?.data || null;
  },

  async listWarehouseReturns(params = {}) {
    const response = await apiClient.get("/deliveries/returns", {
      params: compactParams(params),
    });
    return {
      returns: response.data?.data || [],
      pagination: response.data?.meta?.pagination || {
        page: 1,
        limit: 20,
        totalItems: 0,
        totalPages: 1,
      },
    };
  },

  async getDeliveryReturnOverview(deliveryId) {
    const response = await apiClient.get(`/deliveries/${deliveryId}/return`);
    return response.data?.data || null;
  },

  async submitWarehouseReturn(deliveryId, payload, idempotencyKey = null) {
    const config = idempotencyKey
      ? { headers: { "Idempotency-Key": idempotencyKey } }
      : undefined;
    const response = await apiClient.post(
      `/deliveries/${deliveryId}/return`,
      payload,
      config
    );
    return response.data?.data || null;
  },

  async resubmitWarehouseReturn(deliveryId, payload, idempotencyKey = null) {
    const config = idempotencyKey
      ? { headers: { "Idempotency-Key": idempotencyKey } }
      : undefined;
    const response = await apiClient.post(
      `/deliveries/${deliveryId}/return/resubmit`,
      payload,
      config
    );
    return response.data?.data || null;
  },

  async returnWarehouseForCorrection(
    deliveryId,
    reason,
    idempotencyKey = null
  ) {
    const config = idempotencyKey
      ? { headers: { "Idempotency-Key": idempotencyKey } }
      : undefined;
    const response = await apiClient.post(
      `/deliveries/${deliveryId}/return/return-for-correction`,
      { reason },
      config
    );
    return response.data?.data || null;
  },

  async inspectWarehouseReturn(deliveryId, payload, idempotencyKey = null) {
    const config = idempotencyKey
      ? { headers: { "Idempotency-Key": idempotencyKey } }
      : undefined;
    const response = await apiClient.post(
      `/deliveries/${deliveryId}/return/inspect`,
      payload,
      config
    );
    return response.data?.data || null;
  },

  async closeDelivery(deliveryId, payload = {}, idempotencyKey = null) {
    const config = idempotencyKey
      ? { headers: { "Idempotency-Key": idempotencyKey } }
      : undefined;
    const response = await apiClient.post(
      `/deliveries/${deliveryId}/close`,
      payload,
      config
    );
    return response.data?.data || null;
  },

  async getProfile() {
    const response = await apiClient.get("/delivery/profile");
    return response.data?.data?.user || null;
  },
};

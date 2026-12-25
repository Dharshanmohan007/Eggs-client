import axios from "axios";

/**
 * Normalizes a configured backend URL so requests always target the `/api` mount path without double slashes.
 */
export const normalizeApiBaseUrl = (value) => {
  const trimmed = String(value || "")
    .trim()
    .replace(/\/+$/, "");

  if (!trimmed) {
    return "http://localhost:5000/api";
  }

  return trimmed.endsWith("/api") ? trimmed : `${trimmed}/api`;
};

export const API_BASE_URL = normalizeApiBaseUrl(
  import.meta.env.VITE_API_BASE_URL
);

const AUTH_NO_REFRESH_PATHS = [
  "/auth/login",
  "/auth/refresh",
  "/auth/logout",
  "/auth/csrf",
  "/auth/signup/admin",
  "/auth/forgot-password",
  "/auth/reset-password",
];

const UNSAFE_METHODS = new Set(["post", "put", "patch", "delete"]);

let activeRefreshPromise = null;
let activeCsrfPromise = null;
let csrfTokenMemory = null;
let onUnauthorizedCallback = null;

export const registerAuthFailureHandler = (handler) => {
  onUnauthorizedCallback = handler;
};

export const normalizeApiError = (error) => {
  if (!error) {
    return {
      status: 0,
      code: "UNKNOWN_ERROR",
      message: "An unexpected error occurred.",
      details: null,
      isNetworkError: false,
      requestId: null,
    };
  }

  if (error.response) {
    const { status, data } = error.response;
    return {
      status,
      code: data?.error?.code || "API_ERROR",
      message: data?.message || "The request could not be completed.",
      details: data?.error?.details || null,
      isNetworkError: false,
      requestId: data?.requestId || null,
    };
  }

  if (error.request) {
    return {
      status: 0,
      code: "NETWORK_ERROR",
      message:
        "Unable to reach the server. Please check your connection and try again.",
      details: null,
      isNetworkError: true,
      requestId: null,
    };
  }

  return {
    status: 0,
    code: "REQUEST_SETUP_ERROR",
    message: error.message || "Failed to prepare request.",
    details: null,
    isNetworkError: false,
    requestId: null,
  };
};

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

const ensureCsrfToken = async () => {
  if (csrfTokenMemory) return csrfTokenMemory;

  if (!activeCsrfPromise) {
    activeCsrfPromise = apiClient
      .get("/auth/csrf", { _skipCsrfFetch: true })
      .then((res) => {
        const token =
          res.headers?.["x-csrf-token"] || res.data?.data?.csrfToken || null;
        if (token) {
          csrfTokenMemory = token;
        }
        return csrfTokenMemory;
      })
      .finally(() => {
        activeCsrfPromise = null;
      });
  }

  return activeCsrfPromise;
};

apiClient.interceptors.request.use(async (config) => {
  const method = String(config.method || "get").toLowerCase();

  if (config.data instanceof FormData && config.headers) {
    delete config.headers["Content-Type"];
  }

  if (UNSAFE_METHODS.has(method) && !config._skipCsrfFetch) {
    const token = await ensureCsrfToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers["X-CSRF-Token"] = token;
    }
  }

  return config;
});

const shouldAttemptRefresh = (config, status) => {
  if (status !== 401 || !config || config._retry || config._skipAuthRefresh) {
    return false;
  }

  const requestUrl = String(config.url || "");
  return !AUTH_NO_REFRESH_PATHS.some((path) => requestUrl.includes(path));
};

apiClient.interceptors.response.use(
  (response) => {
    const headerToken = response?.headers?.["x-csrf-token"];
    if (headerToken) {
      csrfTokenMemory = headerToken;
    }
    if (
      String(response?.config?.url || "").includes("/auth/logout") ||
      String(response?.config?.url || "").includes("/auth/reset-password") ||
      String(response?.config?.url || "").includes("/auth/activate-account")
    ) {
      csrfTokenMemory = null;
    }
    return response;
  },
  async (error) => {
    const headerToken = error?.response?.headers?.["x-csrf-token"];
    if (headerToken) {
      csrfTokenMemory = headerToken;
    }

    const originalConfig = error?.config;
    const status = error?.response?.status;

    if (shouldAttemptRefresh(originalConfig, status)) {
      originalConfig._retry = true;

      try {
        if (!activeRefreshPromise) {
          activeRefreshPromise = apiClient
            .post("/auth/refresh", null, { _skipAuthRefresh: true })
            .finally(() => {
              activeRefreshPromise = null;
            });
        }

        await activeRefreshPromise;
        return apiClient(originalConfig);
      } catch (refreshError) {
        csrfTokenMemory = null;
        onUnauthorizedCallback?.();
        return Promise.reject(
          refreshError?.status !== undefined
            ? refreshError
            : normalizeApiError(refreshError)
        );
      }
    }

    return Promise.reject(normalizeApiError(error));
  }
);

export default apiClient;

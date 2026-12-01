import axios from "axios";
import { API_BASE_URL } from "./BaseUrl";
import { logger } from "../utils/logger";

/**
 * Pre-configured Axios instance with automatic JWT Authorization header injection,
 * request/response telemetry, and centralized error logging.
 */
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 25000,
  headers: {
    "Content-Type": "application/json",
  },
});

const RETRYABLE_METHODS = new Set(["get", "head", "options"]);
const RETRYABLE_POST_PATHS = ["/auth/login", "/admin/auth/login"];

function isRetryableNetworkFailure(error) {
  const status = error?.response?.status;
  const code = error?.code;
  const method = (error?.config?.method || "get").toLowerCase();
  const url = String(error?.config?.url || "");
  const isSafeRetry =
    RETRYABLE_METHODS.has(method) ||
    (method === "post" && RETRYABLE_POST_PATHS.some((p) => url.includes(p)));
  if (!isSafeRetry) return false;
  return (
    code === "ERR_NETWORK" ||
    code === "ECONNABORTED" ||
    code === "ETIMEDOUT" ||
    status === 502 ||
    status === 503 ||
    status === 504
  );
}

// Request interceptor: attach Bearer token and record start time
apiClient.interceptors.request.use(
  (config) => {
    config.metadata = { startTime: Date.now() };

    const token =
      sessionStorage.getItem("bms_admin_token") ||
      sessionStorage.getItem("bms_token") ||
      localStorage.getItem("bms_admin_token") ||
      localStorage.getItem("bms_token");
    if (token && token !== "undefined" && token !== "null" && token.trim() !== "") {
      config.headers.Authorization = `Bearer ${token.trim()}`;
    }

    const method = config.method?.toUpperCase() || "GET";
    logger.debug(`[HTTP REQ] ${method} ${config.url}`);

    return config;
  },
  (error) => {
    logger.error("[HTTP REQ ERR]", error);
    return Promise.reject(error);
  }
);

// Response interceptor: log latency and handle errors
apiClient.interceptors.response.use(
  (response) => {
    const duration = Date.now() - (response.config?.metadata?.startTime || Date.now());
    const method = response.config?.method?.toUpperCase() || "GET";
    logger.debug(`[HTTP RES] ${response.status} ${method} ${response.config?.url} (${duration}ms)`);
    return response;
  },
  async (error) => {
    const config = error?.config;
    if (config && isRetryableNetworkFailure(error)) {
      config.__retryCount = (config.__retryCount || 0) + 1;
      if (config.__retryCount <= 2) {
        const delayMs = config.__retryCount * 350;
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        return apiClient.request(config);
      }
    }

    const duration = Date.now() - (error.config?.metadata?.startTime || Date.now());
    const method = error.config?.method?.toUpperCase() || "HTTP";
    const status = error.response?.status || "NET_ERR";

    if (error.response && error.response.status === 401) {
      logger.warn(`[HTTP AUTH] Session expired or unauthorized (${status}) on ${method} ${error.config?.url}`);
    } else {
      logger.error(`[HTTP ERR] ${status} ${method} ${error.config?.url} (${duration}ms):`, error.response?.data?.message || error.message);
    }

    return Promise.reject(error);
  }
);

export default apiClient;

/**
 * Centralized API error extraction helper
 */
export function extractError(error, defaultMsg = "Operation failed") {
  const data = error?.response?.data;
  const isLocal =
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");
  let msg = null;

  if (typeof data === "string") {
    if (data.trim().startsWith("<") || data.includes("<!DOCTYPE") || data.includes("<html")) {
      if (data.includes("ERR_NGROK") || data.includes("ngrok")) {
        msg = "Backend server / ngrok tunnel is offline. Please make sure the backend server and tunnel are running.";
      } else {
        msg = isLocal
          ? `Backend server is unreachable (Status ${error?.response?.status || "502/503"}). Please ensure the backend server is running.`
          : `Unable to reach BookMyStars server (Status ${error?.response?.status || "502/503"}). Please refresh and try again.`;
      }
    } else {
      msg = data;
    }
  } else if (data && typeof data === "object") {
    msg = data.message || data.error || (data.errors ? Object.values(data.errors).join("; ") : null);
  }

  if (!msg) {
    if (error?.response?.status === 401 || error?.response?.status === 403) {
      msg = "Invalid email or password or unauthorized access.";
    } else if (
      error?.response?.status === 502 ||
      error?.response?.status === 503 ||
      error?.response?.status === 504 ||
      error?.code === "ERR_NETWORK" ||
      error?.code === "ECONNABORTED"
    ) {
      msg = isLocal
        ? "Backend server is currently offline or unreachable. Please start the server."
        : "Unable to connect to BookMyStars server right now. Please check your connection and try again.";
    } else {
      msg = error?.message || defaultMsg;
    }
  }
  return msg;
}

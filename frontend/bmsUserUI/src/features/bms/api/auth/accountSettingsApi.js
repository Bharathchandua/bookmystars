import apiClient from "../../../../shared/services/axiosConfig";
import { extractError } from "../apiHelpers";

const PREFS_STORAGE_KEY = "bms_user_preferences";

export const DEFAULT_USER_PREFERENCES = {
  appearOnline: true,
  showLastSeen: true,
  autoMuteVideos: false,
  auditionAlerts: true,
  messageSoundAlerts: true,
  emailNotifications: true,
  allowDirectBookingRequests: true,
};

export function getUserPreferences() {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_USER_PREFERENCES };
    return { ...DEFAULT_USER_PREFERENCES, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_USER_PREFERENCES };
  }
}

export function saveUserPreferences(prefs) {
  const merged = { ...DEFAULT_USER_PREFERENCES, ...(prefs || {}) };
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(merged));
    window.dispatchEvent(new CustomEvent("bms_settings_updated", { detail: merged }));
  } catch {
    // ignore storage quota errors
  }
  return merged;
}

export async function getBackendSettings() {
  try {
    const response = await apiClient.get("/settings");
    const data = response.data;
    if (data) {
      saveUserPreferences({
        appearOnline: data.appearOnline ?? true,
        showLastSeen: data.showLastSeen ?? true,
        autoMuteVideos: data.autoMuteVideos ?? false,
        auditionAlerts: data.auditionAlerts ?? true,
        messageSoundAlerts: data.messageSoundAlerts ?? true,
        emailNotifications: data.emailNotifications ?? true,
        allowDirectBookingRequests: data.allowDirectBookingRequests ?? true,
      });
    }
    return data;
  } catch (err) {
    // Fallback if older WAR lacks /api/settings
    return null;
  }
}

export async function updateBackendPreferences(nextPrefs) {
  const savedLocal = saveUserPreferences(nextPrefs);
  try {
    const response = await apiClient.put("/settings/preferences", {
      appearOnline: savedLocal.appearOnline,
      showLastSeen: savedLocal.showLastSeen,
      autoMuteVideos: savedLocal.autoMuteVideos,
      auditionAlerts: savedLocal.auditionAlerts,
      messageSoundAlerts: savedLocal.messageSoundAlerts,
      emailNotifications: savedLocal.emailNotifications,
      allowDirectBookingRequests: savedLocal.allowDirectBookingRequests,
    });
    return { ...response.data, persistedRemotely: true };
  } catch (err) {
    if (err?.response?.status === 404 || err?.response?.status === 405) {
      return { ...savedLocal, persistedRemotely: false };
    }
    throw new Error(extractError(err, "Failed to persist notification preferences."));
  }
}

export async function getCurrentUserAccount() {
  try {
    const response = await apiClient.get("/users/me");
    return response.data;
  } catch (err) {
    throw new Error(extractError(err, "Failed to load account details."));
  }
}

export async function updateUserAccount(updates) {
  try {
    const response = await apiClient.put("/settings/account", updates);
    return response.data;
  } catch (err) {
    if (err?.response?.status === 404 || err?.response?.status === 405) {
      try {
        const legacyRes = await apiClient.put("/users/me", updates);
        return legacyRes.data;
      } catch (legacyErr) {
        if (legacyErr?.response?.status === 404 || legacyErr?.response?.status === 405) {
          return null;
        }
        throw new Error(extractError(legacyErr, "Failed to update account details."));
      }
    }
    throw new Error(extractError(err, "Failed to update account details."));
  }
}

export async function changeUserPassword({ currentPassword, newPassword }) {
  try {
    const response = await apiClient.post("/settings/change-password", {
      currentPassword,
      newPassword,
    });
    return response.data;
  } catch (err) {
    if (err?.response?.status === 404 || err?.response?.status === 405) {
      const legacyRes = await apiClient.post("/users/change-password", {
        currentPassword,
        newPassword,
      });
      return legacyRes.data;
    }
    throw new Error(extractError(err, "Failed to change password."));
  }
}

export async function updateChatPresenceStatus(email, online) {
  if (!email) return;
  try {
    const endpoint = online ? "/chat/presence/online" : "/chat/presence/offline";
    await apiClient.post(endpoint, null, { params: { email } });
  } catch {
    // presence sync is best-effort
  }
}

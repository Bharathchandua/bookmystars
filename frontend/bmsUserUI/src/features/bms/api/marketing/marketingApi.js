import apiClient from "../../../../shared/services/axiosConfig";

/**
 * Marketing & Broadcast Opportunities Feed API
 */

export const getMarketingFeed = async ({ role = "TALENT", craft = "", userId = null, email = "" } = {}) => {
  try {
    const params = new URLSearchParams();
    if (role) params.append("role", role);
    if (craft) params.append("craft", craft);
    if (userId) params.append("userId", userId);
    if (email) params.append("email", email);

    const res = await apiClient.get(`/marketing/feed?${params.toString()}`);
    return res.data || [];
  } catch (err) {
    console.error("Failed to fetch marketing feed:", err);
    return [];
  }
};

export const expressMarketingInterest = async ({
  campaignId,
  userId,
  userName,
  userEmail,
  userPhone,
  userRole,
  userCraft,
  message = ""
}) => {
  try {
    const res = await apiClient.post("/marketing/interest", {
      campaignId,
      userId,
      userName,
      userEmail,
      userPhone,
      userRole,
      userCraft,
      message
    });
    return res.data;
  } catch (err) {
    const msg = err.response?.data?.message || err.message;
    throw new Error(msg);
  }
};

export const getMyInterestedCampaignIds = async ({ userId = null, email = "" } = {}) => {
  try {
    const params = new URLSearchParams();
    if (userId) params.append("userId", userId);
    if (email) params.append("email", email);

    const res = await apiClient.get(`/marketing/my-interests?${params.toString()}`);
    return Array.isArray(res.data) ? res.data : Array.from(res.data || []);
  } catch (err) {
    console.warn("Failed to fetch user marketing interests:", err);
    return [];
  }
};

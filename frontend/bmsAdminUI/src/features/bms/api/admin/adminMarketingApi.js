import apiClient from "../../../../shared/services/axiosConfig";

/**
 * Super Admin Marketing & Community Broadcast API
 */

export const getAdminCampaigns = async () => {
  try {
    const res = await apiClient.get("/admin/marketing/campaigns");
    return res.data || [];
  } catch (err) {
    console.error("Failed to fetch admin marketing campaigns:", err);
    return [];
  }
};

export const createAdminCampaign = async (campaignData) => {
  try {
    const res = await apiClient.post("/admin/marketing/campaigns", campaignData);
    return res.data;
  } catch (err) {
    const msg = err.response?.data?.message || err.message;
    throw new Error(msg);
  }
};

export const updateAdminCampaign = async (id, campaignData) => {
  try {
    const res = await apiClient.put(`/admin/marketing/campaigns/${id}`, campaignData);
    return res.data;
  } catch (err) {
    const msg = err.response?.data?.message || err.message;
    throw new Error(msg);
  }
};

export const toggleAdminCampaign = async (id) => {
  try {
    const res = await apiClient.put(`/admin/marketing/campaigns/${id}/toggle`);
    return res.data;
  } catch (err) {
    const msg = err.response?.data?.message || err.message;
    throw new Error(msg);
  }
};

export const deleteAdminCampaign = async (id) => {
  try {
    const res = await apiClient.delete(`/admin/marketing/campaigns/${id}`);
    return res.data;
  } catch (err) {
    const msg = err.response?.data?.message || err.message;
    throw new Error(msg);
  }
};

export const getCampaignInterests = async (id) => {
  try {
    const res = await apiClient.get(`/admin/marketing/campaigns/${id}/interests`);
    return res.data || [];
  } catch (err) {
    console.error(`Failed to fetch interests for campaign ${id}:`, err);
    return [];
  }
};

export const uploadMarketingPoster = async (file) => {
  try {
    const formData = new FormData();
    formData.append("file", file);
    const res = await apiClient.post("/admin/marketing/upload-poster", formData, {
      headers: { "Content-Type": "multipart/form-data" }
    });
    return res.data?.url;
  } catch (err) {
    const msg = err.response?.data?.message || err.message;
    throw new Error(msg);
  }
};

export const getMasterCrafts = async () => {
  try {
    const res = await apiClient.get("/crafts");
    return res.data || [];
  } catch (err) {
    console.warn("Failed to fetch master crafts:", err);
    return [];
  }
};

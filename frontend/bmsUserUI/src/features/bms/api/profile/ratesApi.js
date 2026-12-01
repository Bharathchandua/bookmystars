import apiClient from "../../../../shared/services/axiosConfig";
import { extractError } from "../apiHelpers";

// ==========================================
// RATE PACKAGES APIs (/api/profile/rates)
// ==========================================

export async function getMyRatePackages() {
  try {
    const response = await apiClient.get("/profile/rates/my");
    return Array.isArray(response.data) ? response.data : [];
  } catch (err) {
    throw new Error(extractError(err, "Failed to load rate packages"));
  }
}

export async function getUserRatePackages(userId) {
  try {
    const response = await apiClient.get(`/profile/rates/user/${userId}`);
    return Array.isArray(response.data) ? response.data : [];
  } catch (err) {
    return [];
  }
}

export async function createRatePackage(packageData) {
  try {
    const response = await apiClient.post("/profile/rates", packageData);
    return response.data;
  } catch (err) {
    throw new Error(extractError(err, "Failed to create rate package"));
  }
}

export async function updateRatePackage(packageId, packageData) {
  try {
    const response = await apiClient.put(`/profile/rates/${packageId}`, packageData);
    return response.data;
  } catch (err) {
    throw new Error(extractError(err, "Failed to update rate package"));
  }
}

export async function deleteRatePackage(packageId) {
  try {
    await apiClient.delete(`/profile/rates/${packageId}`);
    return true;
  } catch (err) {
    throw new Error(extractError(err, "Failed to delete rate package"));
  }
}

export const ratesApi = {
  getMyRatePackages,
  getUserRatePackages,
  createRatePackage,
  updateRatePackage,
  deleteRatePackage,
};

export default ratesApi;

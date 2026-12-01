import { BACKEND_SERVER_URL, CLOUD_ORIGIN } from "../services/BaseUrl";

const CLOUD_USER_BACKEND = `${CLOUD_ORIGIN}/bmsuser`;

/**
 * Common formatting and URL helpers
 */
export function getFullImageUrl(url) {
  if (!url) return "";
  if (typeof url !== "string") {
    if (url && typeof url.photoUrl === "string") url = url.photoUrl;
    else if (url && typeof url.imageUrl === "string") url = url.imageUrl;
    else if (url && typeof url.url === "string") url = url.url;
    else return "";
  }
  if (url.startsWith("data:") || url.startsWith("blob:")) {
    return url;
  }
  if (url.startsWith("http://") || url.startsWith("https://")) {
    if (import.meta.env.PROD && url.includes("localhost")) {
      return url.replace(/https?:\/\/localhost(:\d+)?/, CLOUD_USER_BACKEND);
    }
    if (url.startsWith("https://bookmystarsproduct.cloudjiffy.net")) {
      return url.replace("https://bookmystarsproduct.cloudjiffy.net", CLOUD_ORIGIN);
    }
    return url;
  }
  const cleanPath = url.startsWith("/") ? url : `/${url}`;
  if (cleanPath.startsWith("/banners/")) {
    return cleanPath;
  }
  if (import.meta.env.PROD) {
    return `${CLOUD_USER_BACKEND}${cleanPath}`;
  }
  return cleanPath;
}

export function calculateAge(dob) {
  if (!dob) return null;
  const birth = new Date(dob);
  const diff = Date.now() - birth.getTime();
  const ageDate = new Date(diff);
  return Math.abs(ageDate.getUTCFullYear() - 1970);
}

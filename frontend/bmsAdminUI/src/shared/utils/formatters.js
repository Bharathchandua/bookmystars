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

const PUBLIC_USER_PORTAL_ORIGIN = "https://userbms.pages.dev";

export function getPublicPortalOrigin() {
  if (typeof window !== "undefined") {
    const { hostname, origin } = window.location;
    if (hostname && hostname !== "localhost" && hostname !== "127.0.0.1") {
      return origin;
    }
  }
  return PUBLIC_USER_PORTAL_ORIGIN;
}

export function getPublicProfileUrl(userId) {
  return `${getPublicPortalOrigin()}/public-profile/${userId}`;
}

export function normalizeSharePayload(data) {
  if (!data || typeof data !== "object") return data;
  const publicOrigin = getPublicPortalOrigin();
  const encodedPublicOrigin = encodeURIComponent(publicOrigin);
  const rewrite = (val) => {
    if (typeof val !== "string") return val;
    return val
      .replace(/https?:\/\/localhost(:\d+)?/gi, publicOrigin)
      .replace(/https?%3A%2F%2Flocalhost(%3A\d+)?/gi, encodedPublicOrigin);
  };
  return {
    ...data,
    shareUrl: rewrite(data.shareUrl),
    whatsappUrl: rewrite(data.whatsappUrl),
    emailBody: rewrite(data.emailBody),
    emailUrl: rewrite(data.emailUrl),
    gmailUrl: rewrite(data.gmailUrl),
    outlookUrl: rewrite(data.outlookUrl),
  };
}

export function calculateAge(dob) {
  if (!dob) return null;
  const birth = new Date(dob);
  const diff = Date.now() - birth.getTime();
  const ageDate = new Date(diff);
  return Math.abs(ageDate.getUTCFullYear() - 1970);
}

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
  if (/^\/(bmsuser|bmsadmin|bmsclient|bmspartner)\//.test(cleanPath)) {
    return import.meta.env.PROD ? `${CLOUD_ORIGIN}${cleanPath}` : cleanPath;
  }
  if (import.meta.env.PROD) {
    return `${CLOUD_USER_BACKEND}${cleanPath}`;
  }
  return cleanPath;
}

/**
 * Splits chat message text into plain text and clickable URL segments.
 */
export function splitTextWithUrls(text) {
  if (!text || typeof text !== "string") return [];
  const urlRegex = /((?:https?:\/\/|www\.)[^\s<>"']+)/gi;
  const parts = [];
  let lastIndex = 0;
  let match;
  while ((match = urlRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: "text", value: text.slice(lastIndex, match.index) });
    }
    let rawUrl = match[0];
    let trailing = "";
    while (/[.,!?;:)\]]$/.test(rawUrl)) {
      trailing = rawUrl.slice(-1) + trailing;
      rawUrl = rawUrl.slice(0, -1);
    }
    const href = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    parts.push({ type: "url", value: rawUrl, href });
    if (trailing) {
      parts.push({ type: "text", value: trailing });
    }
    lastIndex = urlRegex.lastIndex;
  }
  if (lastIndex < text.length) {
    parts.push({ type: "text", value: text.slice(lastIndex) });
  }
  return parts;
}

export function formatDurationSeconds(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

const PUBLIC_USER_PORTAL_ORIGIN = "https://userbms.pages.dev";

export function getPublicPortalOrigin() {
  if (typeof window !== "undefined") {
    const { hostname, origin } = window.location;
    const isLocalOrIp =
      !hostname ||
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname === "0.0.0.0" ||
      hostname === "::1" ||
      /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname);
    if (!isLocalOrIp && !hostname.includes("clientbms.") && !hostname.includes("partnerbms.")) {
      return origin;
    }
  }
  return PUBLIC_USER_PORTAL_ORIGIN;
}

export function getPublicProfileUrl(userId, publicSlug) {
  const slug = typeof publicSlug === "string" ? publicSlug.trim() : "";
  if (slug) {
    return `${getPublicPortalOrigin()}/talent/${encodeURIComponent(slug)}`;
  }
  const raw = userId != null ? String(userId).trim() : "";
  if (raw && !/^\d+$/.test(raw)) {
    return `${getPublicPortalOrigin()}/talent/${encodeURIComponent(raw)}`;
  }
  return `${getPublicPortalOrigin()}/public-profile/${raw}`;
}

export function getPublicProfilePath(userId, publicSlug) {
  const slug = typeof publicSlug === "string" ? publicSlug.trim() : "";
  if (slug) {
    return `/talent/${encodeURIComponent(slug)}`;
  }
  const raw = userId != null ? String(userId).trim() : "";
  if (raw && !/^\d+$/.test(raw)) {
    return `/talent/${encodeURIComponent(raw)}`;
  }
  return `/public-profile/${raw}`;
}

export function normalizeSharePayload(data) {
  if (!data || typeof data !== "object") return data;
  const publicOrigin = getPublicPortalOrigin();
  const encodedPublicOrigin = encodeURIComponent(publicOrigin);
  const rewrite = (val) => {
    if (typeof val !== "string") return val;
    return val
      .replace(/https?:\/\/(?:localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?/gi, publicOrigin)
      .replace(/https?%3A%2F%2F(?:localhost|127\.0\.0\.1|0\.0\.0\.0)(%3A\d+)?/gi, encodedPublicOrigin);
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

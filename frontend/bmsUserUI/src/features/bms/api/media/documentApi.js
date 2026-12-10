import apiClient from "../../../../shared/services/axiosConfig";
import { extractError } from "../apiHelpers";
import { getFullImageUrl } from "./portfolioApi";

// ==========================================
// DOCUMENT APIs (/api/profile/documents)
// ==========================================

export async function getMyDocuments() {
  try {
    const response = await apiClient.get("/profile/documents");
    return Array.isArray(response.data) ? response.data : [];
  } catch (err) {
    return [];
  }
}

export async function uploadDocumentFile({ file, title, category }) {
  const formData = new FormData();
  formData.append("file", file);
  if (title) formData.append("title", title);
  if (category) formData.append("category", category || "Resume / CV");

  try {
    const response = await apiClient.post("/profile/documents/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  } catch (err) {
    throw new Error(extractError(err, "Failed to upload document"));
  }
}

export async function deleteDocument(id) {
  try {
    await apiClient.delete(`/profile/documents/${id}`);
    return true;
  } catch (err) {
    return false;
  }
}

export function resolveDocumentDownloadName(doc) {
  const baseTitle = (doc?.title || "document").replace(/[\\/:*?"<>|]+/g, "_").trim() || "document";
  const formatExt = (doc?.format || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const urlExtMatch = (doc?.fileUrl || "").match(/\.([a-z0-9]+)(?:$|\?)/i);
  const ext = formatExt || (urlExtMatch ? urlExtMatch[1].toLowerCase() : "pdf");
  return baseTitle.toLowerCase().endsWith(`.${ext}`) ? baseTitle : `${baseTitle}.${ext}`;
}

export async function fetchDocumentBlobUrl(
  doc,
  { download = false, publicIdentifier = null, previewAs = null } = {}
) {
  if (!doc) throw new Error("Document metadata is missing.");

  const rawUrl = doc.fileUrl || "";
  const isProtectedLocalDoc =
    Boolean(doc.id) && (!rawUrl || rawUrl.startsWith("/uploads/documents") || !rawUrl.startsWith("http"));

  if (isProtectedLocalDoc) {
    const endpoint = publicIdentifier
      ? `/profile/documents/public/${encodeURIComponent(publicIdentifier)}/view/${doc.id}`
      : `/profile/documents/view/${doc.id}`;

    const params = {};
    if (download) params.download = true;
    if (publicIdentifier && previewAs) params.previewAs = previewAs;

    const response = await apiClient.get(endpoint, {
      params,
      responseType: "blob",
    });

    const blob = response.data instanceof Blob ? response.data : new Blob([response.data]);
    const mimeType = blob.type || response.headers?.["content-type"] || "";
    const blobUrl = URL.createObjectURL(blob);
    return {
      blobUrl,
      mimeType,
      fileName: resolveDocumentDownloadName(doc),
      isExternal: false,
    };
  }

  const fullUrl = getFullImageUrl(rawUrl);
  if (!fullUrl) {
    throw new Error("Document file URL is unavailable.");
  }

  return {
    blobUrl: fullUrl,
    mimeType: "",
    fileName: resolveDocumentDownloadName(doc),
    isExternal: true,
  };
}

export async function openDocumentFile(doc, options = {}) {
  const { blobUrl, isExternal } = await fetchDocumentBlobUrl(doc, { ...options, download: false });
  const win = window.open(blobUrl, "_blank", "noopener,noreferrer");
  if (!win) {
    // Fallback if popup blocker prevents window.open
    const link = document.createElement("a");
    link.href = blobUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    link.remove();
  }
  if (!isExternal) {
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
  }
}

export async function downloadDocumentFile(doc, options = {}) {
  const { blobUrl, fileName, isExternal } = await fetchDocumentBlobUrl(doc, { ...options, download: true });
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = fileName;
  link.rel = "noopener noreferrer";
  document.body.appendChild(link);
  link.click();
  link.remove();
  if (!isExternal) {
    setTimeout(() => URL.revokeObjectURL(blobUrl), 15000);
  }
}

export const documentApi = {
  getMyDocuments,
  uploadDocumentFile,
  deleteDocument,
  fetchDocumentBlobUrl,
  openDocumentFile,
  downloadDocumentFile,
};

export default documentApi;

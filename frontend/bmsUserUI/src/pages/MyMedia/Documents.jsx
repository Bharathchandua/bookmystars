import PagesButton from "../common/PagesButton";
import { useState, useEffect } from "react";
import { FileText, MoreVertical, Plus, Trash2, Download, Eye, ExternalLink, Loader2, AlertCircle } from "lucide-react";
import {
  fetchDocumentBlobUrl,
  openDocumentFile,
  downloadDocumentFile,
} from "../../features/bms/api/media/documentApi";
import { showError } from "../../shared/utils/alert";

export default function Documents({ documents, onUploadClick, onDeleteDocument }) {
  const [activeMenu, setActiveMenu] = useState(null);
  const [viewingDoc, setViewingDoc] = useState(null);
  const [previewState, setPreviewState] = useState({
    loading: false,
    url: "",
    mimeType: "",
    isExternal: false,
    error: "",
  });
  const [busyActionId, setBusyActionId] = useState(null);

  const toggleMenu = (e, id) => {
    e.stopPropagation();
    setActiveMenu(activeMenu === id ? null : id);
  };

  const docIconClass = (fmt = "PDF") => {
    const f = fmt.toLowerCase();
    if (f === "pdf") return "mm-doc-icon pdf";
    if (f === "docx" || f === "doc") return "mm-doc-icon docx";
    if (f === "pptx" || f === "ppt") return "mm-doc-icon pptx";
    return "mm-doc-icon generic";
  };

  useEffect(() => {
    const clickAway = () => setActiveMenu(null);
    document.addEventListener("click", clickAway);
    return () => document.removeEventListener("click", clickAway);
  }, []);

  // Load authenticated blob preview whenever the document viewer modal opens
  useEffect(() => {
    if (!viewingDoc) {
      setPreviewState({ loading: false, url: "", mimeType: "", isExternal: false, error: "" });
      return undefined;
    }

    let cancelled = false;
    let objectUrlToRevoke = "";

    setPreviewState({ loading: true, url: "", mimeType: "", isExternal: false, error: "" });

    fetchDocumentBlobUrl(viewingDoc)
      .then((res) => {
        if (cancelled) {
          if (!res.isExternal && res.blobUrl) URL.revokeObjectURL(res.blobUrl);
          return;
        }
        if (!res.isExternal && res.blobUrl) {
          objectUrlToRevoke = res.blobUrl;
        }
        setPreviewState({
          loading: false,
          url: res.blobUrl,
          mimeType: res.mimeType || "",
          isExternal: res.isExternal,
          error: "",
        });
      })
      .catch((err) => {
        if (!cancelled) {
          setPreviewState({
            loading: false,
            url: "",
            mimeType: "",
            isExternal: false,
            error: err?.message || "Unable to load document preview right now.",
          });
        }
      });

    return () => {
      cancelled = true;
      if (objectUrlToRevoke) {
        URL.revokeObjectURL(objectUrlToRevoke);
      }
    };
  }, [viewingDoc]);

  const handleOpenDocument = async (doc, e) => {
    if (e) e.stopPropagation();
    setActiveMenu(null);
    setBusyActionId(doc.id);
    try {
      await openDocumentFile(doc);
    } catch (err) {
      showError("Could Not Open Document", err?.message || "Failed to fetch document securely.");
    } finally {
      setBusyActionId(null);
    }
  };

  const handleDownloadDocument = async (doc, e) => {
    if (e) e.stopPropagation();
    setActiveMenu(null);
    setBusyActionId(doc.id);
    try {
      await downloadDocumentFile(doc);
    } catch (err) {
      showError("Download Failed", err?.message || "Failed to download document.");
    } finally {
      setBusyActionId(null);
    }
  };

  const lowerFmt = (viewingDoc?.format || "").toLowerCase();
  const isPdfPreview =
    Boolean(previewState.url) &&
    (previewState.mimeType.includes("pdf") || lowerFmt === "pdf");
  const isImagePreview =
    Boolean(previewState.url) &&
    (previewState.mimeType.startsWith("image/") || ["jpg", "jpeg", "png", "webp"].includes(lowerFmt));

  return (
    <>
      <div className="mm-docs-grid">
        {documents.map((doc) => (
          <div
            key={doc.id}
            className="mm-doc-card"
            onClick={() => setViewingDoc(doc)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setViewingDoc(doc);
              }
            }}
          >
            <div className="mm-doc-top">
              <div className={docIconClass(doc.format)}>{(doc.format || "PDF").toUpperCase()}</div>

              <div className="relative" onClick={(e) => e.stopPropagation()}>
                <PagesButton
                  className="mm-doc-menu"
                  onClick={(e) => toggleMenu(e, doc.id)}
                  aria-label="Document Actions"
                >
                  <MoreVertical size={15} />
                </PagesButton>

                {activeMenu === doc.id && (
                  <div
                    style={{
                      position: "absolute",
                      top: "30px",
                      right: 0,
                      background: "#ffffff",
                      border: "1px solid #e2e8f0",
                      borderRadius: "10px",
                      boxShadow: "0 10px 25px rgba(15, 23, 42, 0.14)",
                      padding: "6px",
                      minWidth: "136px",
                      zIndex: 40,
                      display: "flex",
                      flexDirection: "column",
                      gap: "2px",
                    }}
                  >
                    <PagesButton
                      style={{ background: "none", border: "none", padding: "7px 10px", fontSize: "12px", fontWeight: 600, color: "#334155", borderRadius: "6px", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px", textAlign: "left" }}
                      onClick={(e) => handleOpenDocument(doc, e)}
                      disabled={busyActionId === doc.id}
                    >
                      <Eye size={14} /> View File
                    </PagesButton>
                    <PagesButton
                      style={{ background: "none", border: "none", padding: "7px 10px", fontSize: "12px", fontWeight: 600, color: "#334155", borderRadius: "6px", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px", textAlign: "left" }}
                      onClick={(e) => handleDownloadDocument(doc, e)}
                      disabled={busyActionId === doc.id}
                    >
                      <Download size={14} /> Download
                    </PagesButton>
                    <PagesButton
                      style={{ background: "none", border: "none", padding: "7px 10px", fontSize: "12px", fontWeight: 600, color: "#ef4444", borderRadius: "6px", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px", textAlign: "left" }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveMenu(null);
                        onDeleteDocument(doc.id);
                      }}
                    >
                      <Trash2 size={14} /> Delete
                    </PagesButton>
                  </div>
                )}
              </div>
            </div>

            <div className="mm-doc-details">
              <p className="mm-doc-title">{doc.title}</p>
              <span className="mm-doc-date">
                {doc.format || "PDF"} • {doc.sizeStr || doc.size || "1.2 MB"} • {doc.date || "Recently"}
              </span>
            </div>
          </div>
        ))}

        {/* Upload Documents Box */}
        <div className="mm-doc-upload-card" onClick={onUploadClick}>
          <div className="mm-upload-plus">
            <Plus size={18} />
          </div>
          <p className="mm-upload-title">Upload Documents</p>
          <p className="mm-upload-sub">PDF, DOCX, PPTX, Images</p>
        </div>
      </div>

      {/* Document Viewer Modal */}
      {viewingDoc && (
        <div className="mm-video-overlay" onClick={() => setViewingDoc(null)}>
          <div
            className="document-viewer-content"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "min(760px, 95vw)",
              maxWidth: "760px",
              maxHeight: "90vh",
              overflowY: "auto",
              padding: "20px",
              background: "#ffffff",
              borderRadius: "16px",
              boxShadow: "0 24px 60px rgba(0,0,0,0.35)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "12px",
                marginBottom: "14px",
                borderBottom: "1px solid #f1f5f9",
                paddingBottom: "10px",
              }}
            >
              <div style={{ minWidth: 0 }}>
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "700", color: "#0f172a", wordBreak: "break-word" }}>
                  {viewingDoc.title}
                </h3>
                <p style={{ margin: "3px 0 0 0", fontSize: "12px", color: "#64748b" }}>
                  Format: {viewingDoc.format || "PDF"} • Size: {viewingDoc.sizeStr || viewingDoc.size || "1.2 MB"} • Category: {viewingDoc.category || "General"}
                </p>
              </div>
              <PagesButton
                className="mm-video-modal-close"
                onClick={() => setViewingDoc(null)}
                aria-label="Close document viewer"
                style={{
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: "8px",
                  width: "32px",
                  height: "32px",
                  fontSize: "18px",
                  cursor: "pointer",
                  flexShrink: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                &times;
              </PagesButton>
            </div>

            {previewState.loading ? (
              <div style={{ padding: "48px 16px", textAlign: "center", color: "#64748b" }}>
                <Loader2 size={28} className="animate-spin" style={{ margin: "0 auto 10px", color: "#e91e8c" }} />
                <div style={{ fontSize: "13px", fontWeight: 600 }}>Loading secure document preview...</div>
              </div>
            ) : previewState.error ? (
              <div style={{ padding: "28px 16px", textAlign: "center" }}>
                <div style={{ width: "52px", height: "52px", borderRadius: "50%", background: "#fef2f2", color: "#ef4444", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}>
                  <AlertCircle size={26} />
                </div>
                <p style={{ margin: "0 0 16px", fontSize: "13px", color: "#b91c1c", fontWeight: 600 }}>
                  {previewState.error}
                </p>
              </div>
            ) : isPdfPreview ? (
              <div style={{ marginBottom: "16px", borderRadius: "12px", overflow: "hidden", border: "1px solid #e2e8f0", background: "#f8fafc" }}>
                <iframe
                  src={previewState.url}
                  title={viewingDoc.title || "PDF Preview"}
                  style={{ width: "100%", height: "420px", border: "none", display: "block" }}
                />
              </div>
            ) : isImagePreview ? (
              <div style={{ marginBottom: "16px", padding: "12px", borderRadius: "12px", border: "1px solid #e2e8f0", background: "#f8fafc", textAlign: "center" }}>
                <img
                  src={previewState.url}
                  alt={viewingDoc.title || "Document image"}
                  style={{ maxWidth: "100%", maxHeight: "420px", objectFit: "contain", borderRadius: "8px", margin: "0 auto", display: "block" }}
                />
              </div>
            ) : (
              <div style={{ textAlign: "center", padding: "24px 0" }}>
                <div style={{ width: "64px", height: "64px", borderRadius: "50%", background: "#eff6ff", color: "#3b82f6", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px" }}>
                  <FileText size={32} />
                </div>
                <h4 style={{ margin: "0 0 6px 0", fontSize: "15px", color: "#0f172a" }}>{viewingDoc.title}</h4>
                <p style={{ margin: "0 0 8px 0", fontSize: "12px", color: "#64748b" }}>
                  Use Open Document or Download below to view this {viewingDoc.format || "document"} file cleanly.
                </p>
              </div>
            )}

            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "10px", marginTop: "6px" }}>
              <PagesButton
                onClick={(e) => handleOpenDocument(viewingDoc, e)}
                disabled={busyActionId === viewingDoc.id}
                style={{
                  backgroundColor: "#e91e8c",
                  color: "#fff",
                  border: "none",
                  padding: "10px 20px",
                  borderRadius: "8px",
                  fontWeight: "600",
                  fontSize: "13px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  cursor: "pointer",
                }}
              >
                <ExternalLink size={14} /> Open Document
              </PagesButton>
              <PagesButton
                onClick={(e) => handleDownloadDocument(viewingDoc, e)}
                disabled={busyActionId === viewingDoc.id}
                style={{
                  backgroundColor: "#f1f5f9",
                  color: "#334155",
                  border: "1px solid #e2e8f0",
                  padding: "10px 18px",
                  borderRadius: "8px",
                  fontWeight: "600",
                  fontSize: "13px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  cursor: "pointer",
                }}
              >
                <Download size={14} /> Download
              </PagesButton>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Camera, FolderOpen, Loader2, RefreshCw, RotateCcw, Send, X } from "lucide-react";

/**
 * WhatsApp-style live webcam capture modal with device file-picker fallback.
 */
export default function CameraCaptureModal({
  isOpen,
  onClose,
  onCaptureSend,
  onFallbackFilePick
}) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const previewUrlRef = useRef(null);

  const [facingMode, setFacingMode] = useState("environment");
  const [isStarting, setIsStarting] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [capturedFile, setCapturedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [retryToken, setRetryToken] = useState(0);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch (_) {}
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const clearPreview = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPreviewUrl("");
    setCapturedFile(null);
  };

  useEffect(() => {
    if (!isOpen) {
      stopStream();
      clearPreview();
      setCameraError("");
      setCaption("");
      setIsSending(false);
      return;
    }

    if (capturedFile) {
      return;
    }

    let cancelled = false;

    const startCamera = async () => {
      if (!navigator?.mediaDevices?.getUserMedia) {
        setCameraError("Live camera is not supported in this browser. Choose a photo or video from your device instead.");
        return;
      }

      stopStream();
      setIsStarting(true);
      setCameraError("");

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => {
            try {
              track.stop();
            } catch (_) {}
          });
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
      } catch (err) {
        if (!cancelled) {
          const msg =
            err?.name === "NotAllowedError"
              ? "Camera permission was denied. Allow camera access or choose a photo/video from your device."
              : "No live camera found on this device. Allow camera access or pick a photo/video from your device.";
          setCameraError(msg);
        }
      } finally {
        if (!cancelled) {
          setIsStarting(false);
        }
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [isOpen, facingMode, capturedFile, retryToken]);

  useEffect(() => {
    return () => {
      stopStream();
      clearPreview();
    };
  }, []);

  if (!isOpen) return null;

  const handleCapturePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (facingMode === "user") {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `camera_${Date.now()}.jpg`, { type: "image/jpeg" });
        const objectUrl = URL.createObjectURL(blob);
        previewUrlRef.current = objectUrl;
        stopStream();
        setCapturedFile(file);
        setPreviewUrl(objectUrl);
      },
      "image/jpeg",
      0.92
    );
  };

  const handleRetake = () => {
    clearPreview();
    setCameraError("");
    setRetryToken((prev) => prev + 1);
  };

  const handleSendCaptured = async () => {
    if (!capturedFile || isSending) return;
    setIsSending(true);
    try {
      await onCaptureSend(capturedFile, caption.trim());
      onClose();
    } catch (err) {
      setCameraError(err?.message || "Failed to send photo. Please try again.");
    } finally {
      setIsSending(false);
    }
  };

  const handleChooseFromDevice = () => {
    stopStream();
    onClose();
    if (onFallbackFilePick) {
      onFallbackFilePick();
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Camera Capture"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 100000,
        background: "rgba(11, 20, 26, 0.85)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 520,
          background: "#111b21",
          color: "#f8fafc",
          borderRadius: 16,
          overflow: "hidden",
          boxShadow: "0 24px 60px rgba(0,0,0,0.45)",
          border: "1px solid rgba(255,255,255,0.12)"
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "12px 16px",
            background: "#1f2c33",
            borderBottom: "1px solid rgba(255,255,255,0.08)"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, fontSize: 15 }}>
            <Camera size={18} style={{ color: "#ee008f" }} />
            <span>{capturedFile ? "Send Photo" : "Camera"}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {!capturedFile && !cameraError && (
              <button
                type="button"
                title="Switch Camera"
                onClick={() => setFacingMode((prev) => (prev === "environment" ? "user" : "environment"))}
                style={{
                  background: "rgba(255,255,255,0.1)",
                  border: "none",
                  borderRadius: 8,
                  color: "#ffffff",
                  padding: "6px 10px",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5
                }}
              >
                <RefreshCw size={14} /> Flip
              </button>
            )}
            <button
              type="button"
              aria-label="Close Camera"
              onClick={onClose}
              style={{
                background: "rgba(255,255,255,0.1)",
                border: "none",
                borderRadius: "50%",
                width: 32,
                height: 32,
                color: "#ffffff",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center"
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Viewfinder or Preview */}
        <div
          style={{
            position: "relative",
            background: "#000000",
            minHeight: 300,
            maxHeight: 420,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden"
          }}
        >
          {capturedFile && previewUrl ? (
            <img
              src={previewUrl}
              alt="Captured preview"
              style={{ width: "100%", maxHeight: 420, objectFit: "contain", display: "block" }}
            />
          ) : cameraError ? (
            <div style={{ padding: "28px 24px", textAlign: "center", maxWidth: 380 }}>
              <Camera size={40} style={{ color: "#ee008f", marginBottom: 12 }} />
              <div style={{ fontSize: 14, fontWeight: 600, color: "#f8fafc", marginBottom: 8 }}>
                Camera Preview Unavailable
              </div>
              <div style={{ fontSize: 13, color: "#cbd5e1", lineHeight: 1.5, marginBottom: 18 }}>
                {cameraError}
              </div>
              <div style={{ display: "flex", justifyContent: "center", gap: 10, flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => setRetryToken((prev) => prev + 1)}
                  style={{
                    background: "rgba(255,255,255,0.12)",
                    color: "#ffffff",
                    border: "1px solid rgba(255,255,255,0.2)",
                    borderRadius: 10,
                    padding: "9px 14px",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6
                  }}
                >
                  <RefreshCw size={14} /> Retry Camera
                </button>
                <button
                  type="button"
                  onClick={handleChooseFromDevice}
                  style={{
                    background: "linear-gradient(135deg, #ee008f, #7c3aed)",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: 10,
                    padding: "9px 16px",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6
                  }}
                >
                  <FolderOpen size={15} /> Select Photo / Video
                </button>
              </div>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                style={{
                  width: "100%",
                  maxHeight: 420,
                  objectFit: "cover",
                  display: "block",
                  transform: facingMode === "user" ? "scaleX(-1)" : "none"
                }}
              />
              {isStarting && (
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background: "rgba(0,0,0,0.6)",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    fontSize: 13,
                    color: "#e2e8f0"
                  }}
                >
                  <Loader2 size={24} className="spin" />
                  <span>Starting camera...</span>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Actions */}
        <div
          style={{
            padding: "14px 16px",
            background: "#1f2c33",
            borderTop: "1px solid rgba(255,255,255,0.08)"
          }}
        >
          {capturedFile ? (
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <button
                type="button"
                onClick={handleRetake}
                disabled={isSending}
                style={{
                  background: "rgba(255,255,255,0.1)",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 10,
                  padding: "10px 14px",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6
                }}
              >
                <RotateCcw size={15} /> Retake
              </button>
              <input
                type="text"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSendCaptured();
                  }
                }}
                placeholder="Add a caption..."
                style={{
                  flex: 1,
                  background: "#2a3942",
                  border: "1px solid rgba(255,255,255,0.12)",
                  borderRadius: 20,
                  padding: "9px 14px",
                  color: "#ffffff",
                  fontSize: 13,
                  outline: "none"
                }}
              />
              <button
                type="button"
                onClick={handleSendCaptured}
                disabled={isSending}
                style={{
                  background: "#00a884",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "50%",
                  width: 42,
                  height: 42,
                  cursor: isSending ? "not-allowed" : "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0
                }}
                title="Send Photo"
              >
                {isSending ? <Loader2 size={18} className="spin" /> : <Send size={18} />}
              </button>
            </div>
          ) : (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
              <button
                type="button"
                onClick={handleChooseFromDevice}
                style={{
                  background: "rgba(255,255,255,0.1)",
                  color: "#e2e8f0",
                  border: "none",
                  borderRadius: 10,
                  padding: "8px 12px",
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6
                }}
              >
                <FolderOpen size={15} /> Gallery / File
              </button>

              {!cameraError && (
                <button
                  type="button"
                  onClick={handleCapturePhoto}
                  disabled={isStarting}
                  aria-label="Capture Photo"
                  title="Take Photo"
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: "50%",
                    border: "4px solid #ffffff",
                    background: "linear-gradient(135deg, #ee008f, #7c3aed)",
                    cursor: isStarting ? "not-allowed" : "pointer",
                    boxShadow: "0 4px 16px rgba(238,0,143,0.45)",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#ffffff"
                  }}
                >
                  <Camera size={22} />
                </button>
              )}

              <div style={{ width: 96, textAlign: "right", fontSize: 11.5, color: "#94a3b8" }}>
                {cameraError ? "Device picker" : "Click to capture"}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

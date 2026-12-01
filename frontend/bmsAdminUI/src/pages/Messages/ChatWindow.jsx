import PagesButton from "../common/PagesButton";
import { useState, useRef, useEffect } from "react";
import { 
  Phone, Video, MoreVertical, Mic, Send, Camera, ArrowLeft, Lock, Check, X, ShieldCheck, Clock,
  Calendar, MapPin, IndianRupee, Film, CheckCircle2, XCircle 
} from "lucide-react";
import { splitTextWithUrls } from "../../shared/utils/formatters";
import { showWarning } from "../../shared/utils/alert";

const renderMessageTextWithLinks = (text, isMe) => {
  if (!text || typeof text !== "string") return text;
  const parts = splitTextWithUrls(text);
  if (!parts.length) return text;
  return parts.map((part, idx) =>
    part.type === "url" ? (
      <a
        key={idx}
        href={part.href || part.value}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        style={{
          color: "#027eb5",
          textDecoration: "underline",
          fontWeight: 600,
          wordBreak: "break-all",
          cursor: "pointer"
        }}
      >
        {part.value}
      </a>
    ) : (
      <span key={idx}>{part.value}</span>
    )
  );
};

const WhatsAppEmojiIcon = ({ size = 20, ...props }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    {/* Outer sticker shape with folded bottom-right corner */}
    <path d="M7 3h10a4 4 0 0 1 4 4v8L15 21H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4z" />
    {/* Folded corner flap */}
    <path d="M15 21v-4a2 2 0 0 1 2-2h4" />
    {/* Left Eye */}
    <path d="M9 9h0" />
    {/* Right Eye */}
    <path d="M15 9h0" />
    {/* Smile Mouth */}
    <path d="M8 14s1.5 2 4 2 4-2 4-2" />
  </svg>
);

const VerticalPaperclipIcon = ({ size = 20, ...props }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 16 16"
    width={size}
    height={size}
    fill="currentColor"
    {...props}
  >
    <path d="M4.5 3a2.5 2.5 0 0 1 5 0v9a1.5 1.5 0 0 1-3 0V5a.5.5 0 0 1 1 0v7a.5.5 0 0 0 1 0V3a1.5 1.5 0 1 0-3 0v9a2.5 2.5 0 0 0 5 0V5a.5.5 0 0 1 1 0v7a3.5 3.5 0 1 1-7 0z"/>
  </svg>
);

const MessageStatusTicks = ({ status }) => {
  const s = (status || "").toUpperCase();
  if (s === "SEEN" || s === "READ") {
    // Double Hot-Pink Tick (#ee008f)
    return (
      <span title="Seen" style={{ display: "inline-flex", alignItems: "center", marginLeft: "4px" }}>
        <svg width="16" height="11" viewBox="0 0 16 11" fill="none">
          <path d="M1.5 5.5L4.5 8.5L10.5 2.5" stroke="#ee008f" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M6 5.5L9 8.5L15 2.5" stroke="#ee008f" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </span>
    );
  }
  if (s === "DELIVERED") {
    // Double Gray Tick (#94a3b8)
    return (
      <span title="Delivered" style={{ display: "inline-flex", alignItems: "center", marginLeft: "4px" }}>
        <svg width="16" height="11" viewBox="0 0 16 11" fill="none">
          <path d="M1.5 5.5L4.5 8.5L10.5 2.5" stroke="#94a3b8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M6 5.5L9 8.5L15 2.5" stroke="#94a3b8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </span>
    );
  }
  // Single Gray Tick (#94a3b8) for SENT
  return (
    <span title="Sent" style={{ display: "inline-flex", alignItems: "center", marginLeft: "4px" }}>
      <svg width="12" height="11" viewBox="0 0 12 11" fill="none">
        <path d="M1.5 5.5L4.5 8.5L10.5 2.5" stroke="#94a3b8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </span>
  );
};

export default function ChatWindow({ 
  activeChat, 
  messages, 
  onSendMessage, 
  onBack, 
  onOpenSidebar, 
  onRespondAccessRequest,
  onRespondBookingRequest,
  isOtherUserTyping = false,
  onTyping
}) {
  const [inputText, setInputText] = useState("");
  const messagesEndRef = useRef(null);
  const typingDebounceRef = useRef(null);
  const typingThrottleRef = useRef(0);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleInputChange = (e) => {
    const val = e.target.value;
    setInputText(val);
    if (onTyping) {
      const now = Date.now();
      if (now - typingThrottleRef.current > 2000) {
        typingThrottleRef.current = now;
        onTyping(true);
      }
      if (typingDebounceRef.current) clearTimeout(typingDebounceRef.current);
      typingDebounceRef.current = setTimeout(() => {
        onTyping(false);
        typingThrottleRef.current = 0;
      }, 3500);
    }
  };

  useEffect(() => {
    return () => {
      if (typingDebounceRef.current) clearTimeout(typingDebounceRef.current);
      if (onTyping) onTyping(false);
    };
  }, [activeChat?.id, onTyping]);

  // Shoot Booking Request Dismiss State
  const [isBookingWidgetDismissed, setIsBookingWidgetDismissed] = useState(false);
  useEffect(() => {
    setIsBookingWidgetDismissed(false);
  }, [activeChat?.id]);

  const isBookingRequester = Boolean(
    activeChat.role === "Talent" ||
    (activeChat.bookingRequest?.talentName && activeChat.bookingRequest.talentName === activeChat.name)
  );
  const isBookingRecipient = !isBookingRequester;

  const handleSend = () => {
    if (!inputText.trim()) return;
    if (typingDebounceRef.current) clearTimeout(typingDebounceRef.current);
    if (onTyping) onTyping(false);
    onSendMessage(inputText.trim());
    setInputText("");
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!activeChat) {
    return (
      <div className="msg-chat-window-empty">
        <div className="msg-empty-icon">💬</div>
        <h3>No conversation selected</h3>
        <p>Choose a contact from the left list to start messaging.</p>
      </div>
    );
  }

  const { booking } = activeChat;

  return (
    <div className="msg-chat-window-panel">
      {/* Chat Header */}
      <div className="msg-chat-header">
        <div className="msg-header-user-info">
          {onBack && (
            <PagesButton className="msg-back-btn" onClick={onBack} title="Back to chats">
              <ArrowLeft size={20} />
            </PagesButton>
          )}
          <div className="msg-header-avatar-wrap">
            <img src={activeChat.avatar} alt={activeChat.name} className="msg-header-avatar" />
            {activeChat.online && <span className="msg-online-dot header" />}
          </div>
          <div className="msg-header-text">
            <h3>{activeChat.name}</h3>
            {isOtherUserTyping ? (
              <p style={{ color: "#10b981", fontWeight: 700, fontStyle: "italic", margin: 0 }}>
                typing...
              </p>
            ) : (
              <p>
                {activeChat.role} {activeChat.company && `· ${activeChat.company}`}
                {activeChat.online ? (
                  <span style={{ color: "#10b981", marginLeft: 6, fontWeight: 700 }}>• Online</span>
                ) : (
                  <span style={{ color: "#94a3b8", marginLeft: 6, fontWeight: 600 }}>• Offline</span>
                )}
              </p>
            )}
          </div>
        </div>

        <div className="msg-header-actions">
          <PagesButton className="msg-header-btn" title="Call">
            <Phone size={18} />
          </PagesButton>
          <PagesButton className="msg-header-btn" title="Video Call">
            <Video size={18} />
          </PagesButton>
          <PagesButton className="msg-header-btn" title="More options" onClick={onOpenSidebar}>
            <MoreVertical size={18} />
          </PagesButton>
        </div>
      </div>

      {/* Booking Reference Card (Widget for mock/regular bookings) */}
      {booking && !activeChat.bookingRequest && (
        <div className="msg-booking-widget animate-fadeIn">
          <div className="msg-booking-widget-content">
            <img src={booking.cover} alt={booking.project} className="msg-booking-cover" />
            <div className="msg-booking-details">
              <h4>{booking.project}</h4>
              <p>{booking.role}</p>
            </div>
          </div>
          <div className="msg-booking-meta text-right">
            <span className="msg-booking-id-label">Booking ID</span>
            <span className="msg-booking-id">{booking.id}</span>
          </div>
        </div>
      )}

      {/* Shoot Booking Request Widget - Clean White Talent Request Card Style */}
      {activeChat.bookingRequest && !isBookingWidgetDismissed && (
        <div 
          style={{
            margin: "12px 16px",
            padding: "18px 22px",
            borderRadius: "16px",
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            boxShadow: "0 4px 20px rgba(0, 0, 0, 0.05)",
            display: "flex",
            flexDirection: "column",
            gap: 14
          }}
          className="animate-fadeIn"
        >
          {/* Header row with Icon, Title, and Status Badge + Close 'X' Button */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{
                width: 48,
                height: 48,
                borderRadius: "14px",
                background: "#fdf2f8",
                color: "#db2777",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 2px 8px rgba(219, 39, 119, 0.12)",
                flexShrink: 0
              }}>
                <Film size={22} color="#db2777" strokeWidth={2.2} />
              </div>

              {/* Vertical divider matching talent request card */}
              <div style={{ width: 1, height: 40, background: "#e2e8f0", flexShrink: 0 }} />

              <div>
                <div style={{ fontWeight: 800, fontSize: 16, color: "#0f172a", letterSpacing: "-0.2px", display: "flex", alignItems: "center", gap: 8 }}>
                  <span>🎬 Shoot Booking Request</span>
                  <span style={{ fontSize: 11, background: "#f1f5f9", color: "#475569", padding: "2px 8px", borderRadius: 8, fontWeight: 700 }}>
                    #{activeChat.bookingRequest.id}
                  </span>
                </div>
                <div style={{ fontSize: 13, color: "#64748b", marginTop: 3, fontWeight: 500 }}>
                  {isBookingRequester ? (
                    <>
                      Sent to: <strong style={{ color: "#0f172a" }}>{activeChat.bookingRequest.talentName || activeChat.name}</strong>
                      <span style={{ marginLeft: 6, fontSize: 11.5, background: "#fdf2f8", color: "#db2777", padding: "1px 7px", borderRadius: 6, fontWeight: 700 }}>Talent</span>
                    </>
                  ) : (
                    <>
                      From Director: <strong style={{ color: "#0f172a" }}>{activeChat.bookingRequest.professionalName || activeChat.name}</strong>
                      {activeChat.bookingRequest.professionalCompany && ` (${activeChat.bookingRequest.professionalCompany})`}
                    </>
                  )}
                </div>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {activeChat.bookingRequest.status === "PENDING" && (
                <span style={{
                  background: "#fef3c7",
                  color: "#92400e",
                  border: "1px solid #fde68a",
                  padding: "6px 14px",
                  borderRadius: 20,
                  fontSize: 12,
                  fontWeight: 700,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5
                }}>
                  <Clock size={13} /> {isBookingRequester ? "Awaiting Talent Response" : "Action Required"}
                </span>
              )}
              {activeChat.bookingRequest.status === "ACCEPTED" && (
                <span style={{
                  background: "#dcfce7",
                  color: "#15803d",
                  border: "1px solid #bbf7d0",
                  padding: "6px 14px",
                  borderRadius: 20,
                  fontSize: 12,
                  fontWeight: 700,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5
                }}>
                  <CheckCircle2 size={13} /> {isBookingRequester ? "Confirmed by Talent" : "Shoot Confirmed"}
                </span>
              )}
              {activeChat.bookingRequest.status === "DECLINED" && (
                <span style={{
                  background: "#fee2e2",
                  color: "#b91c1c",
                  border: "1px solid #fecaca",
                  padding: "6px 14px",
                  borderRadius: 20,
                  fontSize: 12,
                  fontWeight: 700,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5
                }}>
                  <XCircle size={13} /> {isBookingRequester ? "Declined by Talent" : "Offer Declined"}
                </span>
              )}
              {activeChat.bookingRequest.status === "CANCELLED" && (
                <span style={{
                  background: "#f1f5f9",
                  color: "#64748b",
                  border: "1px solid #e2e8f0",
                  padding: "6px 14px",
                  borderRadius: 20,
                  fontSize: 12,
                  fontWeight: 700,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5
                }}>
                  Request Cancelled
                </span>
              )}

              {/* Close 'X' Button to dismiss request card */}
              <button
                type="button"
                onClick={() => setIsBookingWidgetDismissed(true)}
                title="Close booking card"
                aria-label="Close booking request card"
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: "50%",
                  border: "1px solid #e2e8f0",
                  background: "#f8fafc",
                  color: "#64748b",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                  flexShrink: 0,
                  padding: 0
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "#fee2e2";
                  e.currentTarget.style.color = "#dc2626";
                  e.currentTarget.style.borderColor = "#fca5a5";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "#f8fafc";
                  e.currentTarget.style.color = "#64748b";
                  e.currentTarget.style.borderColor = "#e2e8f0";
                }}
              >
                <X size={15} strokeWidth={2.5} />
              </button>
            </div>
          </div>

          {/* Project Details Grid */}
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
            gap: 12,
            background: "#f8fafc",
            padding: "14px 18px",
            borderRadius: "12px",
            border: "1px solid #f1f5f9"
          }}>
            <div>
              <div style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.5px" }}>Project</div>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: "#0f172a", marginTop: 2 }}>{activeChat.bookingRequest.projectTitle}</div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.5px" }}>Type</div>
              <div style={{ fontSize: 13.5, fontWeight: 600, color: "#475569", marginTop: 2 }}>
                <span style={{ background: "#ede9fe", color: "#6d28d9", padding: "2px 8px", borderRadius: 6, fontSize: 11.5, fontWeight: 700 }}>
                  {activeChat.bookingRequest.projectType || "Shoot"}
                </span>
              </div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.5px" }}>Shoot Date</div>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: "#0f172a", marginTop: 2, display: "flex", alignItems: "center", gap: 5 }}>
                <Calendar size={14} color="#db2777" /> {activeChat.bookingRequest.bookingDate}
              </div>
            </div>
            {activeChat.bookingRequest.location && (
              <div>
                <div style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.5px" }}>Location</div>
                <div style={{ fontSize: 13.5, fontWeight: 600, color: "#334155", marginTop: 2, display: "flex", alignItems: "center", gap: 5 }}>
                  <MapPin size={14} color="#64748b" /> {activeChat.bookingRequest.location}
                </div>
              </div>
            )}
            {activeChat.bookingRequest.offeredRate && (
              <div>
                <div style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.5px" }}>Offered Rate</div>
                <div style={{ fontSize: 13.5, fontWeight: 800, color: "#059669", marginTop: 2, display: "flex", alignItems: "center", gap: 2 }}>
                  <IndianRupee size={14} color="#059669" /> {activeChat.bookingRequest.offeredRate}
                </div>
              </div>
            )}
          </div>

          {/* Director's Note / Message */}
          {activeChat.bookingRequest.message && (
            <div style={{
              background: "#f8fafc",
              padding: "10px 14px",
              borderRadius: "8px",
              fontSize: 13,
              fontStyle: "italic",
              lineHeight: 1.5,
              borderLeft: "3px solid #db2777",
              color: "#334155"
            }}>
              &ldquo;{activeChat.bookingRequest.message}&rdquo;
            </div>
          )}

          {/* Action Buttons for Pending Status when user is recipient/talent */}
          {activeChat.bookingRequest.status === "PENDING" && isBookingRecipient && onRespondBookingRequest && (
            <div style={{ display: "flex", gap: 12, marginTop: 4 }}>
              <button
                type="button"
                onClick={() => onRespondBookingRequest(activeChat.bookingRequest.id, true)}
                style={{
                  flex: 1.2,
                  background: "#3f148d",
                  color: "#ffffff",
                  border: "none",
                  padding: "10px 22px",
                  borderRadius: "10px",
                  fontWeight: 700,
                  fontSize: 13.5,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  boxShadow: "0 2px 8px rgba(63, 20, 141, 0.25)",
                  transition: "all 0.2s ease"
                }}
              >
                <Check size={16} strokeWidth={2.6} /> Accept Shoot & Confirm Booking
              </button>
              <button
                type="button"
                onClick={() => onRespondBookingRequest(activeChat.bookingRequest.id, false)}
                style={{
                  flex: 0.8,
                  background: "#ffffff",
                  color: "#dc2626",
                  border: "1.5px solid #fca5a5",
                  padding: "9px 20px",
                  borderRadius: "10px",
                  fontWeight: 700,
                  fontSize: 13.5,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  transition: "all 0.2s ease"
                }}
              >
                <X size={15} strokeWidth={2.4} /> Decline Offer
              </button>
            </div>
          )}
        </div>
      )}

      {/* Collapsed strip if booking request widget was dismissed */}
      {activeChat.bookingRequest && isBookingWidgetDismissed && (
        <div
          style={{
            margin: "8px 16px",
            padding: "8px 16px",
            borderRadius: "12px",
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            boxShadow: "0 2px 6px rgba(0, 0, 0, 0.03)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: 12.5,
            color: "#64748b"
          }}
          className="animate-fadeIn"
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{
              width: 26,
              height: 26,
              borderRadius: "8px",
              background: "#fdf2f8",
              color: "#db2777",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0
            }}>
              <Film size={14} color="#db2777" />
            </div>
            <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
              <span style={{ fontWeight: 700, color: "#0f172a" }}>
                Shoot Booking Request #{activeChat.bookingRequest.id}
              </span>
              <span style={{ color: "#cbd5e1" }}>•</span>
              <span style={{
                color: activeChat.bookingRequest.status === "ACCEPTED" ? "#15803d" : activeChat.bookingRequest.status === "DECLINED" ? "#b91c1c" : "#92400e",
                fontWeight: 700,
                fontSize: 12
              }}>
                {activeChat.bookingRequest.status === "ACCEPTED" ? "Confirmed" : activeChat.bookingRequest.status === "DECLINED" ? "Declined" : "Pending"}
              </span>
              <span style={{ color: "#cbd5e1" }}>•</span>
              <span style={{ color: "#64748b", fontSize: 12 }}>
                {activeChat.bookingRequest.projectTitle}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsBookingWidgetDismissed(false)}
            style={{
              background: "#f8fafc",
              border: "1px solid #cbd5e1",
              borderRadius: "8px",
              padding: "4px 12px",
              fontSize: 12,
              fontWeight: 700,
              color: "#334155",
              cursor: "pointer",
              transition: "all 0.15s ease",
              flexShrink: 0
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "#f1f5f9";
              e.currentTarget.style.color = "#0f172a";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "#f8fafc";
              e.currentTarget.style.color = "#334155";
            }}
          >
            Show Card
          </button>
        </div>
      )}

      {/* Profile Access Request Widget */}
      {activeChat.accessRequest && (
        <div 
          style={{
            margin: "12px 16px",
            padding: "16px 20px",
            borderRadius: "14px",
            background: "linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)",
            color: "#ffffff",
            boxShadow: "0 4px 16px rgba(49, 46, 129, 0.25)",
            display: "flex",
            flexDirection: "column",
            gap: 12
          }}
          className="animate-fadeIn"
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{
                width: 42,
                height: 42,
                borderRadius: "50%",
                background: "rgba(255,255,255,0.15)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
              }}>
                <Lock size={20} color="#facc15" />
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: 15, letterSpacing: "-0.2px" }}>
                  Private Profile Access Request
                </div>
                <div style={{ fontSize: 12, color: "#cbd5e1", marginTop: 2 }}>
                  From: <strong>{activeChat.accessRequest.requesterName}</strong> ({activeChat.accessRequest.requesterEmail})
                </div>
              </div>
            </div>

            <div>
              {activeChat.accessRequest.status === "PENDING" && (
                <span style={{
                  background: "#fef3c7",
                  color: "#92400e",
                  padding: "4px 12px",
                  borderRadius: 16,
                  fontSize: 12,
                  fontWeight: 700,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4
                }}>
                  <Clock size={12} /> Pending Approval
                </span>
              )}
              {activeChat.accessRequest.status === "APPROVED" && (
                <span style={{
                  background: "#dcfce7",
                  color: "#15803d",
                  padding: "4px 12px",
                  borderRadius: 16,
                  fontSize: 12,
                  fontWeight: 700,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4
                }}>
                  <ShieldCheck size={12} /> Access Granted
                </span>
              )}
              {activeChat.accessRequest.status === "REJECTED" && (
                <span style={{
                  background: "#fee2e2",
                  color: "#b91c1c",
                  padding: "4px 12px",
                  borderRadius: 16,
                  fontSize: 12,
                  fontWeight: 700
                }}>
                  ❌ Declined
                </span>
              )}
            </div>
          </div>

          {activeChat.accessRequest.requesterMessage && (
            <div style={{
              background: "rgba(255,255,255,0.1)",
              padding: "10px 14px",
              borderRadius: 8,
              fontSize: 13,
              fontStyle: "italic",
              lineHeight: 1.5,
              borderLeft: "3px solid #facc15"
            }}>
              &ldquo;{activeChat.accessRequest.requesterMessage}&rdquo;
            </div>
          )}

          {activeChat.accessRequest.status === "PENDING" && onRespondAccessRequest && (
            <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
              <button
                type="button"
                onClick={() => onRespondAccessRequest(activeChat.accessRequest.id, true)}
                style={{
                  flex: 1,
                  background: "#10b981",
                  color: "#fff",
                  border: "none",
                  padding: "10px 16px",
                  borderRadius: 8,
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  boxShadow: "0 2px 8px rgba(16, 185, 129, 0.3)"
                }}
              >
                <Check size={15} /> Approve Access
              </button>
              <button
                type="button"
                onClick={() => onRespondAccessRequest(activeChat.accessRequest.id, false)}
                style={{
                  flex: 1,
                  background: "rgba(255,255,255,0.18)",
                  color: "#fff",
                  border: "none",
                  padding: "10px 16px",
                  borderRadius: 8,
                  fontWeight: 600,
                  fontSize: 13,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6
                }}
              >
                <X size={15} /> Decline
              </button>
            </div>
          )}
        </div>
      )}

      {/* Chat Messages Timeline */}
      <div className="msg-chat-timeline">
        <div className="msg-messages-scroll-area">
          <div className="msg-timeline-date">Today</div>
          {messages.length === 0 && (
            <div style={{
              textAlign: "center",
              padding: "48px 20px",
              color: "#94a3b8",
              fontSize: "13px"
            }}>
              <div style={{ fontSize: "36px", marginBottom: "8px" }}>💬</div>
              <div style={{ fontWeight: "800", color: "#334155", fontSize: "14px", marginBottom: "4px" }}>
                Start of conversation with {activeChat.name}
              </div>
              <div style={{ fontSize: "12px", color: "#64748b" }}>
                Send a message below to connect directly.
              </div>
            </div>
          )}
          {messages.map((msg) => {
            const isMe = msg.sender === "me";
            return (
              <div key={msg.id} className={`msg-bubble-row ${isMe ? "me" : "them"}`}>
                <div className={`msg-bubble-wrap ${isMe ? "me" : "them"}`}>
                  <div className="msg-bubble-text">
                    {!isMe && msg.text === "❌ You declined this shoot offer."
                      ? `❌ ${activeChat.name || "Talent"} declined this shoot offer.`
                      : !isMe && msg.text?.startsWith("✅ You accepted this shoot booking offer")
                      ? `✅ ${activeChat.name || "Talent"} accepted this shoot booking offer! The shoot date has been automatically scheduled on the calendar.`
                      : renderMessageTextWithLinks(msg.text, isMe)}
                  </div>
                  <div className="msg-bubble-meta">
                    <span className="msg-bubble-time">{msg.time}</span>
                    {isMe && (
                      <span className="msg-bubble-status">
                        <MessageStatusTicks status={msg.deliveryStatus} />
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Chat Composer Footer */}
      <div className="msg-chat-composer">
        {/* Live Typing Indicator */}
        {isOtherUserTyping && (
          <div style={{ padding: "4px 14px", fontSize: "12px", color: "#059669", background: "rgba(16, 185, 129, 0.12)", borderRadius: "20px", display: "inline-flex", alignItems: "center", gap: "6px", margin: "0 0 6px 12px", fontWeight: 700, width: "fit-content" }}>
            <span style={{ fontSize: "9px" }}>●</span>
            <span>{activeChat.name} is typing...</span>
          </div>
        )}

        {/* WhatsApp-style Input Capsule (White Section) */}
        <div className="msg-composer-capsule">
          {/* Smiley Icon on Left */}
          <PagesButton className="msg-capsule-icon-btn" type="button" title="Emojis">
            <WhatsAppEmojiIcon size={21} />
          </PagesButton>

          {/* Text input */}
          <input
            type="text"
            placeholder="Message"
            value={inputText}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            className="msg-capsule-input"
          />

          {/* Right Icons inside Capsule */}
          <div className="msg-capsule-right-actions">
            <PagesButton className="msg-capsule-icon-btn" type="button" title="Add Attachment">
              <VerticalPaperclipIcon size={19} />
            </PagesButton>
            {!inputText.trim() && (
              <PagesButton
                className="msg-capsule-icon-btn"
                type="button"
                title="Camera"
                onClick={() =>
                  showWarning(
                    "Camera Unavailable",
                    "Camera & media capture are available in Talent, Client, and Partner messaging portals. You can paste any media URL here to share it as a clickable link."
                  )
                }
              >
                <Camera size={20} />
              </PagesButton>
            )}
          </div>
        </div>

        {/* Circle Button Outside on Right */}
        <PagesButton
          className="msg-composer-action-circle-btn"
          onClick={
            inputText.trim()
              ? handleSend
              : () => showWarning("Voice Recording Unavailable", "Voice & media attachments are available in Talent, Client, and Partner messaging portals. You can paste any audio URL here to share it as a clickable link.")
          }
          title={inputText.trim() ? "Send Message" : "Voice Message"}
        >
          {inputText.trim() ? (
            <Send size={18} style={{ marginLeft: "2px" }} />
          ) : (
            <Mic size={20} />
          )}
        </PagesButton>
      </div>
    </div>
  );
}

import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AppLayout from "../Layout/AppLayout.jsx";
import PagesButton from "../common/PagesButton";
import {
  User,
  Shield,
  Lock,
  Bell,
  Save,
  Copy,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  LogOut,
  Film,
  DollarSign,
  Globe,
  Sparkles,
  Loader2,
  RefreshCw,
} from "lucide-react";
import {
  getCurrentUserProfile,
  updateUserProfile,
  updateProfilePrivacy,
  updateProfileAvailability,
  getShareProfileData,
  getProfileAccessRequests,
  respondToProfileAccessRequest,
} from "../../features/bms/api/profile/profileApi";
import { getFullImageUrl } from "../../features/bms/api/media/portfolioApi";
import { getStoredUser, logoutUser } from "../../features/bms/api/auth/authApi";
import {
  getBackendSettings,
  updateBackendPreferences,
  getCurrentUserAccount,
  updateUserAccount,
  changeUserPassword,
  getUserPreferences,
  saveUserPreferences,
  updateChatPresenceStatus,
} from "../../features/bms/api/auth/accountSettingsApi";
import { getPublicProfilePath, getPublicProfileUrl } from "../../shared/utils/formatters";
import { emitLiveSync } from "../../shared/utils/liveSync";
import { showSuccess, showError } from "../../shared/utils/alert";
import { CLIENT_PORTAL_URL, PARTNER_PORTAL_URL } from "../../services/apiConfig";
import "./settings.css";

const SECTION_TABS = [
  { id: "account", label: "Account & Identity", icon: User },
  { id: "privacy", label: "Privacy & Casting", icon: Shield },
  { id: "security", label: "Security & Password", icon: Lock },
  { id: "preferences", label: "Notifications & Media", icon: Bell },
];

export default function Settings() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const storedUser = getStoredUser();

  const initialSection = searchParams.get("section");
  const [activeSection, setActiveSection] = useState(
    SECTION_TABS.some((t) => t.id === initialSection) ? initialSection : "account"
  );

  const [loading, setLoading] = useState(true);
  const [savingAccount, setSavingAccount] = useState(false);
  const [togglingPrivacy, setTogglingPrivacy] = useState(false);
  const [togglingAvailability, setTogglingAvailability] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const [account, setAccount] = useState(null);
  const [profile, setProfile] = useState(null);
  const [shareInfo, setShareInfo] = useState(null);
  const [accessRequests, setAccessRequests] = useState([]);

  const [formState, setFormState] = useState({
    fullName: "",
    stageName: "",
    mobileNumber: "",
    location: "",
    customProfession: "",
    languages: "",
    dayRate: "",
    about: "",
  });

  const [pwdForm, setPwdForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPwd, setShowPwd] = useState({
    current: false,
    next: false,
    confirm: false,
  });

  const [prefs, setPrefs] = useState(() => getUserPreferences());

  const loadSettingsData = async () => {
    setLoading(true);
    try {
      const [backendSettings, userRes, profileRes, shareRes, reqRes] = await Promise.all([
        getBackendSettings().catch(() => null),
        getCurrentUserAccount().catch(() => null),
        getCurrentUserProfile().catch(() => null),
        getShareProfileData().catch(() => null),
        getProfileAccessRequests().catch(() => []),
      ]);

      setAccount(userRes || backendSettings);
      setProfile(profileRes || (backendSettings ? {
        id: backendSettings.userId,
        fullName: backendSettings.fullName,
        stageName: backendSettings.stageName,
        location: backendSettings.location,
        customProfession: backendSettings.customProfession,
        languages: backendSettings.languages,
        dayRate: backendSettings.dayRate,
        about: backendSettings.about,
        profilePhoto: backendSettings.profilePhoto,
        publicSlug: backendSettings.publicSlug,
        isPrivate: backendSettings.isPrivate,
        available: backendSettings.available,
        memberSince: backendSettings.memberSince,
      } : null));
      setShareInfo(shareRes);
      setAccessRequests(Array.isArray(reqRes) ? reqRes : []);

      if (backendSettings) {
        setPrefs(getUserPreferences());
      }

      setFormState({
        fullName: backendSettings?.fullName || userRes?.fullName || profileRes?.fullName || storedUser?.fullName || "",
        stageName: backendSettings?.stageName || userRes?.stageName || profileRes?.stageName || "",
        mobileNumber: backendSettings?.mobileNumber || userRes?.mobileNumber || "",
        location: backendSettings?.location || profileRes?.location || userRes?.location || "",
        customProfession: backendSettings?.customProfession || profileRes?.customProfession || userRes?.customProfession || "",
        languages: backendSettings?.languages || profileRes?.languages || "",
        dayRate: backendSettings?.dayRate || profileRes?.dayRate || "",
        about: backendSettings?.about || profileRes?.about || "",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettingsData();
  }, []);

  useEffect(() => {
    const paramSection = searchParams.get("section");
    if (paramSection && SECTION_TABS.some((t) => t.id === paramSection)) {
      setActiveSection(paramSection);
    }
  }, [searchParams]);

  const selectSection = (sectionId) => {
    setActiveSection(sectionId);
    setSearchParams({ section: sectionId }, { replace: true });
  };

  const handleSaveAccount = async (e) => {
    e.preventDefault();
    if (!formState.fullName.trim()) {
      showError("Name Required", "Full name cannot be empty.");
      return;
    }

    setSavingAccount(true);
    try {
      const [userRes, updatedProfile] = await Promise.all([
        updateUserAccount({
          fullName: formState.fullName.trim(),
          stageName: formState.stageName.trim(),
          mobileNumber: formState.mobileNumber.trim(),
          location: formState.location.trim(),
        }).catch(() => null),
        updateUserProfile({
          fullName: formState.fullName.trim(),
          stageName: formState.stageName.trim(),
          location: formState.location.trim(),
          customProfession: formState.customProfession.trim(),
          languages: formState.languages.trim(),
          dayRate: formState.dayRate.trim(),
          about: formState.about.trim(),
        }),
      ]);

      if (userRes) setAccount(userRes);
      setProfile(updatedProfile);
      emitLiveSync("profile_updated", updatedProfile);
      showSuccess("Settings Saved", "Your BookMyStars identity and casting details have been updated.");
    } catch (err) {
      showError("Update Failed", err?.message || "Could not update account settings.");
    } finally {
      setSavingAccount(false);
    }
  };

  const handleTogglePrivacy = async () => {
    if (togglingPrivacy || !profile) return;
    const nextPrivate = !Boolean(profile.isPrivate);
    setTogglingPrivacy(true);
    try {
      const updated = await updateProfilePrivacy(nextPrivate);
      setProfile(updated);
      emitLiveSync("privacy_updated", { isPrivate: nextPrivate, userId: account?.id || storedUser?.userId });
      showSuccess(
        nextPrivate ? "Private Profile Enabled" : "Public Profile Enabled",
        nextPrivate
          ? "Your portfolio, videos, and packages are now restricted to approved requests."
          : "Casting teams and public visitors can now discover your showcase."
      );
    } catch (err) {
      showError("Privacy Update Failed", err?.message || "Failed to update visibility setting.");
    } finally {
      setTogglingPrivacy(false);
    }
  };

  const handleToggleAvailability = async () => {
    if (togglingAvailability || !profile) return;
    const nextAvailable = profile.available === false;
    setTogglingAvailability(true);
    try {
      const updated = await updateProfileAvailability(nextAvailable);
      setProfile(updated);
      emitLiveSync("availability_updated", { available: nextAvailable });
      showSuccess(
        nextAvailable ? "Available for Shoots" : "Marked as Busy",
        nextAvailable
          ? "Casting directors can see that you are open for upcoming bookings."
          : "Your profile badge now reflects that you are currently busy."
      );
    } catch (err) {
      showError("Availability Update Failed", err?.message || "Failed to update availability.");
    } finally {
      setTogglingAvailability(false);
    }
  };

  const handleAccessResponse = async (requestId, approved) => {
    try {
      await respondToProfileAccessRequest(requestId, approved);
      setAccessRequests((prev) =>
        prev.map((req) =>
          req.id === requestId ? { ...req, status: approved ? "APPROVED" : "REJECTED" } : req
        )
      );
      emitLiveSync("access_request_updated", { requestId, approved });
      showSuccess(
        approved ? "Access Approved" : "Request Declined",
        approved ? "The requester can now view your private portfolio." : "The request has been declined."
      );
    } catch (err) {
      showError("Action Failed", err?.message || "Failed to update access request.");
    }
  };

  const hasMinLen = pwdForm.newPassword.length >= 8;
  const hasUpper = /[A-Z]/.test(pwdForm.newPassword);
  const hasNum = /\d/.test(pwdForm.newPassword);
  const hasSpecial = /[!@#$%^&*(),.?":{}|<>_]/.test(pwdForm.newPassword);
  const passwordsMatch =
    pwdForm.newPassword.length > 0 && pwdForm.newPassword === pwdForm.confirmPassword;

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!pwdForm.currentPassword) {
      showError("Current Password Needed", "Please enter your current password.");
      return;
    }
    if (!hasMinLen || !hasUpper || !hasNum || !hasSpecial) {
      showError(
        "Weak Password",
        "Use at least 8 characters with 1 uppercase letter, 1 number, and 1 special character."
      );
      return;
    }
    if (!passwordsMatch) {
      showError("Password Mismatch", "New password and confirmation do not match.");
      return;
    }

    setSavingPassword(true);
    try {
      await changeUserPassword({
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      });
      setPwdForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      showSuccess("Password Changed", "Your account password has been updated securely.");
    } catch (err) {
      showError("Password Change Failed", err?.message || "Could not update password.");
    } finally {
      setSavingPassword(false);
    }
  };

  const handlePreferenceToggle = async (key) => {
    const nextPrefs = { ...prefs, [key]: !prefs[key] };
    setPrefs(saveUserPreferences(nextPrefs));
    try {
      await updateBackendPreferences(nextPrefs);
      if (key === "appearOnline") {
        await updateChatPresenceStatus(account?.email || storedUser?.email, nextPrefs.appearOnline);
      }
    } catch (err) {
      setPrefs(saveUserPreferences(prefs));
      showError("Preference Update Failed", err?.message || "Failed to save preference.");
    }
  };

  const handleSignOut = async () => {
    await updateChatPresenceStatus(account?.email || storedUser?.email, false);
    logoutUser();
    navigate("/signin");
  };

  const resolvedId = account?.id || profile?.id || storedUser?.userId || 1;
  const resolvedSlug = shareInfo?.publicSlug || profile?.publicSlug || storedUser?.publicSlug;
  const shareUrl = shareInfo?.shareUrl || getPublicProfileUrl(resolvedId, resolvedSlug);
  const sharePath = getPublicProfilePath(resolvedId, resolvedSlug);
  const displayName = formState.fullName || storedUser?.fullName || "BookMyStars Member";
  const avatarUrl = profile?.profilePhoto ? getFullImageUrl(profile.profilePhoto) : "";
  const isPro = (account?.accountType || storedUser?.accountType || "").toUpperCase() === "PROFESSIONAL";
  const pendingAccessCount = accessRequests.filter((r) => (r.status || "").toUpperCase() === "PENDING").length;
  const hasRememberedSession = Boolean(localStorage.getItem("bms_token"));

  return (
    <AppLayout
      pageTitle="Settings"
      subTitle="Manage your BookMyStars account, privacy, security & preferences"
      searchPlaceholder="Search settings or jump to section..."
      profileName={displayName}
      profilePhoto={avatarUrl}
    >
      <div className="bms-settings-page">
        {/* Top Identity Summary Banner */}
        <div className="bms-settings-hero">
          <div className="bms-settings-hero-left">
            {avatarUrl ? (
              <img src={avatarUrl} alt={displayName} className="bms-settings-avatar" />
            ) : (
              <div className="bms-settings-avatar-fallback">
                {(displayName || "B").charAt(0).toUpperCase()}
              </div>
            )}
            <div style={{ minWidth: 0 }}>
              <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 800, color: "#0f172a" }}>
                {displayName}
              </h2>
              <p style={{ margin: "2px 0 0 0", fontSize: "12.5px", color: "#64748b", wordBreak: "break-all" }}>
                {account?.email || storedUser?.email || "Authenticated Account"}
              </p>
              <div className="bms-settings-badges">
                <span className="bms-settings-badge pink">
                  <Sparkles size={12} /> {shareInfo?.shareCode || `BMS-${resolvedId}`}
                </span>
                <span className="bms-settings-badge">
                  {isPro ? "Professional Casting Desk" : "Talent Account"}
                </span>
                <span className={`bms-settings-badge ${profile?.isPrivate ? "amber" : "green"}`}>
                  {profile?.isPrivate ? "Private Profile" : "Public Profile"}
                </span>
                <span className={`bms-settings-badge ${profile?.available === false ? "amber" : "green"}`}>
                  {profile?.available === false ? "Busy / On Project" : "Available for Shoots"}
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            <PagesButton
              className="bms-settings-secondary-btn"
              onClick={() => navigate(sharePath)}
            >
              <ExternalLink size={14} /> Public Showcase
            </PagesButton>
            <PagesButton
              className="bms-settings-secondary-btn"
              onClick={loadSettingsData}
              disabled={loading}
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Sync
            </PagesButton>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="bms-settings-tabs" role="tablist" aria-label="Settings Sections">
          {SECTION_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`bms-settings-tab-btn ${active ? "active" : ""}`}
                onClick={() => selectSection(tab.id)}
              >
                <Icon size={15} />
                <span>{tab.label}</span>
                {tab.id === "privacy" && pendingAccessCount > 0 && (
                  <span
                    style={{
                      background: active ? "#ffffff" : "#ee008f",
                      color: active ? "#ee008f" : "#ffffff",
                      fontSize: "10px",
                      fontWeight: 800,
                      padding: "1px 6px",
                      borderRadius: "9999px",
                    }}
                  >
                    {pendingAccessCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="bms-settings-card" style={{ padding: "48px 20px", alignItems: "center" }}>
            <Loader2 size={28} className="animate-spin" color="#ee008f" />
            <span style={{ fontSize: "13px", fontWeight: 600, color: "#64748b" }}>
              Loading your BookMyStars settings...
            </span>
          </div>
        ) : (
          <>
            {/* SECTION 1: ACCOUNT & IDENTITY */}
            {activeSection === "account" && (
              <div className="bms-settings-grid">
                <form className="bms-settings-card full" onSubmit={handleSaveAccount}>
                  <div className="bms-settings-card-head">
                    <div>
                      <h3 className="bms-settings-card-title">
                        <User size={18} color="#ee008f" /> Account & Casting Identity
                      </h3>
                      <p className="bms-settings-card-sub">
                        Update your display name, contact number, location, and headline rate across BookMyStars.
                      </p>
                    </div>
                  </div>

                  <div className="bms-settings-form-grid">
                    <div className="bms-settings-field">
                      <label className="bms-settings-label" htmlFor="settings-fullname">Full Legal Name</label>
                      <input
                        id="settings-fullname"
                        className="bms-settings-input"
                        value={formState.fullName}
                        onChange={(e) => setFormState({ ...formState, fullName: e.target.value })}
                        required
                      />
                    </div>

                    <div className="bms-settings-field">
                      <label className="bms-settings-label" htmlFor="settings-stagename">Stage / Screen Name</label>
                      <input
                        id="settings-stagename"
                        className="bms-settings-input"
                        placeholder="Optional stage name"
                        value={formState.stageName}
                        onChange={(e) => setFormState({ ...formState, stageName: e.target.value })}
                      />
                    </div>

                    <div className="bms-settings-field">
                      <label className="bms-settings-label" htmlFor="settings-email">Primary Login Email</label>
                      <input
                        id="settings-email"
                        className="bms-settings-input"
                        value={account?.email || storedUser?.email || ""}
                        readOnly
                      />
                    </div>

                    <div className="bms-settings-field">
                      <label className="bms-settings-label" htmlFor="settings-mobile">Mobile Number</label>
                      <input
                        id="settings-mobile"
                        className="bms-settings-input"
                        placeholder="+91 98765 43210"
                        value={formState.mobileNumber}
                        onChange={(e) => setFormState({ ...formState, mobileNumber: e.target.value })}
                      />
                    </div>

                    <div className="bms-settings-field">
                      <label className="bms-settings-label" htmlFor="settings-location">City / Base Location</label>
                      <input
                        id="settings-location"
                        className="bms-settings-input"
                        placeholder="e.g. Bengaluru, Mumbai"
                        value={formState.location}
                        onChange={(e) => setFormState({ ...formState, location: e.target.value })}
                      />
                    </div>

                    <div className="bms-settings-field">
                      <label className="bms-settings-label" htmlFor="settings-languages">Spoken / Acting Languages</label>
                      <input
                        id="settings-languages"
                        className="bms-settings-input"
                        placeholder="English, Hindi, Kannada..."
                        value={formState.languages}
                        onChange={(e) => setFormState({ ...formState, languages: e.target.value })}
                      />
                    </div>

                    <div className="bms-settings-field">
                      <label className="bms-settings-label" htmlFor="settings-profession">Primary Specialization</label>
                      <input
                        id="settings-profession"
                        className="bms-settings-input"
                        placeholder="e.g. Lead Actor, Model, Director"
                        value={formState.customProfession}
                        onChange={(e) => setFormState({ ...formState, customProfession: e.target.value })}
                      />
                    </div>

                    <div className="bms-settings-field">
                      <label className="bms-settings-label" htmlFor="settings-dayrate">Headline Rate / Day</label>
                      <input
                        id="settings-dayrate"
                        className="bms-settings-input"
                        placeholder="e.g. ₹25,000 / Day"
                        value={formState.dayRate}
                        onChange={(e) => setFormState({ ...formState, dayRate: e.target.value })}
                      />
                    </div>

                    <div className="bms-settings-field full">
                      <label className="bms-settings-label" htmlFor="settings-about">Bio / Casting Overview</label>
                      <textarea
                        id="settings-about"
                        rows={3}
                        className="bms-settings-input"
                        placeholder="Summarize your skills, credits, and production highlights..."
                        value={formState.about}
                        onChange={(e) => setFormState({ ...formState, about: e.target.value })}
                      />
                    </div>
                  </div>

                  <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "flex-end", gap: "10px" }}>
                    <PagesButton
                      type="submit"
                      className="bms-settings-primary-btn"
                      disabled={savingAccount}
                    >
                      <Save size={15} />
                      {savingAccount ? "Saving..." : "Save Identity Changes"}
                    </PagesButton>
                  </div>
                </form>

                {/* Quick Workspace Shortcuts */}
                <div className="bms-settings-card full">
                  <div className="bms-settings-card-head">
                    <div>
                      <h3 className="bms-settings-card-title">
                        <Globe size={18} color="#ee008f" /> Quick Profile & Portfolio Shortcuts
                      </h3>
                      <p className="bms-settings-card-sub">
                        Jump straight to specialized editors across your BookMyStars workspace.
                      </p>
                    </div>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                    <PagesButton className="bms-settings-secondary-btn" onClick={() => navigate("/profile")}>
                      <User size={14} /> Edit Measurements & Credits
                    </PagesButton>
                    <PagesButton className="bms-settings-secondary-btn" onClick={() => navigate("/my-media")}>
                      <Film size={14} /> Manage Photos, Videos & KYC Docs
                    </PagesButton>
                    <PagesButton className="bms-settings-secondary-btn" onClick={() => navigate("/profile?tab=rates")}>
                      <DollarSign size={14} /> Edit Rates & Booking Packages
                    </PagesButton>
                  </div>
                </div>
              </div>
            )}

            {/* SECTION 2: PRIVACY & CASTING */}
            {activeSection === "privacy" && (
              <div className="bms-settings-grid">
                <div className="bms-settings-card">
                  <div className="bms-settings-card-head">
                    <div>
                      <h3 className="bms-settings-card-title">
                        <Shield size={18} color="#ee008f" /> Profile Visibility & Availability
                      </h3>
                      <p className="bms-settings-card-sub">
                        Changes synchronize in real time across your dashboard and shared `/talent` links.
                      </p>
                    </div>
                  </div>

                  <div className="bms-settings-row-box">
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: "14px", fontWeight: 700, color: "#0f172a" }}>
                        {profile?.isPrivate ? "Private Profile Lock Active" : "Public Portfolio Mode"}
                      </div>
                      <div style={{ fontSize: "12px", color: "#64748b", marginTop: "3px" }}>
                        {profile?.isPrivate
                          ? "Only approved requests can see your photos, showreels, measurements, and rate packages."
                          : "Casting directors with your unguessable vanity link can view your showcase."}
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={Boolean(profile?.isPrivate)}
                      aria-label="Toggle Private Profile"
                      disabled={togglingPrivacy}
                      className={`bms-toggle-switch ${profile?.isPrivate ? "on" : ""}`}
                      onClick={handleTogglePrivacy}
                    >
                      <span className="bms-toggle-knob" />
                    </button>
                  </div>

                  <div className="bms-settings-row-box">
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: "14px", fontWeight: 700, color: "#0f172a" }}>
                        {profile?.available === false ? "Marked Busy / Unavailable" : "Available for Shoots & Castings"}
                      </div>
                      <div style={{ fontSize: "12px", color: "#64748b", marginTop: "3px" }}>
                        Signals real-time booking readiness on Talent Search and Casting cards.
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={profile?.available !== false}
                      aria-label="Toggle Casting Availability"
                      disabled={togglingAvailability}
                      className={`bms-toggle-switch ${profile?.available !== false ? "on" : ""}`}
                      onClick={handleToggleAvailability}
                    >
                      <span className="bms-toggle-knob" />
                    </button>
                  </div>
                </div>

                {/* Unguessable Public Share Link Card */}
                <div className="bms-settings-card">
                  <div className="bms-settings-card-head">
                    <div>
                      <h3 className="bms-settings-card-title">
                        <ExternalLink size={18} color="#ee008f" /> Vanity Public Share URL
                      </h3>
                      <p className="bms-settings-card-sub">
                        Share this unique slug link with production houses. Numeric enumeration is blocked automatically.
                      </p>
                    </div>
                  </div>

                  <div className="bms-settings-field">
                    <label className="bms-settings-label" htmlFor="settings-share-url">Your Official Talent URL</label>
                    <input
                      id="settings-share-url"
                      className="bms-settings-input"
                      value={shareUrl}
                      readOnly
                    />
                  </div>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                    <PagesButton
                      className="bms-settings-primary-btn"
                      onClick={() => {
                        navigator.clipboard.writeText(shareUrl);
                        setCopiedLink(true);
                        setTimeout(() => setCopiedLink(false), 2000);
                      }}
                    >
                      {copiedLink ? <Check size={14} /> : <Copy size={14} />}
                      {copiedLink ? "Copied Link!" : "Copy Share Link"}
                    </PagesButton>
                    <PagesButton
                      className="bms-settings-secondary-btn"
                      onClick={() => navigate(sharePath)}
                    >
                      <ExternalLink size={14} /> Open Public Showcase
                    </PagesButton>
                  </div>
                </div>

                {/* Incoming Private Access Requests Queue */}
                <div className="bms-settings-card full">
                  <div className="bms-settings-card-head">
                    <div>
                      <h3 className="bms-settings-card-title">
                        <Shield size={18} color="#ee008f" /> Private Profile Access Requests ({accessRequests.length})
                      </h3>
                      <p className="bms-settings-card-sub">
                        Approve or decline requests from casting professionals when your profile is set to Private.
                      </p>
                    </div>
                  </div>

                  {accessRequests.length === 0 ? (
                    <div style={{ padding: "20px", textAlign: "center", fontSize: "13px", color: "#64748b", background: "#f8fafc", borderRadius: "12px" }}>
                      No access requests received yet.
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                      {accessRequests.map((req) => {
                        const status = (req.status || "PENDING").toUpperCase();
                        return (
                          <div key={req.id} className="bms-settings-row-box">
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontSize: "13.5px", fontWeight: 700, color: "#0f172a" }}>
                                {req.requesterName || req.requesterEmail || "Casting Professional"}
                              </div>
                              <div style={{ fontSize: "12px", color: "#64748b", wordBreak: "break-word" }}>
                                {req.requesterEmail} {req.requesterRole ? `• ${req.requesterRole}` : ""}
                              </div>
                              {req.requesterMessage && (
                                <div style={{ fontSize: "12px", color: "#475569", marginTop: "4px" }}>
                                  "{req.requesterMessage}"
                                </div>
                              )}
                            </div>

                            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                              {status === "PENDING" ? (
                                <>
                                  <PagesButton
                                    className="bms-settings-primary-btn"
                                    style={{ padding: "7px 12px", fontSize: "12px" }}
                                    onClick={() => handleAccessResponse(req.id, true)}
                                  >
                                    <CheckCircle2 size={14} /> Approve
                                  </PagesButton>
                                  <PagesButton
                                    className="bms-settings-secondary-btn"
                                    style={{ padding: "7px 12px", fontSize: "12px" }}
                                    onClick={() => handleAccessResponse(req.id, false)}
                                  >
                                    <XCircle size={14} /> Decline
                                  </PagesButton>
                                </>
                              ) : (
                                <span className={`bms-settings-badge ${status === "APPROVED" ? "green" : "amber"}`}>
                                  {status}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* SECTION 3: SECURITY & PASSWORD */}
            {activeSection === "security" && (
              <div className="bms-settings-grid">
                <form className="bms-settings-card" onSubmit={handleChangePassword}>
                  <div className="bms-settings-card-head">
                    <div>
                      <h3 className="bms-settings-card-title">
                        <Lock size={18} color="#ee008f" /> Change Account Password
                      </h3>
                      <p className="bms-settings-card-sub">
                        Verified against your current hashed password in PostgreSQL.
                      </p>
                    </div>
                  </div>

                  <div className="bms-settings-field">
                    <label className="bms-settings-label" htmlFor="settings-curr-pwd">Current Password</label>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <input
                        id="settings-curr-pwd"
                        type={showPwd.current ? "text" : "password"}
                        className="bms-settings-input"
                        value={pwdForm.currentPassword}
                        onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                        required
                      />
                      <button
                        type="button"
                        className="bms-settings-secondary-btn"
                        aria-label="Toggle current password visibility"
                        onClick={() => setShowPwd({ ...showPwd, current: !showPwd.current })}
                      >
                        {showPwd.current ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>

                  <div className="bms-settings-field">
                    <label className="bms-settings-label" htmlFor="settings-new-pwd">New Password</label>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <input
                        id="settings-new-pwd"
                        type={showPwd.next ? "text" : "password"}
                        className="bms-settings-input"
                        value={pwdForm.newPassword}
                        onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                        required
                      />
                      <button
                        type="button"
                        className="bms-settings-secondary-btn"
                        aria-label="Toggle new password visibility"
                        onClick={() => setShowPwd({ ...showPwd, next: !showPwd.next })}
                      >
                        {showPwd.next ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>

                  <div className="bms-settings-field">
                    <label className="bms-settings-label" htmlFor="settings-confirm-pwd">Confirm New Password</label>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <input
                        id="settings-confirm-pwd"
                        type={showPwd.confirm ? "text" : "password"}
                        className="bms-settings-input"
                        value={pwdForm.confirmPassword}
                        onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
                        required
                      />
                      <button
                        type="button"
                        className="bms-settings-secondary-btn"
                        aria-label="Toggle confirm password visibility"
                        onClick={() => setShowPwd({ ...showPwd, confirm: !showPwd.confirm })}
                      >
                        {showPwd.confirm ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>

                  <div className="bms-pwd-rules">
                    <span className={`bms-pwd-rule ${hasMinLen ? "ok" : ""}`}>8+ chars</span>
                    <span className={`bms-pwd-rule ${hasUpper ? "ok" : ""}`}>Uppercase</span>
                    <span className={`bms-pwd-rule ${hasNum ? "ok" : ""}`}>Number</span>
                    <span className={`bms-pwd-rule ${hasSpecial ? "ok" : ""}`}>Special char</span>
                    <span className={`bms-pwd-rule ${passwordsMatch ? "ok" : ""}`}>Matches confirm</span>
                  </div>

                  <div style={{ display: "flex", justifyContent: "flex-end" }}>
                    <PagesButton
                      type="submit"
                      className="bms-settings-primary-btn"
                      disabled={savingPassword}
                    >
                      <Save size={15} />
                      {savingPassword ? "Updating Password..." : "Update Password"}
                    </PagesButton>
                  </div>
                </form>

                <div className="bms-settings-card">
                  <div className="bms-settings-card-head">
                    <div>
                      <h3 className="bms-settings-card-title">
                        <Shield size={18} color="#ee008f" /> Session & Connected Portals
                      </h3>
                      <p className="bms-settings-card-sub">
                        Review how your JWT session is isolated and switch cleanly across BookMyStars desks.
                      </p>
                    </div>
                  </div>

                  <div className="bms-settings-row-box">
                    <div>
                      <div style={{ fontSize: "13.5px", fontWeight: 700, color: "#0f172a" }}>Session Persistence</div>
                      <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>
                        {hasRememberedSession
                          ? "Remember Me active (persisted across browser tabs)"
                          : "Tab-Isolated Session (cleared when tab closes)"}
                      </div>
                    </div>
                    <span className="bms-settings-badge green">JWT Active</span>
                  </div>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    <a
                      href={CLIENT_PORTAL_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bms-settings-secondary-btn"
                      style={{ textDecoration: "none" }}
                    >
                      <ExternalLink size={14} /> Client Portal
                    </a>
                    <a
                      href={PARTNER_PORTAL_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bms-settings-secondary-btn"
                      style={{ textDecoration: "none" }}
                    >
                      <ExternalLink size={14} /> Partner Portal
                    </a>
                  </div>

                  <div style={{ marginTop: "auto", paddingTop: "10px", borderTop: "1px solid #f1f5f9", display: "flex", justifyContent: "flex-end" }}>
                    <PagesButton
                      className="bms-settings-secondary-btn"
                      style={{ color: "#dc2626", borderColor: "#fecaca", background: "#fef2f2" }}
                      onClick={handleSignOut}
                    >
                      <LogOut size={14} /> Sign Out Safely
                    </PagesButton>
                  </div>
                </div>
              </div>
            )}

            {/* SECTION 4: NOTIFICATIONS & MEDIA PREFERENCES */}
            {activeSection === "preferences" && (
              <div className="bms-settings-grid">
                <div className="bms-settings-card full">
                  <div className="bms-settings-card-head">
                    <div>
                      <h3 className="bms-settings-card-title">
                        <Bell size={18} color="#ee008f" /> Notifications, Presence & Video Playback Preferences
                      </h3>
                      <p className="bms-settings-card-sub">
                        Customize how BookMyStars behaves for chat presence, casting alerts, and custom video players.
                      </p>
                    </div>
                  </div>

                  {[
                    {
                      key: "appearOnline",
                      title: "Appear Online in Real-Time Messaging",
                      desc: "Shows your live online badge to connected clients, partners, and contacts.",
                    },
                    {
                      key: "showLastSeen",
                      title: "Show Last Seen & Activity Status",
                      desc: "Displays when you were last active in casting threads and availability cards.",
                    },
                    {
                      key: "autoMuteVideos",
                      title: "Start Uploaded Videos Muted by Default",
                      desc: "Applies automatically when opening uploaded videos in the custom flex video player.",
                    },
                    {
                      key: "auditionAlerts",
                      title: "Casting & Audition Status Alerts",
                      desc: "Highlight incoming audition callbacks, shortlisted/selected updates, and bookings.",
                    },
                    {
                      key: "messageSoundAlerts",
                      title: "Direct Message Notification Alerts",
                      desc: "Show live unread badges and alerts for incoming casting messages.",
                    },
                    {
                      key: "emailNotifications",
                      title: "Email Alerts for Bookings & Shortlists",
                      desc: "Receive casting invitations, shortlist notifications, and account alerts by email.",
                    },
                    {
                      key: "allowDirectBookingRequests",
                      title: "Allow Direct Booking Requests",
                      desc: "Allow verified casting clients and production partners to send direct booking inquiries.",
                    },
                  ].map((item) => (
                    <div key={item.key} className="bms-settings-row-box">
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: "14px", fontWeight: 700, color: "#0f172a" }}>{item.title}</div>
                        <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>{item.desc}</div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={Boolean(prefs[item.key])}
                        aria-label={item.title}
                        className={`bms-toggle-switch ${prefs[item.key] ? "on" : ""}`}
                        onClick={() => handlePreferenceToggle(item.key)}
                      >
                        <span className="bms-toggle-knob" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}

import React, { useState, useEffect, useMemo } from "react";
import {
  Megaphone,
  Search,
  CheckCircle2,
  Mail,
  Phone,
  MessageCircle,
  Users,
  Calendar,
  X,
  Send,
  RefreshCw,
  Heart,
  GraduationCap,
  Sparkles
} from "lucide-react";
import { getStoredUser } from "../../features/bms/api/auth/authApi";
import { getMarketingFeed, expressMarketingInterest } from "../../features/bms/api/marketing/marketingApi";
import { showSuccess, showError } from "../../shared/utils/alert";

export default function PartnerMarketing({ onOpenMessages }) {
  const currentUser = useMemo(() => getStoredUser(), []);
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [interestedIds, setInterestedIds] = useState(new Set());
  const [submittingInterestId, setSubmittingInterestId] = useState(null);

  // Contact Modal State
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [activeCampaign, setActiveCampaign] = useState(null);

  useEffect(() => {
    loadFeed();
  }, []);

  const loadFeed = async () => {
    setLoading(true);
    try {
      const data = await getMarketingFeed({
        role: "PARTNER",
        craft: "",
        userId: currentUser?.id,
        email: currentUser?.email
      });
      setCampaigns(data);

      const interested = new Set();
      data.forEach(c => {
        if (c.isInterestedByCurrentUser) {
          interested.add(c.id);
        }
      });
      setInterestedIds(interested);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleInterest = async (campaign) => {
    if (interestedIds.has(campaign.id)) return;

    setSubmittingInterestId(campaign.id);
    try {
      await expressMarketingInterest({
        campaignId: campaign.id,
        userId: currentUser?.id,
        userName: currentUser?.fullName || currentUser?.name || "Partner Academy",
        userEmail: currentUser?.email || "",
        userPhone: currentUser?.phone || currentUser?.mobile || "",
        userRole: "PARTNER",
        userCraft: currentUser?.partnerCategory || "Partner Academy",
        message: `Partner expressed interest in: ${campaign.title}`
      });

      setInterestedIds(prev => new Set(prev).add(campaign.id));
      showSuccess("Your interest has been registered! The BookMyStars team will contact you shortly.");
    } catch (err) {
      showError(err.message || "Failed to submit interest");
    } finally {
      setSubmittingInterestId(null);
    }
  };

  const handleOpenContact = (campaign) => {
    setActiveCampaign(campaign);
    setContactModalOpen(true);
  };

  const handleChatNow = () => {
    setContactModalOpen(false);
    if (onOpenMessages) {
      onOpenMessages();
    }
  };

  const filteredCampaigns = useMemo(() => {
    return campaigns.filter(c => {
      const matchesSearch = !searchTerm.trim() ||
        c.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.description?.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesSearch;
    });
  }, [campaigns, searchTerm]);

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* 1. Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-purple-950 to-slate-900 rounded-3xl p-6 sm:p-8 border border-purple-500/20 shadow-xl relative overflow-hidden text-white">
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-pink-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pink-500/20 border border-pink-500/30 text-pink-300 text-xs font-bold uppercase tracking-wide">
            <Megaphone size={14} className="animate-pulse" /> Partner Opportunities & Broadcasts
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Marketing Desk & Academy Broadcasts
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
            Exclusive partner tie-ups, film festival showcases, student accreditation opportunities, and platform announcements.
          </p>
        </div>
      </div>

      {/* 2. Search & Controls */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search broadcasts, programs, topics..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-pink-500"
          />
        </div>

        <button
          onClick={loadFeed}
          title="Refresh Data"
          className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition ml-auto"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
        </button>
      </div>

      {/* 3. Cards Grid */}
      {loading ? (
        <div className="py-20 text-center">
          <RefreshCw size={32} className="animate-spin text-pink-500 mx-auto mb-3" />
          <p className="text-slate-500 text-sm">Loading partner opportunities...</p>
        </div>
      ) : filteredCampaigns.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-slate-200 p-12 text-center">
          <Megaphone size={44} className="text-slate-300 mx-auto mb-3" />
          <h3 className="font-bold text-slate-800 text-base">No Partner Broadcasts Active</h3>
          <p className="text-slate-500 text-xs mt-1 max-w-sm mx-auto">
            New partner programs and institutional opportunities will appear here as soon as they are announced.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCampaigns.map(c => {
            const isInterested = interestedIds.has(c.id);
            const isSubmitting = submittingInterestId === c.id;

            return (
              <div
                key={c.id}
                className="bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-44 bg-slate-900 overflow-hidden">
                    {c.bannerUrl ? (
                      <img
                        src={c.bannerUrl}
                        alt={c.title}
                        className="w-full h-full object-cover"
                        onError={(e) => { e.target.style.display = 'none'; }}
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-purple-900 to-pink-900 text-white p-4 text-center">
                        <GraduationCap size={36} className="text-pink-300 mb-2 opacity-90" />
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-pink-200">
                          Academy & Partner Broadcast
                        </span>
                      </div>
                    )}
                    <div className="absolute bottom-3 left-3">
                      <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider bg-slate-900/80 backdrop-blur-md text-pink-400 border border-pink-500/30 shadow-md">
                        {c.targetRole || "PARTNER"}
                      </span>
                    </div>
                  </div>

                  <div className="p-5 space-y-2">
                    <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                      <Calendar size={12} />
                      <span>{c.createdAt ? new Date(c.createdAt).toLocaleDateString() : "Active Now"}</span>
                    </div>
                    <h3 className="font-extrabold text-slate-900 text-base leading-snug line-clamp-2">
                      {c.title}
                    </h3>
                    <p className="text-slate-600 text-xs leading-relaxed line-clamp-3">
                      {c.description}
                    </p>
                  </div>
                </div>

                <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center gap-2">
                  <button
                    onClick={() => handleInterest(c)}
                    disabled={isInterested || isSubmitting}
                    className={`flex-1 py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition ${
                      isInterested
                        ? "bg-emerald-500 text-white cursor-default"
                        : "bg-pink-600 hover:bg-pink-500 text-white shadow-sm"
                    }`}
                  >
                    {isInterested ? (
                      <>
                        <CheckCircle2 size={14} /> Interested
                      </>
                    ) : isSubmitting ? (
                      <RefreshCw size={14} className="animate-spin" />
                    ) : (
                      c.ctaTitle || "I'm Interested"
                    )}
                  </button>

                  <button
                    onClick={() => handleOpenContact(c)}
                    className="py-2 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs flex items-center gap-1 transition"
                  >
                    <Phone size={12} className="text-pink-600" /> Contact Us
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 4. OPTION C CONTACT US MODAL */}
      {contactModalOpen && activeCampaign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl border border-slate-100 w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-slate-900 to-purple-950 p-6 text-white relative">
              <button
                onClick={() => setContactModalOpen(false)}
                className="absolute top-4 right-4 p-1 rounded-full bg-white/10 hover:bg-white/20 text-white transition"
              >
                <X size={18} />
              </button>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pink-500/20 border border-pink-500/30 text-pink-300 text-xs font-bold uppercase mb-2">
                <Megaphone size={12} /> Contact Organizer
              </div>
              <h3 className="text-base sm:text-lg font-extrabold leading-snug">
                {activeCampaign.title}
              </h3>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-slate-600 text-xs">
                Contact the BookMyStars institutional partnership team directly:
              </p>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold">
                      <Phone size={16} />
                    </div>
                    <div>
                      <div className="text-[10px] font-bold text-slate-400 uppercase">Phone</div>
                      <div className="text-xs font-bold text-slate-900">{activeCampaign.contactPhone || "+91 98860 12345"}</div>
                    </div>
                  </div>
                  <a href={`tel:${activeCampaign.contactPhone || "+919886012345"}`} className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500">Call</a>
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-green-100 text-green-600 flex items-center justify-center font-bold">
                      <MessageCircle size={16} />
                    </div>
                    <div>
                      <div className="text-[10px] font-bold text-slate-400 uppercase">WhatsApp</div>
                      <div className="text-xs font-bold text-slate-900">{activeCampaign.contactWhatsapp || "+91 98860 12345"}</div>
                    </div>
                  </div>
                  <a
                    href={`https://wa.me/${(activeCampaign.contactWhatsapp || "919886012345").replace(/[^0-9]/g, "")}?text=${encodeURIComponent(`Hi, inquiry regarding: ${activeCampaign.title}`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1 rounded-lg bg-green-600 text-white text-xs font-bold hover:bg-green-500"
                  >
                    Chat
                  </a>
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-pink-100 text-pink-600 flex items-center justify-center font-bold">
                      <Mail size={16} />
                    </div>
                    <div>
                      <div className="text-[10px] font-bold text-slate-400 uppercase">Email</div>
                      <div className="text-xs font-bold text-slate-900 truncate max-w-[180px]">{activeCampaign.contactEmail || "partner@bookmystars.com"}</div>
                    </div>
                  </div>
                  <a href={`mailto:${activeCampaign.contactEmail || "partner@bookmystars.com"}?subject=${encodeURIComponent(activeCampaign.title)}`} className="px-3 py-1 rounded-lg bg-pink-600 text-white text-xs font-bold hover:bg-pink-500">Email</a>
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={handleChatNow}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md transition"
                >
                  <Send size={14} /> Open Direct In-App Chat
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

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
  Sparkles,
  ArrowRight,
  ExternalLink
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

  // Contact Modal State (Option C)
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
      console.error("Failed to load partner marketing feed:", err);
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
        userName: currentUser?.fullName || currentUser?.name || "Institution Partner",
        userEmail: currentUser?.email || "",
        userPhone: currentUser?.phone || currentUser?.mobile || "",
        userRole: "PARTNER",
        userCraft: currentUser?.partnerCategory || "Media Academy",
        message: `Partner expressed interest in: ${campaign.title}`
      });

      setInterestedIds(prev => new Set(prev).add(campaign.id));
      showSuccess("Your interest has been registered! The BookMyStars coordinator will contact your academy shortly.");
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
      {/* 1. Header Banner - Clean Project Light Theme */}
      <div className="bg-gradient-to-r from-pink-50/60 via-white to-pink-50/40 rounded-3xl p-6 sm:p-8 border border-pink-100 shadow-sm relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="relative z-10 max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#fff1f8] border border-[#fbcfe8] text-[#ee008f] text-xs font-bold uppercase tracking-wider shadow-sm">
            <Megaphone size={14} className="animate-pulse" /> Partner Opportunities & Broadcasts
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Marketing Desk & <span className="text-[#ee008f]">Academy Broadcasts</span>
          </h1>
          <p className="text-slate-600 text-xs sm:text-sm leading-relaxed max-w-xl">
            Exclusive partner tie-ups, film festival showcases, student accreditation opportunities, and platform announcements.
          </p>
        </div>

        <div className="hidden md:flex w-16 h-16 rounded-2xl bg-[#fff1f8] border border-[#fbcfe8] text-[#ee008f] items-center justify-center shadow-inner flex-shrink-0">
          <GraduationCap size={32} />
        </div>
      </div>

      {/* 2. Search & Controls */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search broadcasts, programs, topics..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#ee008f] focus:ring-1 focus:ring-[#ee008f] transition"
          />
        </div>

        <button
          onClick={loadFeed}
          title="Refresh Data"
          className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition ml-auto"
        >
          <RefreshCw size={16} className={loading ? "animate-spin text-[#ee008f]" : ""} />
        </button>
      </div>

      {/* 3. Cards Grid */}
      {loading ? (
        <div className="py-20 text-center">
          <RefreshCw size={32} className="animate-spin text-[#ee008f] mx-auto mb-2" />
          <p className="text-slate-500 text-sm">Loading partner broadcasts...</p>
        </div>
      ) : filteredCampaigns.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-sm max-w-md mx-auto space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-[#fff1f8] border border-[#fbcfe8] text-[#ee008f] mx-auto flex items-center justify-center shadow-inner">
            <GraduationCap size={24} />
          </div>
          <h3 className="text-lg font-bold text-slate-900">No Partner Broadcasts Active</h3>
          <p className="text-slate-500 text-xs leading-relaxed">
            There are currently no active academy showcases or partner announcements. New notices will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCampaigns.map((campaign) => {
            const isInterested = interestedIds.has(campaign.id);
            const isSubmitting = submittingInterestId === campaign.id;

            return (
              <div
                key={campaign.id}
                className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-sm hover:shadow-xl hover:border-pink-300 transition-all duration-300 flex flex-col justify-between group"
              >
                {/* Poster / Banner Header */}
                {campaign.bannerUrl ? (
                  <div className="relative h-44 w-full overflow-hidden bg-slate-100">
                    <img
                      src={campaign.bannerUrl}
                      alt={campaign.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-md px-3 py-1 rounded-full text-xs font-black text-[#ee008f] border border-pink-200 shadow-sm">
                      Academy Program
                    </div>
                  </div>
                ) : (
                  <div className="h-28 bg-gradient-to-br from-[#fff1f8] via-[#fdf2f8] to-[#fce7f3] p-5 flex items-start justify-between border-b border-pink-100/70">
                    <div className="w-10 h-10 rounded-2xl bg-white text-[#ee008f] shadow-sm flex items-center justify-center border border-pink-200">
                      <GraduationCap size={18} />
                    </div>
                    <span className="bg-white text-[#ee008f] border border-[#fbcfe8] font-bold text-xs px-3 py-1 rounded-full shadow-sm">
                      Partner Broadcast
                    </span>
                  </div>
                )}

                {/* Body Content */}
                <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#ee008f] bg-[#fff1f8] px-2.5 py-0.5 rounded-md border border-[#fbcfe8] mb-2">
                      Partner Notice
                    </div>
                    <h3 className="font-bold text-lg text-slate-900 group-hover:text-[#ee008f] transition-colors line-clamp-1">
                      {campaign.title}
                    </h3>
                    <p className="text-slate-600 text-xs sm:text-sm mt-2 line-clamp-3 leading-relaxed">
                      {campaign.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <div className="flex items-center gap-1.5">
                      <Users size={14} className="text-[#ee008f]" />
                      <span>{campaign.interestedCount || 0} Registered</span>
                    </div>
                    <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md font-semibold text-[11px]">
                      Verified Program
                    </span>
                  </div>
                </div>

                {/* Footer Buttons (Option C) */}
                <div className="p-5 bg-slate-50/70 border-t border-slate-100 grid grid-cols-2 gap-3">
                  <button
                    onClick={() => handleInterest(campaign)}
                    disabled={isInterested || isSubmitting}
                    className={`w-full py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition shadow-sm ${
                      isInterested
                        ? "bg-emerald-600 text-white cursor-default shadow-none"
                        : "bg-[#ee008f] hover:bg-[#d80081] text-white hover:shadow-pink-500/25 active:scale-[0.98]"
                    }`}
                  >
                    {isSubmitting ? (
                      <RefreshCw size={14} className="animate-spin" />
                    ) : isInterested ? (
                      <>
                        <CheckCircle2 size={15} /> Registered
                      </>
                    ) : (
                      <>
                        <Heart size={14} className="fill-current" /> {campaign.ctaTitle || "I'm Interested"}
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => handleOpenContact(campaign)}
                    className="w-full py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold bg-white hover:bg-[#fff1f8] border border-slate-200 hover:border-[#fbcfe8] text-slate-700 hover:text-[#ee008f] transition flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98]"
                  >
                    <MessageCircle size={14} className="text-[#ee008f]" /> Contact Us
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 4. Option C Contact Us Popup Modal (Clean White Theme) */}
      {contactModalOpen && activeCampaign && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl space-y-6 relative animate-scaleUp">
            <button
              onClick={() => setContactModalOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 p-2 rounded-full hover:bg-slate-100 transition"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#fff1f8] border border-[#fbcfe8] text-[#ee008f] flex items-center justify-center shadow-inner flex-shrink-0">
                <Megaphone size={22} />
              </div>
              <div>
                <h3 className="text-xl font-black text-slate-900 leading-tight">
                  Contact Academy Desk
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 line-clamp-1 font-medium">
                  {activeCampaign.title}
                </p>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Connect directly with the BookMyStars institutional partnership coordinator using any channel below:
            </p>

            <div className="space-y-2.5">
              {/* Direct Platform Chat */}
              <button
                onClick={handleChatNow}
                className="w-full p-3.5 rounded-2xl bg-[#ee008f] hover:bg-[#d80081] text-white flex items-center justify-between font-bold text-xs sm:text-sm shadow-md hover:shadow-pink-500/25 active:scale-[0.98] transition"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center">
                    <MessageCircle size={16} />
                  </div>
                  <span>Direct Chat on Platform</span>
                </div>
                <ArrowRight size={15} />
              </button>

              {/* WhatsApp */}
              {activeCampaign.contactWhatsapp && (
                <a
                  href={`https://wa.me/${activeCampaign.contactWhatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(`Hi BookMyStars, I am interested in partner opportunity: "${activeCampaign.title}"`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full p-3.5 rounded-2xl bg-emerald-50 hover:bg-emerald-100/70 border border-emerald-200 text-emerald-900 flex items-center justify-between font-semibold text-xs sm:text-sm active:scale-[0.98] transition group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-white text-emerald-600 shadow-sm flex items-center justify-center border border-emerald-200">
                      <Send size={15} />
                    </div>
                    <div className="text-left">
                      <div className="text-[11px] text-emerald-700 font-bold uppercase tracking-wider">WhatsApp</div>
                      <div className="text-xs font-bold text-slate-900">{activeCampaign.contactWhatsapp}</div>
                    </div>
                  </div>
                  <ExternalLink size={14} className="text-emerald-600 opacity-60 group-hover:opacity-100" />
                </a>
              )}

              {/* Email */}
              {activeCampaign.contactEmail && (
                <a
                  href={`mailto:${activeCampaign.contactEmail}?subject=${encodeURIComponent(`Partner Program Inquiry: ${activeCampaign.title}`)}`}
                  className="w-full p-3.5 rounded-2xl bg-slate-50 hover:bg-[#fff1f8] border border-slate-200 hover:border-[#fbcfe8] text-slate-800 flex items-center justify-between font-semibold text-xs sm:text-sm active:scale-[0.98] transition group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-white text-[#ee008f] shadow-sm flex items-center justify-center border border-slate-200">
                      <Mail size={15} />
                    </div>
                    <div className="text-left">
                      <div className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">Email Inquiry</div>
                      <div className="text-xs font-bold text-slate-900">{activeCampaign.contactEmail}</div>
                    </div>
                  </div>
                  <ExternalLink size={14} className="text-slate-400 group-hover:text-[#ee008f]" />
                </a>
              )}

              {/* Phone */}
              {activeCampaign.contactPhone && (
                <a
                  href={`tel:${activeCampaign.contactPhone}`}
                  className="w-full p-3.5 rounded-2xl bg-slate-50 hover:bg-[#fff1f8] border border-slate-200 hover:border-[#fbcfe8] text-slate-800 flex items-center justify-between font-semibold text-xs sm:text-sm active:scale-[0.98] transition group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-white text-[#ee008f] shadow-sm flex items-center justify-center border border-slate-200">
                      <Phone size={15} />
                    </div>
                    <div className="text-left">
                      <div className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">Phone Hotline</div>
                      <div className="text-xs font-bold text-slate-900">{activeCampaign.contactPhone}</div>
                    </div>
                  </div>
                  <ExternalLink size={14} className="text-slate-400 group-hover:text-[#ee008f]" />
                </a>
              )}
            </div>

            <div className="text-center pt-2">
              <button
                onClick={() => setContactModalOpen(false)}
                className="text-xs font-bold text-slate-500 hover:text-slate-800"
              >
                Close Window
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
